import express from 'express';
import { eq, sql, desc, and } from 'drizzle-orm';
import twilio from 'twilio';
import { authenticateToken } from '../middleware/auth';
import { db } from '../db';
import { users, wallets, transactions, pendingTransfers, kycDocuments } from '../db/schema';
import { createMoMoTransferRecipient, initiateMoMoTransfer, generateTransferReference, purchaseAirtime, generateAirtimeReference } from '../services/paystack';
import * as notificationService from '../services/notifications';
import * as smsService from '../services/sms';
import * as walletService from '../services/wallet';

const router = express.Router();

// POST /api/local/check-recipient
router.post('/check-recipient', authenticateToken, async (req, res) => {
  try {
    // Only allow local users
    if (req.user?.userType !== 'local') {
      return res.status(403).json({ error: 'Access denied. Local users only.' });
    }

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
      return res.status(400).json({ error: 'Invalid phone format' });
    }

    // Check if user exists
    const [user] = await db.select().from(users).where(eq(users.phone, formattedPhone));

    res.json({
      exists: !!user,
      userName: user?.name || null,
      formattedPhone,
    });

  } catch (error) {
    console.error('Check recipient error:', error);
    res.status(500).json({ error: 'Failed to check recipient' });
  }
});

// GET /api/local/dashboard
router.get('/dashboard', authenticateToken, async (req, res) => {
  try {
    // Only allow local users
    if (req.user?.userType !== 'local') {
      return res.status(403).json({ error: 'Access denied. Local users only.' });
    }

    const userId = req.user.id;

    // Get user info
    const [user] = await db.select().from(users).where(eq(users.id, userId));
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Get wallet balance
    const [wallet] = await db.select().from(wallets).where(eq(wallets.userId, userId));
    if (!wallet) {
      return res.status(404).json({ error: 'Wallet not found' });
    }

    // Get recent transactions (last 5 received transactions)
    const recentTransactions = await db
      .select({
        id: transactions.id,
        senderName: sql<string>`COALESCE(${users.name}, 'Unknown')`,
        amount: transactions.amount,
        currency: transactions.currency,
        createdAt: transactions.createdAt,
        type: transactions.type,
      })
      .from(transactions)
      .leftJoin(users, eq(transactions.senderId, users.id))
      .where(and(
        eq(transactions.recipientId, userId),
        eq(transactions.status, 'completed')
      ))
      .orderBy(desc(transactions.createdAt))
      .limit(5);

    // Check for pending received amount (from pending transfers that haven't been claimed yet)
    const pendingResult = await db
      .select({
        totalPending: sql<number>`COALESCE(SUM(${pendingTransfers.amountGhs}), 0)`,
      })
      .from(pendingTransfers)
      .where(eq(pendingTransfers.recipientPhone, user.phone))
      .where(eq(pendingTransfers.status, 'pending'));

    const pendingReceivedAmount = pendingResult[0]?.totalPending || 0;

    res.json({
      userName: user.name,
      walletBalance: parseFloat(wallet.balance),
      currency: wallet.currency,
      recentTransactions: recentTransactions.map(tx => ({
        id: tx.id,
        senderName: tx.senderName,
        amount: parseFloat(tx.amount),
        currency: tx.currency,
        createdAt: tx.createdAt.toISOString(),
        type: tx.type,
      })),
      pendingReceivedAmount: parseFloat(pendingReceivedAmount.toString()),
    });

  } catch (error) {
    console.error('Get local dashboard error:', error);
    res.status(500).json({ error: 'Failed to load dashboard data' });
  }
});

