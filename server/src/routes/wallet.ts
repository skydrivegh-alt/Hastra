/**
 * Wallet Routes
 * 
 * API endpoints for wallet operations:
 * - GET /api/wallet/balance - Get wallet balance summary
 * - GET /api/wallet/transactions - Get wallet transaction history
 * - GET /api/wallet/payment-methods - Get user's payment methods
 * - POST /api/wallet/payment-methods - Add a new payment method (MoMo/Card)
 * - DELETE /api/wallet/payment-methods/:id - Remove a payment method
 * - PATCH /api/wallet/payment-methods/:id/primary - Set as primary payment method
 * 
 * All endpoints are protected and require authentication.
 * Only local users can access wallet endpoints.
 */

import express from 'express';
import { eq, and, desc } from 'drizzle-orm';
import { authenticateToken } from '../middleware/auth';
import { db } from '../db';
import { paymentMethods, users } from '../db/schema';
import * as walletService from '../services/wallet';

const router = express.Router();

// ============================================
// MIDDLEWARE: Require Local User Type
// ============================================

const requireLocalUser = (req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (req.user?.userType !== 'local') {
    return res.status(403).json({ 
      error: 'Access denied. Only local users can access wallet features.',
      code: 'INVALID_USER_TYPE'
    });
  }
  next();
};

// ============================================
// WALLET BALANCE
// ============================================

// GET /api/wallet/balance
router.get('/balance', authenticateToken, requireLocalUser, async (req, res) => {
  try {
    const userId = req.user!.id;
    
    // Get or create wallet for user
    const wallet = await walletService.getOrCreateLocalWalletForUser(userId);
    
    // Get balance summary
    const summary = await walletService.getWalletBalanceSummary(wallet.id);
    
    res.json({
      walletId: wallet.id,
      balance: summary.balanceGHS,
      balanceCents: summary.balanceCents,
      formattedBalance: summary.formattedBalance,
      currency: 'GHS',
      dailyLimit: summary.dailyLimitGHS,
      dailyLimitCents: summary.dailyLimitCents,
      dailyRemaining: walletService.convertFromCents(summary.dailyRemainingCents),
      status: summary.status,
      lastTransactionAt: summary.lastTransactionAt,
    });
    
  } catch (error: any) {
    console.error('Get wallet balance error:', error);
    
    if (error.code === 'WALLET_NOT_FOUND') {
      return res.status(404).json({ error: 'Wallet not found' });
    }
    
    res.status(500).json({ error: 'Failed to get wallet balance' });
  }
});

// ============================================
// WALLET TRANSACTIONS
// ============================================

// GET /api/wallet/transactions
router.get('/transactions', authenticateToken, requireLocalUser, async (req, res) => {
  try {
    const userId = req.user!.id;
    const { limit = 20, offset = 0, type, direction } = req.query;
    
    // Get user's wallet
    const wallet = await walletService.getWalletByUserId(userId);
    if (!wallet) {
      return res.status(404).json({ error: 'Wallet not found' });
    }
    
    // Get transactions
    const transactions = await walletService.getWalletTransactions(wallet.id, {
      limit: Math.min(parseInt(limit as string) || 20, 100),
      offset: parseInt(offset as string) || 0,
      type: type as walletService.WalletTransactionType | undefined,
      direction: direction as walletService.WalletDirection | undefined,
    });
    
    // Format response
    const formattedTransactions = transactions.map(tx => ({
      id: tx.id,
      type: tx.type,
      direction: tx.direction,
      amount: walletService.convertFromCents(tx.amountCents),
      amountCents: tx.amountCents,
      formattedAmount: walletService.formatGHS(tx.amountCents),
      balanceAfter: walletService.convertFromCents(tx.balanceAfterCents),
      channel: tx.channel,
      reference: tx.reference,
      externalRef: tx.externalRef,
      description: tx.description,
      metadata: tx.metadata,
      createdAt: tx.createdAt,
    }));
    
    res.json({
      walletId: wallet.id,
      transactions: formattedTransactions,
      pagination: {
        limit: parseInt(limit as string) || 20,
        offset: parseInt(offset as string) || 0,
        hasMore: transactions.length === (parseInt(limit as string) || 20),
      },
    });
    
  } catch (error) {
    console.error('Get wallet transactions error:', error);
    res.status(500).json({ error: 'Failed to get wallet transactions' });
  }
});

