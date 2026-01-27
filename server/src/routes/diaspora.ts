import express from 'express';
import { eq, desc, sql } from 'drizzle-orm';
import { authenticateToken } from '../middleware/auth';
import { createPaymentIntent, PaymentIntentMetadata } from '../services/stripe';
import { getUsdToGhsRate } from '../services/exchangeRate';
import { db } from '../db';
import { users, pendingTransfers, transactions } from '../db/schema';

const router = express.Router();

// GET /api/diaspora/dashboard
router.get('/dashboard', authenticateToken, async (req, res) => {
  try {
    // Only allow diaspora users
    if (req.user?.userType !== 'diaspora') {
      return res.status(403).json({ error: 'Access denied. Diaspora users only.' });
    }

    const userId = req.user.id;

    // Get user info
    const [user] = await db.select().from(users).where(eq(users.id, userId));
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Get recent recipients (last 5 unique phone numbers sent to, with total amounts)
    const recentRecipientsQuery = await db
      .select({
        phone: transactions.recipientPhone,
        name: sql<string>`COALESCE(${transactions.recipientPhone}, 'Unknown')`, // Simplified - in real app would have recipient names
        totalAmount: sql<number>`SUM(${transactions.amount})`,
        lastTransferDate: sql<Date>`MAX(${transactions.createdAt})`,
      })
      .from(transactions)
      .where(eq(transactions.senderId, userId))
      .where(sql`${transactions.status} IN ('completed', 'pending')`)
      .groupBy(transactions.recipientPhone)
      .orderBy(desc(sql`MAX(${transactions.createdAt})`))
      .limit(5);

    // Get recent transfers (last 10 transactions)
    const recentTransfers = await db
      .select({
        id: transactions.id,
        recipientPhone: transactions.recipientPhone,
        recipientName: sql<string>`COALESCE(${transactions.recipientPhone}, 'Unknown')`, // Simplified
        amount: transactions.amount,
        currency: transactions.currency,
        fee: transactions.fee,
        status: transactions.status,
        createdAt: transactions.createdAt,
        stripePaymentId: transactions.stripePaymentId,
      })
      .from(transactions)
      .where(eq(transactions.senderId, userId))
      .orderBy(desc(transactions.createdAt))
      .limit(10);

    // Get pending transfers count
    const pendingCountResult = await db
      .select({ count: sql<number>`COUNT(*)` })
      .from(pendingTransfers)
      .where(eq(pendingTransfers.senderId, userId))
      .where(eq(pendingTransfers.status, 'pending'));

    const pendingTransfersCount = pendingCountResult[0]?.count || 0;

    // Convert amounts to USD for display (simplified conversion)
    const recentTransfersWithUsd = recentTransfers.map(transfer => ({
      ...transfer,
      amountUsd: transfer.currency === 'GHS' ? Math.round((parseFloat(transfer.amount) / 12) * 100) / 100 : parseFloat(transfer.amount), // Rough conversion
      amountGhs: transfer.currency === 'USD' ? Math.round((parseFloat(transfer.amount) * 12) * 100) / 100 : parseFloat(transfer.amount), // Rough conversion
    }));

    res.json({
      userName: user.name,
      recentRecipients: recentRecipientsQuery.map(recipient => ({
        phone: recipient.phone,
        name: recipient.phone || 'Unknown Recipient', // Simplified - would have proper names in real app
        totalAmount: parseFloat(recipient.totalAmount),
        lastTransferDate: recipient.lastTransferDate,
      })),
      recentTransfers: recentTransfersWithUsd,
      pendingTransfersCount,
    });

  } catch (error) {
    console.error('Get dashboard error:', error);
    res.status(500).json({ error: 'Failed to load dashboard data' });
  }
});

// POST /api/diaspora/check-recipient
router.post('/check-recipient', authenticateToken, async (req, res) => {
  try {
    const { phone } = req.body;

    if (!phone) {
      return res.status(400).json({ error: 'Phone number is required' });
    }

    // Format phone to +233XXXXXXXXX
    let formattedPhone = phone;
    if (phone.startsWith('0') && phone.length === 10) {
      // Convert 0244123456 to +233244123456
      formattedPhone = '+233' + phone.substring(1);
    } else if (!phone.startsWith('+233')) {
      return res.status(400).json({ error: 'Invalid phone format. Use 0244123456 or +233244123456' });
    }

    // Validate final format
    const phoneRegex = /^\+233\d{9}$/;
    if (!phoneRegex.test(formattedPhone)) {
      return res.status(400).json({ error: 'Invalid Ghana phone number format' });
    }

    // Check if user exists
    const [existingUser] = await db.select().from(users).where(eq(users.phone, formattedPhone));

    res.json({
      exists: !!existingUser,
      userName: existingUser ? existingUser.name : null,
      formattedPhone,
    });

  } catch (error) {
    console.error('Check recipient error:', error);
    res.status(500).json({ error: 'Failed to check recipient' });
  }
});