// POST /api/local/send-money
router.post('/send-money', authenticateToken, async (req, res) => {
  try {
    // Only allow local users
    if (req.user?.userType !== 'local') {
      return res.status(403).json({ error: 'Access denied. Local users only.' });
    }

    const { recipientPhone, amount, type } = req.body;
    const senderId = req.user.id;

    // Validation
    if (!recipientPhone || !amount || type !== 'wallet') {
      return res.status(400).json({ error: 'Recipient phone, amount, and type=wallet are required' });
    }

    // Validate amount
    if (typeof amount !== 'number' || amount <= 0 || amount > 10000) {
      return res.status(400).json({ error: 'Amount must be between ₵0.01 and ₵10,000' });
    }

    // Get sender wallet
    const senderWallet = await walletService.getWalletByUserId(senderId);
    if (!senderWallet) {
      return res.status(404).json({ error: 'Sender wallet not found' });
    }

    // Convert to cents for wallet service
    const amountCents = walletService.convertToCents(amount);

    // Validate sufficient balance
    if (!(await walletService.validateSufficientBalance(senderWallet.id, amountCents))) {
      return res.status(400).json({ error: 'Insufficient balance' });
    }

    // Validate daily limit
    if (!(await walletService.validateDailyLimit(senderWallet.id, amountCents))) {
      return res.status(400).json({ error: `Amount exceeds daily limit of ${walletService.formatGHS(senderWallet.dailyLimitCents)}` });
    }

    // Find recipient
    const [recipient] = await db.select().from(users).where(eq(users.phone, recipientPhone));
    if (!recipient) {
      return res.status(404).json({ error: 'Recipient not found or not registered' });
    }

    if (recipient.id === senderId) {
      return res.status(400).json({ error: 'Cannot send money to yourself' });
    }

    // Get recipient wallet
    const recipientWallet = await walletService.getWalletByUserId(recipient.id);
    if (!recipientWallet) {
      return res.status(404).json({ error: 'Recipient wallet not found' });
    }

    // Execute P2P transfer using wallet service (creates ledger entries)
    const { senderTx, recipientTx, reference } = await walletService.executeP2PTransfer({
      senderWalletId: senderWallet.id,
      recipientWalletId: recipientWallet.id,
      amountCents,
      description: `Transfer to ${recipient.name}`,
      metadata: {
        recipientPhone,
        senderName: req.user.name,
        recipientName: recipient.name,
      },
    });

    // Also create high-level transaction record for backward compatibility
    const [transaction] = await db.insert(transactions).values({
      type: 'local_p2p',
      senderId,
      recipientId: recipient.id,
      amount: amount.toString(),
      currency: 'GHS',
      fee: '0',
      status: 'completed',
      completedAt: new Date(),
      metadata: { 
        walletReference: reference,
        senderTxId: senderTx.id,
        recipientTxId: recipientTx.id,
      },
    }).returning();

    // Get new sender balance
    const updatedSenderWallet = await walletService.getWalletById(senderWallet.id);
    const newBalance = updatedSenderWallet ? walletService.convertFromCents(updatedSenderWallet.balanceCents) : 0;

    // Create notifications
    await notificationService.createNotification({
      userId: senderId,
      type: 'money_sent',
      title: 'Money Sent! 📤',
      message: `You sent ₵${amount.toFixed(2)} to ${recipient.name}.`,
      actionUrl: '/history',
      metadata: {
        amount,
        recipientId: recipient.id,
        recipientName: recipient.name,
        transactionType: 'local_p2p',
        walletReference: reference,
      },
    });

    await notificationService.createNotification({
      userId: recipient.id,
      type: 'money_received',
      title: 'Money Received! 💰',
      message: `You received ₵${amount.toFixed(2)} from ${req.user.name || 'someone'}.`,
      actionUrl: '/history',
      metadata: {
        amount,
        senderId,
        senderName: req.user.name,
        transactionType: 'local_p2p',
        walletReference: reference,
      },
      sendSMS: true,
    });

    // Send SMS to recipient
    await smsService.sendMoneyReceivedSMS(recipientPhone, amount, req.user.name || 'HastraPay User');

    res.json({
      success: true,
      transactionId: transaction.id,
      walletReference: reference,
      newBalance,
      message: `Successfully sent ₵${amount.toFixed(2)} to ${recipient.name}`,
    });

  } catch (error: any) {
    console.error('Send money error:', error);
    
    // Handle wallet service errors
    if (error.code) {
      switch (error.code) {
        case 'INSUFFICIENT_BALANCE':
          return res.status(400).json({ error: 'Insufficient balance' });
        case 'DAILY_LIMIT_EXCEEDED':
          return res.status(400).json({ error: error.message });
        case 'WALLET_FROZEN':
          return res.status(403).json({ error: 'Your wallet is frozen. Please contact support.' });
        case 'VERSION_CONFLICT':
          return res.status(409).json({ error: 'Transaction conflict. Please try again.' });
        default:
          return res.status(500).json({ error: 'Failed to send money' });
      }
    }
    
    res.status(500).json({ error: 'Failed to send money' });
  }
});