// GET /api/wallet/transactions/:id
router.get('/transactions/:id', authenticateToken, requireLocalUser, async (req, res) => {
  try {
    const userId = req.user!.id;
    const txId = parseInt(req.params.id);
    
    if (isNaN(txId)) {
      return res.status(400).json({ error: 'Invalid transaction ID' });
    }
    
    // Get user's wallet
    const wallet = await walletService.getWalletByUserId(userId);
    if (!wallet) {
      return res.status(404).json({ error: 'Wallet not found' });
    }
    
    // Get all transactions and find the specific one
    const transactions = await walletService.getWalletTransactions(wallet.id, { limit: 1000 });
    const tx = transactions.find(t => t.id === txId);
    
    if (!tx) {
      return res.status(404).json({ error: 'Transaction not found' });
    }
    
    res.json({
      id: tx.id,
      type: tx.type,
      direction: tx.direction,
      amount: walletService.convertFromCents(tx.amountCents),
      amountCents: tx.amountCents,
      formattedAmount: walletService.formatGHS(tx.amountCents),
      balanceAfter: walletService.convertFromCents(tx.balanceAfterCents),
      channel: tx.channel,
      reference: tx.reference,
      externalRef: tx.externalRef,
      description: tx.description,
      metadata: tx.metadata,
      createdAt: tx.createdAt,
      updatedAt: tx.updatedAt,
    });
    
  } catch (error) {
    console.error('Get wallet transaction error:', error);
    res.status(500).json({ error: 'Failed to get transaction details' });
  }
});

// ============================================
// PAYMENT METHODS
// ============================================

// GET /api/wallet/payment-methods
router.get('/payment-methods', authenticateToken, requireLocalUser, async (req, res) => {
  try {
    const userId = req.user!.id;
    
    const methods = await db
      .select()
      .from(paymentMethods)
      .where(eq(paymentMethods.userId, userId))
      .orderBy(desc(paymentMethods.isPrimary), desc(paymentMethods.createdAt));
    
    // Format response (hide sensitive details)
    const formattedMethods = methods.map(method => ({
      id: method.id,
      type: method.type,
      provider: method.provider,
      label: method.label,
      status: method.status,
      isPrimary: method.isPrimary,
      verifiedAt: method.verifiedAt,
      createdAt: method.createdAt,
      // Only include safe details
      details: method.type === 'MOMO' ? {
        network: method.details?.network,
        phoneNumber: method.details?.phoneNumber ? maskPhone(method.details.phoneNumber) : undefined,
      } : method.type === 'CARD' ? {
        last4: method.details?.last4,
        cardBrand: method.details?.cardBrand,
        expiryMonth: method.details?.expiryMonth,
        expiryYear: method.details?.expiryYear,
      } : undefined,
    }));
    
    res.json({
      paymentMethods: formattedMethods,
      hasMomo: methods.some(m => m.type === 'MOMO'),
      hasCard: methods.some(m => m.type === 'CARD'),
    });
    
  } catch (error) {
    console.error('Get payment methods error:', error);
    res.status(500).json({ error: 'Failed to get payment methods' });
  }
});

// POST /api/wallet/payment-methods
router.post('/payment-methods', authenticateToken, requireLocalUser, async (req, res) => {
  try {
    const userId = req.user!.id;
    const { type, provider, phoneNumber, network } = req.body;
    
    // Validate type
    if (!type || !['MOMO', 'CARD'].includes(type)) {
      return res.status(400).json({ error: 'Invalid payment method type. Must be MOMO or CARD.' });
    }
    
    // For now, only MOMO is supported
    if (type === 'CARD') {
      return res.status(400).json({ 
        error: 'Card payments are coming soon!',
        code: 'CARD_NOT_SUPPORTED'
      });
    }
    
    // Validate MoMo details
    if (type === 'MOMO') {
      if (!phoneNumber || !network) {
        return res.status(400).json({ error: 'Phone number and network are required for MoMo' });
      }
      
      const validNetworks = ['mtn', 'vodafone', 'airteltigo', 'telecel'];
      if (!validNetworks.includes(network.toLowerCase())) {
        return res.status(400).json({ error: 'Invalid network. Must be mtn, vodafone, airteltigo, or telecel' });
      }
      
      // Format phone number
      let formattedPhone = phoneNumber;
      if (phoneNumber.startsWith('0') && phoneNumber.length === 10) {
        formattedPhone = '+233' + phoneNumber.substring(1);
      } else if (!phoneNumber.startsWith('+233')) {
        return res.status(400).json({ error: 'Invalid phone format. Use 0244123456 or +233244123456' });
      }
      
      const phoneRegex = /^\+233\d{9}$/;
      if (!phoneRegex.test(formattedPhone)) {
        return res.status(400).json({ error: 'Invalid phone format' });
      }
      
      // Check for duplicate
      const [existing] = await db
        .select()
        .from(paymentMethods)
        .where(and(
          eq(paymentMethods.userId, userId),
          eq(paymentMethods.type, 'MOMO')
        ));
      
      // Get user's name for account name
      const [user] = await db.select().from(users).where(eq(users.id, userId));
      
      // Create label (e.g., "MTN ****1234")
      const last4 = formattedPhone.slice(-4);
      const label = `${network.toUpperCase()} ****${last4}`;
      
      // Check if this is the first payment method (make it primary)
      const existingMethods = await db.select().from(paymentMethods).where(eq(paymentMethods.userId, userId));
      const isPrimary = existingMethods.length === 0;
      
      // Insert new payment method
      const [newMethod] = await db.insert(paymentMethods).values({
        userId,
        type: 'MOMO',
        provider: network.toLowerCase(),
        label,
        status: 'pending_verification', // Would need OTP verification in production
        isPrimary,
        details: {
          phoneNumber: formattedPhone,
          network: network.toLowerCase(),
          accountName: user?.name || 'Unknown',
        },
      }).returning();
      
      res.status(201).json({
        message: 'MoMo number added successfully',
        paymentMethod: {
          id: newMethod.id,
          type: newMethod.type,
          provider: newMethod.provider,
          label: newMethod.label,
          status: newMethod.status,
          isPrimary: newMethod.isPrimary,
          createdAt: newMethod.createdAt,
        },
        // Note: In production, would trigger OTP verification
        verificationRequired: true,
      });
    }
    
  } catch (error) {
    console.error('Add payment method error:', error);
    res.status(500).json({ error: 'Failed to add payment method' });
  }
});