// POST /api/diaspora/create-payment-intent
router.post('/create-payment-intent', authenticateToken, async (req, res) => {
  try {
    const { amount, recipientPhone } = req.body;

    // Validate input
    if (!amount || !recipientPhone) {
      return res.status(400).json({ error: 'Amount and recipient phone are required' });
    }

    if (typeof amount !== 'number' || amount <= 0) {
      return res.status(400).json({ error: 'Amount must be a positive number' });
    }

    // Validate phone format (Ghana format)
    const phoneRegex = /^\+233\d{9}$/;
    if (!phoneRegex.test(recipientPhone)) {
      return res.status(400).json({ error: 'Invalid phone format. Use +233XXXXXXXXX' });
    }

    // Ensure user is diaspora
    if (req.user!.userType !== 'diaspora') {
      return res.status(403).json({ error: 'Only diaspora users can create payment intents' });
    }

    // Get current exchange rate
    const { rate } = await getUsdToGhsRate();

    // Calculate GHS equivalent
    const amountGhs = Math.round((amount * rate) * 100) / 100;

    // Calculate fee: $3 for amounts under $500, $5 for above
    const fee = amount < 500 ? 3 : 5;
    const totalAmount = amount + fee;

    // Create payment intent metadata
    const metadata: PaymentIntentMetadata = {
      userId: req.user!.id.toString(),
      recipientPhone,
      amountGhs: amountGhs.toString(),
      usdAmount: amount.toString(),
      rate: rate.toString(),
    };

    // Create Stripe payment intent
    const paymentIntent = await createPaymentIntent(totalAmount, metadata);

    res.json({
      clientSecret: paymentIntent.client_secret,
      fee,
      totalAmount,
      amountGhs,
      rate,
      paymentIntentId: paymentIntent.id,
    });

  } catch (error) {
    console.error('Create payment intent error:', error);
    res.status(500).json({ error: 'Failed to create payment intent' });
  }
});

// POST /api/diaspora/process-transfer
router.post('/process-transfer', authenticateToken, async (req, res) => {
  try {
    const { stripePaymentId, recipientPhone, amountUsd, amountGhs } = req.body;

    if (!stripePaymentId || !recipientPhone || !amountUsd || !amountGhs) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    // Ensure user is diaspora
    if (req.user!.userType !== 'diaspora') {
      return res.status(403).json({ error: 'Only diaspora users can process transfers' });
    }

    // Check if recipient exists
    const [recipient] = await db.select().from(users).where(eq(users.phone, recipientPhone));

    let transactionId: string;
    let status: string;

    if (recipient) {
      // Existing recipient - instant transfer
      // Create transaction record
      const [transaction] = await db.insert(transactions).values({
        type: 'diaspora_send',
        senderId: req.user!.id,
        recipientId: recipient.id,
        recipientPhone,
        amount: amountUsd,
        currency: 'USD',
        fee: amountUsd < 500 ? 3 : 5,
        status: 'completed',
        stripePaymentId,
        metadata: {
          amountGhs,
          exchangeRate: (amountGhs / amountUsd).toFixed(4),
        },
      }).returning();

      // Add money to recipient's wallet
      await db.update(wallets)
        .set({
          balance: sql`${wallets.balance} + ${amountGhs}`,
          updatedAt: new Date(),
        })
        .where(eq(wallets.userId, recipient.id));

      transactionId = transaction.id.toString();
      status = 'completed';

      // Send SMS to recipient
      try {
        const twilioClient = twilio(process.env.TWILIO_SID!, process.env.TWILIO_AUTH_TOKEN!);
        await twilioClient.messages.create({
          body: `You received �${amountGhs.toFixed(2)} from ${req.user!.name} via HastraPay!`,
          from: process.env.TWILIO_PHONE!,
          to: recipientPhone,
        });
      } catch (smsError) {
        console.error('SMS send error:', smsError);
        // Don't fail the transaction if SMS fails
      }

    } else {
      // New recipient - pending transfer
      // Create pending transfer record
      const [pendingTransfer] = await db.insert(pendingTransfers).values({
        senderId: req.user!.id,
        recipientPhone,
        amountGhs,
        amountUsd,
        stripePaymentId,
        expiresAt: new Date(Date.now() + 72 * 60 * 60 * 1000), // 72 hours
        status: 'pending',
      }).returning();

      // Create transaction record
      const [transaction] = await db.insert(transactions).values({
        type: 'diaspora_send',
        senderId: req.user!.id,
        recipientPhone,
        amount: amountUsd,
        currency: 'USD',
        fee: amountUsd < 500 ? 3 : 5,
        status: 'pending',
        stripePaymentId,
        metadata: {
          amountGhs,
          pendingTransferId: pendingTransfer.id,
          exchangeRate: (amountGhs / amountUsd).toFixed(4),
        },
      }).returning();

      transactionId = transaction.id.toString();
      status = 'pending';

      // Send SMS to new recipient
      try {
        const twilioClient = twilio(process.env.TWILIO_SID!, process.env.TWILIO_AUTH_TOKEN!);
        await twilioClient.messages.create({
          body: `Someone sent you �${amountGhs.toFixed(2)}! Download HastraPay to claim: https://hastrapay.com/download`,
          from: process.env.TWILIO_PHONE!,
          to: recipientPhone,
        });
      } catch (smsError) {
        console.error('SMS send error:', smsError);
        // Don't fail the transaction if SMS fails
      }
    }

    res.json({
      transactionId,
      status,
      message: status === 'completed'
        ? 'Money sent successfully!'
        : 'Transfer created. Recipient will receive SMS to claim funds.',
    });

  } catch (error) {
    console.error('Process transfer error:', error);
    res.status(500).json({ error: 'Failed to process transfer' });
  }
});