// POST /api/local/send-to-momo
router.post('/send-to-momo', authenticateToken, async (req, res) => {
  try {
    // Only allow local users
    if (req.user?.userType !== 'local') {
      return res.status(403).json({ error: 'Access denied. Local users only.' });
    }

    const { recipientPhone, amount, network } = req.body;
    const senderId = req.user.id;

    // Validation
    if (!recipientPhone || !amount || !network) {
      return res.status(400).json({ error: 'Recipient phone, amount, and network are required' });
    }

    // Validate network
    const validNetworks = ['mtn', 'vodafone', 'airteltigo', 'telecel'];
    if (!validNetworks.includes(network)) {
      return res.status(400).json({ error: 'Invalid network. Must be mtn, vodafone, airteltigo, or telecel' });
    }

    // Validate amount
    if (typeof amount !== 'number' || amount <= 0 || amount > 10000) {
      return res.status(400).json({ error: 'Amount must be between ₵0.01 and ₵10,000' });
    }

    // Calculate fee: ₵2 for amounts under ₵500, ₵5 for above
    const fee = amount < 500 ? 2 : 5;
    const totalDeduction = amount + fee;
    const totalDeductionCents = walletService.convertToCents(totalDeduction);

    // Get sender wallet using wallet service
    const senderWallet = await walletService.getWalletByUserId(senderId);
    if (!senderWallet) {
      return res.status(404).json({ error: 'Sender wallet not found' });
    }

    // Check balance using wallet service
    if (!(await walletService.validateSufficientBalance(senderWallet.id, totalDeductionCents))) {
      return res.status(400).json({ error: 'Insufficient balance to cover amount and fees' });
    }

    // Check daily limit
    const amountCents = walletService.convertToCents(amount);
    if (!(await walletService.validateDailyLimit(senderWallet.id, amountCents))) {
      return res.status(400).json({ error: `Amount exceeds daily limit of ${walletService.formatGHS(senderWallet.dailyLimitCents)}` });
    }

    // Generate unique references
    const paystackRef = generateTransferReference();
    const walletRef = walletService.generateWalletReference('MOMO');

    try {
      // Create transfer recipient
      const recipientResponse = await createMoMoTransferRecipient({
        recipientPhone,
        amount,
        network,
        description: `Transfer from ${req.user.name || 'HastraPay user'}`,
      });

      if (!recipientResponse.status) {
        return res.status(400).json({ error: 'Failed to create transfer recipient' });
      }

      // Initiate transfer
      const transferResponse = await initiateMoMoTransfer(
        recipientResponse.data.recipient_code,
        amount,
        paystackRef
      );

      if (!transferResponse.status) {
        return res.status(400).json({ error: 'Failed to initiate transfer' });
      }

      // Deduct from sender wallet using wallet service (creates ledger entry)
      const walletTx = await walletService.debitWallet({
        walletId: senderWallet.id,
        amountCents: totalDeductionCents,
        type: 'CASH_OUT',
        channel: 'MOMO',
        reference: walletRef,
        externalRef: paystackRef,
        description: `MoMo transfer to ${recipientPhone} (${network.toUpperCase()})`,
        metadata: {
          recipientPhone,
          network,
          amount,
          fee,
          transferId: transferResponse.data?.id,
          recipientCode: recipientResponse.data.recipient_code,
        },
      });

      // Create high-level transaction record for backward compatibility
      const [transaction] = await db.insert(transactions).values({
        type: 'momo_out',
        senderId,
        recipientPhone,
        amount: amount.toString(),
        currency: 'GHS',
        fee: fee.toString(),
        status: 'pending', // Will be updated via webhook
        paystackReference: paystackRef,
        metadata: {
          transferId: transferResponse.data?.id,
          recipientCode: recipientResponse.data.recipient_code,
          network,
          walletReference: walletRef,
          walletTxId: walletTx.id,
        },
        createdAt: new Date(),
      }).returning();

      // Get updated balance
      const updatedWallet = await walletService.getWalletById(senderWallet.id);
      const newBalance = updatedWallet ? walletService.convertFromCents(updatedWallet.balanceCents) : 0;

      // Send SMS confirmation to sender
      try {
        const twilioClient = twilio(process.env.TWILIO_SID!, process.env.TWILIO_AUTH_TOKEN!);
        await twilioClient.messages.create({
          body: `MoMo transfer initiated! ₵${amount.toFixed(2)} sent to ${recipientPhone} (${network.toUpperCase()}). Fee: ₵${fee.toFixed(2)}. Reference: ${paystackRef.substring(0, 10)}...`,
          from: process.env.TWILIO_PHONE!,
          to: req.user.phone || '',
        });
      } catch (smsError) {
        console.error('SMS send error:', smsError);
        // Don't fail the transaction if SMS fails
      }

      res.json({
        success: true,
        transactionId: transaction.id,
        walletReference: walletRef,
        reference: paystackRef,
        newBalance,
        fee,
        message: `MoMo transfer initiated to ${recipientPhone}. Reference: ${paystackRef}`,
        transferData: transferResponse.data,
      });

    } catch (paystackError) {
      console.error('Paystack transfer error:', paystackError);
      return res.status(500).json({ error: 'Payment processing failed. Please try again.' });
    }

  } catch (error: any) {
    console.error('Send to MoMo error:', error);
    
    // Handle wallet service errors
    if (error.code) {
      switch (error.code) {
        case 'INSUFFICIENT_BALANCE':
          return res.status(400).json({ error: 'Insufficient balance to cover amount and fees' });
        case 'WALLET_FROZEN':
          return res.status(403).json({ error: 'Your wallet is frozen. Please contact support.' });
        default:
          return res.status(500).json({ error: 'Failed to send money to MoMo' });
      }
    }
    
    res.status(500).json({ error: 'Failed to send money to MoMo' });
  }
});

