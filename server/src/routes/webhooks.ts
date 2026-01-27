import express from 'express';
import crypto from 'crypto';
import { eq, sql } from 'drizzle-orm';
import { constructEventFromPayload } from '../services/stripe';
import { db } from '../db';
import { transactions, wallets, users, pendingTransfers, verificationJobs, kycDocuments } from '../db/schema';
import * as notificationService from '../services/notifications';
import * as smsService from '../services/sms';
import * as emailService from '../services/email';
import * as walletService from '../services/wallet';

const router = express.Router();

// POST /api/webhooks/stripe
router.post('/stripe', express.raw({ type: 'application/json' }), async (req, res) => {
  const sig = req.headers['stripe-signature'] as string;
  const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET!;

  let event;

  try {
    event = await constructEventFromPayload(req.body, sig, endpointSecret);
  } catch (err: any) {
    console.error(`Webhook signature verification failed:`, err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  // Handle the event
  switch (event.type) {
    case 'payment_intent.succeeded':
      const paymentIntent = event.data.object;
      console.log('PaymentIntent was successful:', paymentIntent.id);

      try {
        // Extract metadata
        const metadata = paymentIntent.metadata;
        const userId = parseInt(metadata.userId);
        const recipientPhone = metadata.recipientPhone;
        const amountGhs = parseFloat(metadata.amountGhs);
        const usdAmount = parseFloat(metadata.usdAmount);

        // Check if recipient exists
        const [recipient] = await db.select().from(users).where(eq(users.phone, recipientPhone));

        if (recipient) {
          // Existing user - add to wallet using wallet service
          const recipientWallet = await walletService.getWalletByUserId(recipient.id);
          
          if (recipientWallet) {
            // Use wallet service to credit with proper ledger logging
            const amountCents = walletService.convertToCents(amountGhs);
            const reference = walletService.generateWalletReference('DSP');
            
            await walletService.creditWallet({
              walletId: recipientWallet.id,
              amountCents,
              type: 'TOP_UP',
              channel: 'STRIPE',
              reference,
              externalRef: paymentIntent.id,
              description: `Diaspora transfer from sender ${userId}`,
              metadata: {
                senderUserId: userId,
                recipientPhone,
                amountUsd: usdAmount,
                amountGhs,
                stripePaymentId: paymentIntent.id,
              },
            });
            
            // Also create high-level transaction record for backward compatibility
            await db.insert(transactions).values({
              type: 'diaspora_send',
              senderId: userId,
              recipientId: recipient.id,
              recipientPhone,
              amount: amountGhs.toString(),
              currency: 'GHS',
              fee: '0',
              status: 'completed',
              stripePaymentId: paymentIntent.id,
              completedAt: new Date(),
              metadata: { walletReference: reference },
            });
          } else {
            // Fallback: Direct update if no wallet exists (shouldn't happen for local users)
            console.warn(`No wallet found for recipient ${recipient.id}, using direct update`);
            await db.update(wallets)
              .set({
                balance: sql`${wallets.balance} + ${amountGhs}`,
                updatedAt: new Date(),
              })
              .where(eq(wallets.userId, recipient.id));
              
            await db.insert(transactions).values({
              type: 'diaspora_send',
              senderId: userId,
              recipientId: recipient.id,
              recipientPhone,
              amount: amountGhs.toString(),
              currency: 'GHS',
              fee: '0',
              status: 'completed',
              stripePaymentId: paymentIntent.id,
              completedAt: new Date(),
            });
          }

          // Create notification for recipient
          await notificationService.createNotification({
            userId: recipient.id,
            type: 'money_received',
            title: 'Money Received! 💰',
            message: `You received ₵${amountGhs.toFixed(2)} from a diaspora transfer.`,
            actionUrl: '/history',
            metadata: {
              amount: amountGhs,
              senderId: userId,
              transactionType: 'diaspora_transfer',
            },
            sendSMS: true,
          });

          // Send SMS to recipient
          await smsService.sendMoneyReceivedSMS(recipient.phone!, amountGhs, 'Diaspora Transfer');

        } else {
          // New user - create pending transfer
          const expiresAt = new Date();
          expiresAt.setHours(expiresAt.getHours() + 48); // 48 hours

          await db.insert(pendingTransfers).values({
            senderId: userId,
            recipientPhone,
            amount: amountGhs.toString(),
            currency: 'GHS',
            status: 'pending',
            expiresAt,
            stripePaymentId: paymentIntent.id,
          });

          // Create notification for sender about pending transfer
          await notificationService.createNotification({
            userId,
            type: 'transfer_pending',
            title: 'Transfer Pending 🎁',
            message: `Your ₵${amountGhs.toFixed(2)} transfer to ${recipientPhone} is pending. Recipient needs to create an account to claim it.`,
            actionUrl: '/diaspora/pending',
            metadata: {
              amount: amountGhs,
              recipientPhone,
              expiresAt: expiresAt.toISOString(),
            },
            sendSMS: true,
            sendEmail: true,
          });

          // Send SMS to recipient about pending transfer
          const claimLink = `${process.env.FRONTEND_URL}/register/local?phone=${encodeURIComponent(recipientPhone)}`;
          await smsService.sendPendingTransferSMS(recipientPhone, amountGhs, 'Diaspora Transfer', claimLink);
        }

        // Create notification for sender
        await notificationService.createNotification({
          userId,
          type: 'money_sent',
          title: 'Transfer Successful! ✅',
          message: `Your $${usdAmount} transfer to ${recipientPhone} has been sent successfully.`,
          actionUrl: '/history',
          metadata: {
            amount: usdAmount,
            recipientPhone,
            amountGhs,
            transactionType: 'diaspora_transfer',
          },
          sendEmail: true,
        });

        // Send email receipt to diaspora user
        const [sender] = await db.select().from(users).where(eq(users.id, userId));
        if (sender?.email) {
          await emailService.sendTransferReceiptEmail(sender.email, sender.name, {
            id: paymentIntent.id,
            amount: usdAmount,
            amountGhs,
            amountUsd: usdAmount,
            recipientName: recipientPhone,
            status: 'completed',
            date: new Date().toISOString(),
            type: 'diaspora_transfer',
            currency: 'USD',
          });
        }

      } catch (error) {
        console.error('Error processing successful payment:', error);
      }

      break;

    case 'payment_intent.payment_failed':
      const failedPaymentIntent = event.data.object;
      console.log('PaymentIntent failed:', failedPaymentIntent.id);

      // TODO: Handle failed payment
      // - Update transaction status to failed
      // - Notify user

      break;

    default:
      console.log(`Unhandled event type ${event.type}`);
  }

  // Return a response to acknowledge receipt of the event
  res.json({ received: true });
});

// POST /api/webhooks/paystack
router.post('/paystack', express.raw({ type: 'application/json' }), async (req, res) => {
  try {
    // Verify Paystack webhook signature
    const secret = process.env.PAYSTACK_SECRET_KEY!;
    const hash = crypto.createHmac('sha512', secret).update(req.body).digest('hex');

    if (hash !== req.headers['x-paystack-signature']) {
      console.error('Invalid Paystack webhook signature');
      return res.status(400).json({ error: 'Invalid signature' });
    }

    const event = JSON.parse(req.body.toString());

    console.log('Paystack webhook received:', event.event);

    if (event.event === 'transfer.success') {
      const transferData = event.data;

      // Find and update the transaction
      await db.update(transactions)
        .set({
          status: 'completed',
          metadata: sql`jsonb_set(metadata, '{paystackStatus}', '"success"')`,
          updatedAt: new Date(),
        })
        .where(sql`${transactions.metadata}::json->>'transferId' = ${transferData.id.toString()}`);

      console.log('Transfer marked as completed:', transferData.reference);
    }

    if (event.event === 'transfer.failed' || event.event === 'transfer.reversed') {
      const transferData = event.data;

      // Find the transaction and refund the amount
      const [transaction] = await db
        .select()
        .from(transactions)
        .where(sql`${transactions.metadata}::json->>'transferId' = ${transferData.id.toString()}`);

      if (transaction) {
        // Refund to sender's wallet (amount + fee)
        const refundAmount = parseFloat(transaction.amount) + parseFloat(transaction.fee || '0');
        await db.update(wallets)
          .set({
            balance: sql`${wallets.balance} + ${refundAmount}`,
            updatedAt: new Date(),
          })
          .where(eq(wallets.userId, transaction.senderId));

        // Update transaction status
        await db.update(transactions)
          .set({
            status: 'refunded',
            metadata: sql`jsonb_set(metadata, '{paystackStatus}', '"failed"')`,
            updatedAt: new Date(),
          })
          .where(sql`${transactions.metadata}::json->>'transferId' = ${transferData.id.toString()}`);

        console.log('Transfer failed, amount refunded:', transferData.reference);
      }
    }

    res.json({ status: 'success' });

  } catch (error) {
    console.error('Paystack webhook error:', error);
    res.status(500).json({ error: 'Webhook processing failed' });
  }
});

// ============================================
// SEON WEBHOOK HANDLER
// ============================================

// POST /api/webhooks/seon
router.post('/seon', express.json(), async (req, res) => {
  try {
    // Verify SEON webhook signature (if provided)
    const signature = req.headers['x-seon-signature'] as string;
    
    if (signature && process.env.SEON_WEBHOOK_SECRET) {
      const expectedSignature = crypto
        .createHmac('sha256', process.env.SEON_WEBHOOK_SECRET)
        .update(JSON.stringify(req.body))
        .digest('hex');
      
      if (signature !== expectedSignature) {
        console.error('Invalid SEON webhook signature');
        return res.status(400).json({ error: 'Invalid signature' });
      }
    }

    const event = req.body;
    console.log('SEON webhook received:', event.type || 'unknown');

    // Handle different SEON event types
    switch (event.type) {
      case 'fraud.alert':
        // High-risk fraud detected
        console.warn('SEON Fraud Alert:', {
          userId: event.data?.user_id,
          score: event.data?.score,
          reasons: event.data?.reasons,
        });
        
        // Could trigger additional security measures here
        // e.g., freeze wallet, require re-verification, notify admin
        break;

      case 'device.new':
        // New device detected for user
        console.log('SEON New Device:', {
          userId: event.data?.user_id,
          deviceFingerprint: event.data?.device_fingerprint,
        });
        break;

      case 'risk.update':
        // Risk score updated
        console.log('SEON Risk Update:', {
          userId: event.data?.user_id,
          newScore: event.data?.score,
        });
        break;

      default:
        console.log(`Unhandled SEON event type: ${event.type}`);
    }

    res.json({ received: true });
  } catch (error) {
    console.error('SEON webhook error:', error);
    res.status(500).json({ error: 'Webhook processing failed' });
  }
});

// ============================================
// SMILE ID WEBHOOK HANDLER
// ============================================

// POST /api/webhooks/smileid
router.post('/smileid', express.json(), async (req, res) => {
  try {
    // Verify SmileID webhook signature
    const signature = req.headers['x-smileid-signature'] as string;
    const timestamp = req.headers['x-smileid-timestamp'] as string;
    
    if (signature && process.env.SMILE_ID_API_KEY) {
      const expectedSignature = crypto
        .createHmac('sha256', process.env.SMILE_ID_API_KEY)
        .update(`${timestamp}${JSON.stringify(req.body)}`)
        .digest('base64');
      
      if (signature !== expectedSignature) {
        console.error('Invalid SmileID webhook signature');
        return res.status(400).json({ error: 'Invalid signature' });
      }
    }

    const event = req.body;
    console.log('SmileID webhook received:', event.ResultCode || event.code);

    const jobId = event.job_id || event.partner_params?.job_id;
    const userId = event.partner_params?.user_id;

    if (!jobId) {
      console.error('SmileID webhook missing job_id');
      return res.status(400).json({ error: 'Missing job_id' });
    }

    // Find the verification job
    const [job] = await db
      .select()
      .from(verificationJobs)
      .where(eq(verificationJobs.jobId, jobId));

    if (!job) {
      console.error(`SmileID verification job not found: ${jobId}`);
      return res.status(404).json({ error: 'Job not found' });
    }

    // Determine verification result
    const resultCode = event.ResultCode || event.result?.ResultCode;
    const confidence = event.ConfidenceValue || event.result?.ConfidenceValue || 0;
    const isSuccess = resultCode === '1012' || resultCode === '0810';
    const isMatch = resultCode === '1012';
    
    // Update verification job status
    const newStatus = isSuccess ? 'completed' : 'failed';
    
    await db.update(verificationJobs)
      .set({
        status: newStatus,
        confidence,
        resultCode,
        resultText: event.ResultText || event.result?.ResultText || 'Webhook received',
        updatedAt: new Date(),
      })
      .where(eq(verificationJobs.jobId, jobId));

    // If verification successful, update user KYC status
    if (isSuccess && isMatch && job.userId) {
      await db.update(users)
        .set({
          kycStatus: 'verified',
          updatedAt: new Date(),
        })
        .where(eq(users.id, job.userId));

      // Update KYC document status if exists
      await db.update(kycDocuments)
        .set({
          status: 'approved',
          updatedAt: new Date(),
        })
        .where(eq(kycDocuments.userId, job.userId));

      // Send notification to user
      await notificationService.createNotification({
        userId: job.userId,
        type: 'kyc_approved',
        title: 'KYC Verified! ✅',
        message: 'Your identity has been verified successfully. You now have full access to all features.',
        actionUrl: '/profile',
        metadata: { confidence, jobId },
        sendSMS: true,
        sendEmail: true,
      });

      console.log(`KYC verified for user ${job.userId}, confidence: ${confidence}%`);
    } else if (!isSuccess) {
      // Update KYC document status to rejected
      await db.update(kycDocuments)
        .set({
          status: 'rejected',
          adminNotes: event.ResultText || 'Verification failed',
          updatedAt: new Date(),
        })
        .where(eq(kycDocuments.userId, job.userId!));

      // Send notification about failed verification
      await notificationService.createNotification({
        userId: job.userId!,
        type: 'kyc_rejected',
        title: 'Verification Failed',
        message: 'Your identity verification was unsuccessful. Please try again with clearer documents.',
        actionUrl: '/profile/verify',
        metadata: { resultCode, jobId },
        sendSMS: true,
        sendEmail: true,
      });

      console.log(`KYC verification failed for user ${job.userId}: ${resultCode}`);
    }

    res.json({ received: true, status: newStatus });
  } catch (error) {
    console.error('SmileID webhook error:', error);
    res.status(500).json({ error: 'Webhook processing failed' });
  }
});

export default router;