// DELETE /api/wallet/payment-methods/:id
router.delete('/payment-methods/:id', authenticateToken, requireLocalUser, async (req, res) => {
  try {
    const userId = req.user!.id;
    const methodId = parseInt(req.params.id);
    
    if (isNaN(methodId)) {
      return res.status(400).json({ error: 'Invalid payment method ID' });
    }
    
    // Verify ownership
    const [method] = await db
      .select()
      .from(paymentMethods)
      .where(and(
        eq(paymentMethods.id, methodId),
        eq(paymentMethods.userId, userId)
      ));
    
    if (!method) {
      return res.status(404).json({ error: 'Payment method not found' });
    }
    
    // Delete the method
    await db.delete(paymentMethods).where(eq(paymentMethods.id, methodId));
    
    // If it was primary, set another one as primary
    if (method.isPrimary) {
      const [nextMethod] = await db
        .select()
        .from(paymentMethods)
        .where(eq(paymentMethods.userId, userId))
        .limit(1);
      
      if (nextMethod) {
        await db
          .update(paymentMethods)
          .set({ isPrimary: true, updatedAt: new Date() })
          .where(eq(paymentMethods.id, nextMethod.id));
      }
    }
    
    res.json({ 
      message: 'Payment method removed successfully',
      deleted: true
    });
    
  } catch (error) {
    console.error('Delete payment method error:', error);
    res.status(500).json({ error: 'Failed to remove payment method' });
  }
});

// PATCH /api/wallet/payment-methods/:id/primary
router.patch('/payment-methods/:id/primary', authenticateToken, requireLocalUser, async (req, res) => {
  try {
    const userId = req.user!.id;
    const methodId = parseInt(req.params.id);
    
    if (isNaN(methodId)) {
      return res.status(400).json({ error: 'Invalid payment method ID' });
    }
    
    // Verify ownership
    const [method] = await db
      .select()
      .from(paymentMethods)
      .where(and(
        eq(paymentMethods.id, methodId),
        eq(paymentMethods.userId, userId)
      ));
    
    if (!method) {
      return res.status(404).json({ error: 'Payment method not found' });
    }
    
    // Unset all other methods as primary
    await db
      .update(paymentMethods)
      .set({ isPrimary: false, updatedAt: new Date() })
      .where(eq(paymentMethods.userId, userId));
    
    // Set this method as primary
    await db
      .update(paymentMethods)
      .set({ isPrimary: true, updatedAt: new Date() })
      .where(eq(paymentMethods.id, methodId));
    
    res.json({ 
      message: 'Primary payment method updated',
      paymentMethodId: methodId
    });
    
  } catch (error) {
    console.error('Set primary payment method error:', error);
    res.status(500).json({ error: 'Failed to update primary payment method' });
  }
});

// ============================================
// HELPER FUNCTIONS
// ============================================

function maskPhone(phone: string): string {
  if (phone.length < 8) return phone;
  return phone.slice(0, 4) + '****' + phone.slice(-4);
}

export default router;