// POST /api/local/buy-airtime
router.post('/buy-airtime', authenticateToken, async (req, res) => {
  try {
    // Only allow local users
    if (req.user?.userType !== 'local') {
      return res.status(403).json({ error: 'Access denied. Local users only.' });
    }

    const { phone, amount, network } = req.body;
    const userId = req.user.id;

    // Validation
    if (!phone || !amount || !network) {
      return res.status(400).json({ error: 'Phone, amount, and network are required' });
    }

    // Validate network
    const validNetworks = ['mtn', 'vodafone', 'airteltigo', 'telecel'];
    if (!validNetworks.includes(network)) {
      return res.status(400).json({ error: 'Invalid network. Must be mtn, vodafone, airteltigo, or telecel' });
    }

    // Validate amount: min ₵1, max ₵500
    if (typeof amount !== 'number' || amount < 1 || amount > 500) {
      return res.status(400).json({ error: 'Amount must be between ₵1 and ₵500' });
    }

    // Validate phone format
    const phoneRegex = /^\+233\d{9}$/;
    let formattedPhone = phone;
    if (phone.startsWith('0') && phone.length === 10) {
      formattedPhone = '+233' + phone.substring(1);
    }

    if (!phoneRegex.test(formattedPhone)) {
      return res.status(400).json({ error: 'Invalid phone format. Use 0244123456 or +233244123456' });
    }

    // Get user wallet using wallet service
    const wallet = await walletService.getWalletByUserId(userId);
    if (!wallet) {
      return res.status(404).json({ error: 'Wallet not found' });
    }

    // Convert to cents
    const amountCents = walletService.convertToCents(amount);

    // Check balance using wallet service
    if (!(await walletService.validateSufficientBalance(wallet.id, amountCents))) {
      return res.status(400).json({ error: 'Insufficient balance' });
    }

    // Generate references
    const paystackRef = generateAirtimeReference();
    const walletRef = walletService.generateWalletReference('AIR');

    try {
      // Purchase airtime via Paystack
      const airtimeResponse = await purchaseAirtime({
        phone: formattedPhone,
        amount,
        network: network as 'mtn' | 'vodafone' | 'airteltigo' | 'telecel',
      });

      if (!airtimeResponse.status) {
        return res.status(400).json({ error: 'Airtime purchase failed. Please try again.' });
      }

      // Deduct from wallet using wallet service (creates ledger entry)
      const walletTx = await walletService.debitWallet({
        walletId: wallet.id,
        amountCents,
        type: 'AIRTIME',
        channel: 'PAYSTACK',
        reference: walletRef,
        externalRef: paystackRef,
        description: `${network.toUpperCase()} airtime for ${formattedPhone}`,
        metadata: {
          network,
          phone: formattedPhone,
          airtimePurchaseId: airtimeResponse.data?.id,
        },
      });

      // Create high-level transaction record for backward compatibility
      const [transaction] = await db.insert(transactions).values({
        type: 'airtime',
        senderId: userId,
        recipientPhone: formattedPhone,
        amount: amount.toString(),
        currency: 'GHS',
        fee: '0',
        status: 'completed',
        paystackReference: paystackRef,
        metadata: {
          network,
          airtimePurchaseId: airtimeResponse.data?.id,
          walletReference: walletRef,
          walletTxId: walletTx.id,
        },
        completedAt: new Date(),
      }).returning();

      // Get updated balance
      const updatedWallet = await walletService.getWalletById(wallet.id);
      const newBalance = updatedWallet ? walletService.convertFromCents(updatedWallet.balanceCents) : 0;

      // Create notification
      await notificationService.createNotification({
        userId,
        type: 'airtime_purchased',
        title: 'Airtime Purchased! 📱',
        message: `Successfully purchased ₵${amount.toFixed(2)} ${network.toUpperCase()} airtime.`,
        actionUrl: '/history',
        metadata: {
          amount,
          network,
          phone: formattedPhone,
          reference: paystackRef,
          walletReference: walletRef,
        },
      });

      // Send SMS confirmation
      await smsService.sendAirtimeSMS(formattedPhone, amount, network);

      res.json({
        success: true,
        transactionId: transaction.id,
        walletReference: walletRef,
        reference: paystackRef,
        newBalance,
        message: `Successfully purchased ₵${amount.toFixed(2)} ${network.toUpperCase()} airtime`,
      });

    } catch (paystackError) {
      console.error('Paystack airtime purchase error:', paystackError);
      return res.status(500).json({ error: 'Airtime purchase failed. Please try again.' });
    }

  } catch (error: any) {
    console.error('Buy airtime error:', error);
    
    // Handle wallet service errors
    if (error.code) {
      switch (error.code) {
        case 'INSUFFICIENT_BALANCE':
          return res.status(400).json({ error: 'Insufficient balance' });
        case 'WALLET_FROZEN':
          return res.status(403).json({ error: 'Your wallet is frozen. Please contact support.' });
        default:
          return res.status(500).json({ error: 'Failed to purchase airtime' });
      }
    }
    
    res.status(500).json({ error: 'Failed to purchase airtime' });
  }
});

