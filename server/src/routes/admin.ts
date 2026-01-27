import express from 'express';
import { eq, desc, sql } from 'drizzle-orm';
import { db } from '../db';
import { users, transactions, pendingTransfers, kycDocuments } from '../db/schema';
import { authenticateToken } from '../middleware/auth';
import { isAdmin } from '../middleware/isAdmin';
import * as notificationService from '../services/notifications';

const router = express.Router();

// All routes require auth + admin
router.use(authenticateToken, isAdmin);

// GET /api/admin/stats
router.get('/stats', async (_req, res) => {
  try {
    const [userCounts] = await db.select({
      total: sql<number>`COUNT(*)`,
      diaspora: sql<number>`COUNT(*) FILTER (WHERE ${users.userType} = 'diaspora')`,
      local: sql<number>`COUNT(*) FILTER (WHERE ${users.userType} = 'local')`,
    }).from(users);

    const [txCounts] = await db.select({
      total: sql<number>`COUNT(*)`,
      volumeGhs: sql<number>`COALESCE(SUM(CASE WHEN ${transactions.currency} = 'GHS' THEN ${transactions.amount}::numeric ELSE 0 END),0)`,
      volumeUsd: sql<number>`COALESCE(SUM(CASE WHEN ${transactions.currency} = 'USD' THEN ${transactions.amount}::numeric ELSE 0 END),0)`,
    }).from(transactions);

    const [pendingTransfersCount] = await db.select({
      count: sql<number>`COUNT(*)`,
    }).from(pendingTransfers).where(eq(pendingTransfers.status, 'pending'));

    const [pendingKycCount] = await db.select({
      count: sql<number>`COUNT(*)`,
    }).from(kycDocuments).where(eq(kycDocuments.status, 'pending'));

    res.json({
      users: {
        total: Number(userCounts?.total || 0),
        diaspora: Number(userCounts?.diaspora || 0),
        local: Number(userCounts?.local || 0),
      },
      transactions: {
        total: Number(txCounts?.total || 0),
        volume: {
          ghs: Number(txCounts?.volumeGhs || 0),
          usd: Number(txCounts?.volumeUsd || 0),
        },
      },
      pendingTransfers: Number(pendingTransfersCount?.count || 0),
      pendingKyc: Number(pendingKycCount?.count || 0),
    });
  } catch (error) {
    console.error('Admin stats error:', error);
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

// GET /api/admin/recent-transactions
router.get('/recent-transactions', async (_req, res) => {
  try {
    const list = await db.select({
      id: transactions.id,
      type: transactions.type,
      amount: transactions.amount,
      currency: transactions.currency,
      status: transactions.status,
      createdAt: transactions.createdAt,
      senderId: transactions.senderId,
      recipientId: transactions.recipientId,
      recipientPhone: transactions.recipientPhone,
    })
      .from(transactions)
      .orderBy(desc(transactions.createdAt))
      .limit(50);

    res.json({ transactions: list });
  } catch (error) {
    console.error('Admin recent transactions error:', error);
    res.status(500).json({ error: 'Failed to fetch transactions' });
  }
});

// GET /api/admin/pending-kyc
router.get('/pending-kyc', async (_req, res) => {
  try {
    const pending = await db.select({
      id: kycDocuments.id,
      userId: kycDocuments.userId,
      documentType: kycDocuments.documentType,
      documentNumber: kycDocuments.documentNumber,
      documentImageUrl: kycDocuments.documentImageUrl,
      selfieImageUrl: kycDocuments.selfieImageUrl,
      status: kycDocuments.status,
      createdAt: kycDocuments.createdAt,
      userName: users.name,
      userEmail: users.email,
      userPhone: users.phone,
      userType: users.userType,
    })
      .from(kycDocuments)
      .where(eq(kycDocuments.status, 'pending'))
      .leftJoin(users, eq(users.id, kycDocuments.userId))
      .orderBy(desc(kycDocuments.createdAt));

    res.json({ pending });
  } catch (error) {
    console.error('Admin pending kyc error:', error);
    res.status(500).json({ error: 'Failed to fetch pending KYC' });
  }
});

// POST /api/admin/approve-kyc/:userId
router.post('/approve-kyc/:userId', async (req, res) => {
  try {
    const userId = parseInt(req.params.userId, 10);
    if (isNaN(userId)) return res.status(400).json({ error: 'Invalid userId' });

    const [kyc] = await db.select().from(kycDocuments).where(eq(kycDocuments.userId, userId));
    if (!kyc) return res.status(404).json({ error: 'KYC document not found' });

    await db.update(kycDocuments)
      .set({
        status: 'approved',
        reviewedAt: new Date(),
        reviewedBy: req.user!.id,
        updatedAt: new Date(),
      })
      .where(eq(kycDocuments.userId, userId));

    await db.update(users)
      .set({ kycStatus: 'verified', updatedAt: new Date() })
      .where(eq(users.id, userId));

    await notificationService.createNotification({
      userId,
      type: 'kyc_approved',
      title: 'KYC Approved ✅',
      message: 'Your account has been verified. Daily limit increased to ₵10,000.',
      actionUrl: '/local/dashboard',
      metadata: { newDailyLimit: 10000 },
      sendSMS: true,
      sendEmail: true,
    });

    res.json({ success: true });
  } catch (error) {
    console.error('Approve KYC error:', error);
    res.status(500).json({ error: 'Failed to approve KYC' });
  }
});

// POST /api/admin/reject-kyc/:userId
router.post('/reject-kyc/:userId', async (req, res) => {
  try {
    const userId = parseInt(req.params.userId, 10);
    const { reason } = req.body;
    if (isNaN(userId)) return res.status(400).json({ error: 'Invalid userId' });
    if (!reason) return res.status(400).json({ error: 'Reason is required' });

    const [kyc] = await db.select().from(kycDocuments).where(eq(kycDocuments.userId, userId));
    if (!kyc) return res.status(404).json({ error: 'KYC document not found' });

    await db.update(kycDocuments)
      .set({
        status: 'rejected',
        adminNotes: reason,
        reviewedAt: new Date(),
        reviewedBy: req.user!.id,
        updatedAt: new Date(),
      })
      .where(eq(kycDocuments.userId, userId));

    await db.update(users)
      .set({ kycStatus: 'none', updatedAt: new Date() })
      .where(eq(users.id, userId));

    res.json({ success: true });
  } catch (error) {
    console.error('Reject KYC error:', error);
    res.status(500).json({ error: 'Failed to reject KYC' });
  }
});

export default router;
