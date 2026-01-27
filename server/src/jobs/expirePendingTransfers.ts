import cron from 'node-cron';
import { eq, lt } from 'drizzle-orm';
import { db } from '../db';
import { pendingTransfers, transactions, users } from '../db/schema';
import { createRefund } from '../services/stripe';
import sgMail from '@sendgrid/mail';

export async function expirePendingTransfers() {
  try {
    console.log('Running pending transfer expiry job...');

    const now = new Date();

    // Find expired pending transfers
    const expiredTransfers = await db
      .select()
      .from(pendingTransfers)
      .where(eq(pendingTransfers.status, 'pending'))
      .where(lt(pendingTransfers.expiresAt, now));

    console.log(`Found ${expiredTransfers.length} expired pending transfers`);

    for (const transfer of expiredTransfers) {
      try {
        // Update pending transfer status to expired
        await db.update(pendingTransfers)
          .set({
            status: 'expired',
            updatedAt: now,
          })
          .where(eq(pendingTransfers.id, transfer.id));

        // Update transaction status to refunded
        await db.update(transactions)
          .set({
            status: 'refunded',
            updatedAt: now,
          })
          .where(eq(transactions.metadata.pendingTransferId, transfer.id.toString()));

        // Attempt to refund via Stripe
        try {
          await createRefund(transfer.stripePaymentId);
          console.log(`Refunded payment ${transfer.stripePaymentId} for transfer ${transfer.id}`);
        } catch (refundError) {
          console.error(`Failed to refund payment ${transfer.stripePaymentId}:`, refundError);
          // Continue with email notification even if refund fails
        }

        // Send email notification to sender
        try {
          const [transaction] = await db
            .select()
            .from(transactions)
            .where(eq(transactions.metadata.pendingTransferId, transfer.id.toString()));

          if (transaction) {
            // Find sender email
            const sender = await db
              .select()
              .from(users)
              .where(eq(users.id, transaction.senderId))
              .limit(1);

            if (sender.length > 0 && sender[0].email) {
              sgMail.setApiKey(process.env.SENDGRID_API_KEY!);

              await sgMail.send({
                to: sender[0].email,
                from: 'noreply@hastrapay.com',
                subject: 'HastraPay Transfer Not Claimed - Refund Processed',
                html: `
                  <h1>Transfer Not Claimed</h1>
                  <p>Dear ${sender[0].name},</p>
                  <p>Your transfer of $${transaction.amount} to ${transfer.recipientPhone} was not claimed within 72 hours and has been automatically refunded.</p>
                  <p>The funds have been returned to your original payment method.</p>
                  <p>If you have any questions, please contact our support team.</p>
                  <p>Best regards,<br>The HastraPay Team</p>
                `,
              });

              console.log(`Sent expiry notification email to ${sender[0].email}`);
            }
          }
        } catch (emailError) {
          console.error(`Failed to send expiry notification for transfer ${transfer.id}:`, emailError);
        }

        console.log(`Processed expired transfer ${transfer.id}`);

      } catch (error) {
        console.error(`Failed to process expired transfer ${transfer.id}:`, error);
        // Continue with next transfer even if one fails
      }
    }

    console.log('Pending transfer expiry job completed');

  } catch (error) {
    console.error('Error in expirePendingTransfers job:', error);
  }
}

// Schedule the job to run every hour
export function scheduleExpiryJob() {
  // Run every hour at minute 0
  cron.schedule('0 * * * *', () => {
    expirePendingTransfers();
  });

  console.log('Pending transfer expiry job scheduled (runs every hour)');
}

// Run immediately for testing (optional)
if (process.env.NODE_ENV === 'development') {
  // Run once after 5 seconds for testing
  setTimeout(() => {
    console.log('Running expiry job for testing...');
    expirePendingTransfers();
  }, 5000);
}