// POST /api/local/approve-kyc (Admin only - simplified for demo)
router.post('/approve-kyc/:userId', async (req, res) => {
  try {
    const userId = parseInt(req.params.userId);
    const adminId = 1; // In production, get from authenticated admin

    // Update KYC status
    const [updatedKYC] = await db.update(kycDocuments)
      .set({
        status: 'approved',
        reviewedAt: new Date(),
        reviewedBy: adminId,
        updatedAt: new Date(),
      })
      .where(eq(kycDocuments.userId, userId))
      .returning();

    if (!updatedKYC) {
      return res.status(404).json({ error: 'KYC document not found' });
    }

    // Update user KYC status
    await db.update(users)
      .set({
        kycStatus: 'verified',
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId));

    // Create notification
    await notificationService.createNotification({
      userId,
      type: 'kyc_approved',
      title: 'Account Verified! ✅',
      message: 'Congratulations! Your account has been verified. You now have access to premium features.',
      actionUrl: '/local/dashboard',
      metadata: {
        verifiedAt: new Date().toISOString(),
        newDailyLimit: 10000,
      },
      sendSMS: true,
      sendEmail: true,
    });

    res.json({ success: true, message: 'KYC approved successfully' });
  } catch (error) {
    console.error('Approve KYC error:', error);
    res.status(500).json({ error: 'Failed to approve KYC' });
  }
});