// GET /api/diaspora/pending-transfers
router.get('/pending-transfers', authenticateToken, async (req, res) => {
  try {
    // Only allow diaspora users
    if (req.user?.userType !== 'diaspora') {
      return res.status(403).json({ error: 'Access denied. Diaspora users only.' });
    }

    const pendingTransfers = await db
      .select({
        id: pendingTransfers.id,
        recipientPhone: pendingTransfers.recipientPhone,
        amountGhs: pendingTransfers.amountGhs,
        amountUsd: pendingTransfers.amountUsd,
        expiresAt: pendingTransfers.expiresAt,
        createdAt: pendingTransfers.createdAt,
        status: pendingTransfers.status,
      })
      .from(pendingTransfers)
      .where(eq(pendingTransfers.senderId, req.user.id))
      .where(eq(pendingTransfers.status, 'pending'));

    // Add hours remaining for each transfer
    const now = new Date();
    const transfersWithExpiry = pendingTransfers.map(transfer => {
      const expiresAt = new Date(transfer.expiresAt);
      const hoursRemaining = Math.max(0, Math.ceil((expiresAt.getTime() - now.getTime()) / (1000 * 60 * 60)));

      return {
        ...transfer,
        hoursRemaining,
        expiresAt: transfer.expiresAt.toISOString(),
        createdAt: transfer.createdAt.toISOString(),
      };
    });

    res.json({
      pendingTransfers: transfersWithExpiry,
      count: transfersWithExpiry.length,
    });

  } catch (error) {
    console.error('Get pending transfers error:', error);
    res.status(500).json({ error: 'Failed to fetch pending transfers' });
  }
});

// POST /api/diaspora/cancel-transfer
router.post('/cancel-transfer', authenticateToken, async (req, res) => {
  try {
    // Only allow diaspora users
    if (req.user?.userType !== 'diaspora') {
      return res.status(403).json({ error: 'Access denied. Diaspora users only.' });
    }

    const { transferId } = req.body;

    if (!transferId) {
      return res.status(400).json({ error: 'Transfer ID is required' });
    }

    // Find the pending transfer
    const [transfer] = await db
      .select()
      .from(pendingTransfers)
      .where(eq(pendingTransfers.id, transferId))
      .where(eq(pendingTransfers.senderId, req.user.id))
      .where(eq(pendingTransfers.status, 'pending'));

    if (!transfer) {
      return res.status(404).json({ error: 'Pending transfer not found' });
    }

    // Update pending transfer status to expired
    await db.update(pendingTransfers)
      .set({
        status: 'expired',
      })
      .where(eq(pendingTransfers.id, transferId));

    // Update transaction status to refunded
    await db.update(transactions)
      .set({
        status: 'refunded',
      })
      .where(eq(transactions.metadata.pendingTransferId, transferId.toString()));

    // Attempt to refund via Stripe
    try {
      await createRefund(transfer.stripePaymentId);
      console.log(`Manually refunded payment ${transfer.stripePaymentId} for transfer ${transferId}`);
    } catch (refundError) {
      console.error(`Failed to refund payment ${transfer.stripePaymentId}:`, refundError);
      return res.status(500).json({ error: 'Transfer cancelled but refund failed. Please contact support.' });
    }

    res.json({
      message: 'Transfer cancelled and refunded successfully',
      transferId,
    });

  } catch (error) {
    console.error('Cancel transfer error:', error);
    res.status(500).json({ error: 'Failed to cancel transfer' });
  }
});

export default router;