// POST /api/local/submit-kyc
router.post('/submit-kyc', authenticateToken, async (req, res) => {
  try {
    // Only allow local users
    if (req.user?.userType !== 'local') {
      return res.status(403).json({ error: 'Access denied. Only local users can submit KYC.' });
    }

    const userId = req.user.id;

    // Check if user already has a pending or approved KYC
    const [existingKYC] = await db.select().from(kycDocuments).where(eq(kycDocuments.userId, userId));
    if (existingKYC && (existingKYC.status === 'pending' || existingKYC.status === 'approved')) {
      return res.status(400).json({
        error: existingKYC.status === 'pending'
          ? 'You already have a pending KYC submission. Please wait for review.'
          : 'Your account is already verified.'
      });
    }

    // Handle file uploads (simplified - in production use proper file upload middleware)
    const { documentType, documentNumber } = req.body;

    // Validate inputs
    if (!documentType || !documentNumber) {
      return res.status(400).json({ error: 'Document type and number are required' });
    }

    if (!['ghana_card', 'passport'].includes(documentType)) {
      return res.status(400).json({ error: 'Invalid document type' });
    }

    // Validate document number format
    let numberRegex;
    if (documentType === 'ghana_card') {
      numberRegex = /^[A-Z]{2}\d{9}[A-Z]$/; // Ghana Card format: XX123456789X
    } else {
      numberRegex = /^[A-Z]\d{8}$/; // Passport format: X12345678
    }

    if (!numberRegex.test(documentNumber)) {
      return res.status(400).json({ error: 'Invalid document number format' });
    }

    // In a real implementation, you would upload files to Cloudinary here
    // For now, we'll use placeholder URLs
    const documentImageUrl = `https://via.placeholder.com/400x300?text=${documentType.toUpperCase()}+Document`;
    const selfieImageUrl = `https://via.placeholder.com/400x300?text=Selfie`;

    // Create KYC document record
    const [kycDoc] = await db.insert(kycDocuments).values({
      userId,
      documentType,
      documentNumber,
      documentImageUrl,
      selfieImageUrl,
      status: 'pending',
    }).returning();

    // Send admin notification (simplified - in production use email/SMS service)
    console.log(`🔔 New KYC submission from user ${userId}: ${documentType} - ${documentNumber}`);

    res.json({
      success: true,
      message: 'KYC documents submitted successfully. We will review your application within 1-2 business days.',
      kycId: kycDoc.id,
    });

  } catch (error) {
    console.error('Submit KYC error:', error);
    res.status(500).json({ error: 'Failed to submit KYC documents' });
  }
});

// GET /api/local/kyc-status
router.get('/kyc-status', authenticateToken, async (req, res) => {
  try {
    // Only allow local users
    if (req.user?.userType !== 'local') {
      return res.status(403).json({ error: 'Access denied. Only local users can check KYC status.' });
    }

    const userId = req.user.id;

    // Get user's KYC status
    const [user] = await db.select().from(users).where(eq(users.id, userId));
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Get KYC documents
    const kycDocs = await db
      .select()
      .from(kycDocuments)
      .where(eq(kycDocuments.userId, userId))
      .orderBy(desc(kycDocuments.createdAt));

    const latestKYC = kycDocs[0];

    res.json({
      kycStatus: user.kycStatus,
      dailyLimit: user.kycStatus === 'verified' ? 10000 : 500,
      hasSubmittedKYC: kycDocs.length > 0,
      latestSubmission: latestKYC ? {
        id: latestKYC.id,
        documentType: latestKYC.documentType,
        documentNumber: latestKYC.documentNumber,
        status: latestKYC.status,
        submittedAt: latestKYC.createdAt.toISOString(),
        reviewedAt: latestKYC.reviewedAt?.toISOString(),
        adminNotes: latestKYC.adminNotes,
      } : null,
      allSubmissions: kycDocs.map(doc => ({
        id: doc.id,
        documentType: doc.documentType,
        status: doc.status,
        submittedAt: doc.createdAt.toISOString(),
      })),
    });

  } catch (error) {
    console.error('KYC status error:', error);
    res.status(500).json({ error: 'Failed to fetch KYC status' });
  }
});

// POST /api/local/pay-bill
router.post('/pay-bill', authenticateToken, async (req, res) => {
  try {
    const { billType, provider, accountNumber, amount } = req.body;

    if (!billType || !provider || !accountNumber || !amount) {
      return res.status(400).json({ error: 'Bill type, provider, account number, and amount are required' });
    }

    // Validate amount: min ₵1, max ₵5000
    if (typeof amount !== 'number' || amount < 1 || amount > 5000) {
      return res.status(400).json({ error: 'Amount must be between ₵1 and ₵5000' });
    }

    // Validate bill type and provider
    const validBillTypes = ['electricity', 'water', 'internet', 'tv'];
    const validProviders = {
      electricity: ['ecg'],
      water: ['ghana_water'],
      internet: ['surfline', 'busy_internet'],
      tv: ['dstv'],
    };

    if (!validBillTypes.includes(billType)) {
      return res.status(400).json({ error: 'Invalid bill type' });
    }

    if (!validProviders[billType as keyof typeof validProviders]?.includes(provider)) {
      return res.status(400).json({ error: 'Invalid provider for this bill type' });
    }

    // Ensure user is local
    if (req.user!.userType !== 'local') {
      return res.status(403).json({ error: 'Only local users can pay bills' });
    }

    const userId = req.user!.id;

    // Get user's wallet using wallet service
    const wallet = await walletService.getWalletByUserId(userId);
    if (!wallet) {
      return res.status(404).json({ error: 'Wallet not found' });
    }

    // Convert to cents
    const amountCents = walletService.convertToCents(amount);

    // Check balance using wallet service
    if (!(await walletService.validateSufficientBalance(wallet.id, amountCents))) {
      return res.status(400).json({ error: 'Insufficient balance' });
    }

    // Check daily limit for bill payments (separate from transfers/airtime)
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [dailyBills] = await db
      .select({
        total: sql<number>`COALESCE(SUM(${transactions.amount}), 0)`,
      })
      .from(transactions)
      .where(eq(transactions.senderId, userId))
      .where(sql`${transactions.createdAt} >= ${today}`)
      .where(eq(transactions.type, 'bill'));

    const dailyUsed = Number(dailyBills.total);
    const dailyLimit = 10000; // ₵10000 daily bill payment limit

    if (dailyUsed + amount > dailyLimit) {
      const remaining = dailyLimit - dailyUsed;
      return res.status(400).json({
        error: `Daily bill payment limit exceeded. You can pay ₵${remaining.toFixed(2)} more today.`,
        remainingLimit: remaining
      });
    }

    // Generate unique references
    const paystackRef = `BILL_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const walletRef = walletService.generateWalletReference('BILL');

    // Validate account with provider (simplified - in production would call actual provider APIs)
    const accountValidation = await validateBillAccount(billType, provider, accountNumber);
    if (!accountValidation.valid) {
      return res.status(400).json({ error: accountValidation.message });
    }

    // Debit wallet using wallet service (creates ledger entry)
    const walletTx = await walletService.debitWallet({
      walletId: wallet.id,
      amountCents,
      type: 'BILL_PAYMENT',
      channel: 'PAYSTACK',
      reference: walletRef,
      externalRef: paystackRef,
      description: `${billType.charAt(0).toUpperCase() + billType.slice(1)} bill - ${provider.toUpperCase()} (${accountNumber})`,
      metadata: {
        billType,
        provider,
        accountNumber,
        accountName: accountValidation.accountName,
      },
    });

    // Create high-level transaction record for backward compatibility
    await db.insert(transactions).values({
      type: 'bill',
      senderId: userId,
      recipientPhone: accountNumber,
      amount: amount.toString(),
      currency: 'GHS',
      fee: '0',
      status: 'pending',
      stripePaymentId: paystackRef,
      metadata: {
        billType,
        provider,
        accountNumber,
        accountName: accountValidation.accountName,
        paystackReference: paystackRef,
        walletReference: walletRef,
        walletTxId: walletTx.id,
      },
    });

    try {
      // Call Paystack bill payment API (simplified - actual implementation would use specific endpoints)
      const paystackResponse = await fetch(`https://api.paystack.co/billpayment/${getPaystackBillEndpoint(billType)}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          account_number: accountNumber,
          amount: amountCents, // Already in pesewas
          provider: getPaystackProviderCode(provider),
        }),
      });

      const paystackData = await paystackResponse.json();

      if (!paystackResponse.ok) {
        throw new Error(paystackData.message || 'Paystack bill payment failed');
      }

      // Update transaction status to completed
      await db.update(transactions)
        .set({
          status: 'completed',
          completedAt: new Date(),
          metadata: sql`jsonb_set(metadata, '{paystackResponse}', ${JSON.stringify(paystackData)})`,
        })
        .where(sql`${transactions.stripePaymentId} = ${paystackRef}`);

      // Get updated balance
      const updatedWallet = await walletService.getWalletById(wallet.id);
      const newBalance = updatedWallet ? walletService.convertFromCents(updatedWallet.balanceCents) : 0;

      // Create notification
      await notificationService.createNotification({
        userId,
        type: 'bill_paid',
        title: 'Bill Paid! 💡',
        message: `Successfully paid ₵${amount.toFixed(2)} to ${provider.toUpperCase()} for account ${accountNumber}.`,
        actionUrl: '/history',
        metadata: {
          amount,
          billType,
          provider,
          accountNumber,
          accountName: accountValidation.accountName,
          reference: paystackRef,
          walletReference: walletRef,
        },
      });

      // Send SMS confirmation
      await smsService.sendBillPaymentSMS(req.user!.phone!, amount, provider, accountNumber);

      res.json({
        message: 'Bill payment successful!',
        transaction: {
          billType,
          provider,
          accountNumber,
          accountName: accountValidation.accountName,
          amount,
          reference: paystackRef,
          walletReference: walletRef,
          receiptNumber: paystackData.receipt_number || paystackRef,
          newBalance,
        },
      });

    } catch (paystackError) {
      console.error('Paystack bill payment error:', paystackError);

      // Refund: Credit the wallet back using wallet service
      try {
        const refundRef = walletService.generateWalletReference('RFND');
        await walletService.creditWallet({
          walletId: wallet.id,
          amountCents,
          type: 'TOP_UP', // Using TOP_UP for refund
          channel: 'WALLET',
          reference: refundRef,
          description: `Refund for failed bill payment: ${paystackRef}`,
          metadata: {
            originalReference: walletRef,
            reason: 'Paystack bill payment failed',
          },
        });

        await db.update(transactions)
          .set({
            status: 'refunded',
            metadata: sql`jsonb_set(metadata, '{error}', ${JSON.stringify('Paystack bill payment failed')})`,
          })
          .where(sql`${transactions.stripePaymentId} = ${paystackRef}`);
      } catch (refundError) {
        console.error('Refund failed:', refundError);
      }

      res.status(500).json({ error: 'Failed to pay bill. Amount has been refunded.' });
    }

  } catch (error: any) {
    console.error('Pay bill error:', error);
    
    // Handle wallet service errors
    if (error.code) {
      switch (error.code) {
        case 'INSUFFICIENT_BALANCE':
          return res.status(400).json({ error: 'Insufficient balance' });
        case 'WALLET_FROZEN':
          return res.status(403).json({ error: 'Your wallet is frozen. Please contact support.' });
        default:
          return res.status(500).json({ error: 'Failed to pay bill' });
      }
    }
    
    res.status(500).json({ error: 'Failed to pay bill' });
  }
});

// Helper function to validate bill account (simplified)
async function validateBillAccount(billType: string, provider: string, accountNumber: string) {
  // In production, this would call actual provider APIs
  // For demo, we'll simulate validation

  // Basic format validation
  if (billType === 'electricity' && accountNumber.length < 8) {
    return { valid: false, message: 'Invalid ECG meter number format' };
  }

  if (billType === 'water' && accountNumber.length < 6) {
    return { valid: false, message: 'Invalid Ghana Water account number format' };
  }

  // Simulate account lookup (in production would call provider API)
  const accountNames: { [key: string]: string } = {
    '12345678': 'John Agyeman',
    '87654321': 'Mary Osei',
    '11111111': 'Kwame Boateng',
    '22222222': 'Abena Mensah',
  };

  const accountName = accountNames[accountNumber] || `Account Holder (${accountNumber})`;

  return {
    valid: true,
    accountName,
    message: 'Account validated successfully',
  };
}

// Helper function to get Paystack bill payment endpoint
function getPaystackBillEndpoint(billType: string): string {
  const endpoints: { [key: string]: string } = {
    electricity: 'electricity',
    water: 'water',
    internet: 'internet',
    tv: 'tv',
  };

  return endpoints[billType] || 'bills';
}

// Helper function to get Paystack provider codes
function getPaystackProviderCode(provider: string): string {
  const providerCodes: { [key: string]: string } = {
    ecg: 'ECG',
    ghana_water: 'GWCL',
    surfline: 'SURFLINE',
    busy_internet: 'BUSY',
    dstv: 'DSTV',
  };

  return providerCodes[provider] || provider.toUpperCase();
}

export default router;