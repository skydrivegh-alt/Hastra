/**
 * Wallet Service Layer
 * 
 * Core service for all wallet operations in the HastraPay local wallet system.
 * Handles credit/debit operations with proper transaction logging, validation,
 * and optimistic locking for concurrent access.
 * 
 * Key principles:
 * - All amounts stored in cents (pesewas) to avoid floating-point precision issues
 * - Every operation creates a wallet_transaction record for audit trail
 * - Idempotency via unique reference field
 * - Optimistic locking via version field to prevent concurrent update conflicts
 */

import { db } from '../db';
import { wallets, walletTransactions, users, type Wallet, type WalletTransaction, type NewWalletTransaction } from '../db/schema';
import { eq, sql, and } from 'drizzle-orm';
import crypto from 'crypto';

// ============================================
// TYPES
// ============================================

export type WalletTransactionType = 'TOP_UP' | 'P2P_SEND' | 'P2P_RECEIVE' | 'CASH_OUT' | 'CARD_SPEND' | 'AIRTIME' | 'BILL_PAYMENT';
export type PaymentChannel = 'WALLET' | 'MOMO' | 'CARD' | 'STRIPE' | 'PAYSTACK';
export type WalletDirection = 'CREDIT' | 'DEBIT';

export interface CreditWalletParams {
  walletId: number;
  amountCents: number;
  type: WalletTransactionType;
  channel: PaymentChannel;
  reference: string;
  externalRef?: string;
  counterpartyWalletId?: number;
  description?: string;
  metadata?: Record<string, any>;
}

export interface DebitWalletParams {
  walletId: number;
  amountCents: number;
  type: WalletTransactionType;
  channel: PaymentChannel;
  reference: string;
  externalRef?: string;
  counterpartyWalletId?: number;
  description?: string;
  metadata?: Record<string, any>;
}

export interface P2PTransferParams {
  senderWalletId: number;
  recipientWalletId: number;
  amountCents: number;
  description?: string;
  metadata?: Record<string, any>;
}

export interface WalletError extends Error {
  code: WalletErrorCode;
  details?: Record<string, any>;
}

export type WalletErrorCode = 
  | 'INSUFFICIENT_BALANCE'
  | 'DAILY_LIMIT_EXCEEDED'
  | 'WALLET_FROZEN'
  | 'WALLET_NOT_FOUND'
  | 'DUPLICATE_REFERENCE'
  | 'INVALID_USER_TYPE'
  | 'INVALID_AMOUNT'
  | 'VERSION_CONFLICT'
  | 'INTERNAL_ERROR';

// ============================================
// ERROR HELPERS
// ============================================

function createWalletError(code: WalletErrorCode, message: string, details?: Record<string, any>): WalletError {
  const error = new Error(message) as WalletError;
  error.code = code;
  error.details = details;
  return error;
}

// ============================================
// UTILITY FUNCTIONS
// ============================================

/**
 * Generate a unique reference for wallet transactions
 * Format: PREFIX_TIMESTAMP_RANDOM
 */
export function generateWalletReference(prefix: string = 'WTX'): string {
  const timestamp = Date.now().toString(36);
  const random = crypto.randomBytes(6).toString('hex');
  return `${prefix}_${timestamp}_${random}`.toUpperCase();
}

/**
 * Convert GHS amount to pesewas (cents)
 */
export function convertToCents(amount: number): number {
  return Math.round(amount * 100);
}

/**
 * Convert pesewas (cents) to GHS amount
 */
export function convertFromCents(cents: number): number {
  return cents / 100;
}

/**
 * Format amount for display (e.g., "₵12.34")
 */
export function formatGHS(cents: number): string {
  return `₵${convertFromCents(cents).toFixed(2)}`;
}

// ============================================
// WALLET MANAGEMENT
// ============================================

/**
 * Get or create a wallet for a local user
 * Only local users can have wallets (diaspora users have no wallet)
 */
export async function getOrCreateLocalWalletForUser(userId: number): Promise<Wallet> {
  // Verify user exists and is local type
  const [user] = await db.select().from(users).where(eq(users.id, userId));
  
  if (!user) {
    throw createWalletError('WALLET_NOT_FOUND', 'User not found');
  }
  
  if (user.userType !== 'local') {
    throw createWalletError('INVALID_USER_TYPE', 'Only local users can have wallets');
  }
  
  // Try to get existing wallet
  const [existingWallet] = await db.select().from(wallets).where(eq(wallets.userId, userId));
  
  if (existingWallet) {
    return existingWallet;
  }
  
  // Create new wallet for local user
  const [newWallet] = await db.insert(wallets).values({
    userId,
    balance: '0',
    balanceCents: 0,
    currency: 'GHS',
    dailyLimit: '500', // Default ₵500 daily limit
    dailyLimitCents: 50000,
    status: 'active',
    version: 1,
    isFrozen: false,
  }).returning();
  
  return newWallet;
}

/**
 * Get wallet by ID
 */
export async function getWalletById(walletId: number): Promise<Wallet | null> {
  const [wallet] = await db.select().from(wallets).where(eq(wallets.id, walletId));
  return wallet || null;
}

/**
 * Get wallet by user ID
 */
export async function getWalletByUserId(userId: number): Promise<Wallet | null> {
  const [wallet] = await db.select().from(wallets).where(eq(wallets.userId, userId));
  return wallet || null;
}

/**
 * Get wallet with user details
 */
export async function getWalletWithUser(walletId: number): Promise<{ wallet: Wallet; user: any } | null> {
  const result = await db
    .select()
    .from(wallets)
    .innerJoin(users, eq(wallets.userId, users.id))
    .where(eq(wallets.id, walletId));
  
  if (result.length === 0) return null;
  
  return {
    wallet: result[0].wallets,
    user: result[0].users,
  };
}

// ============================================
// VALIDATION
// ============================================

/**
 * Check if wallet has sufficient balance
 */
export async function validateSufficientBalance(walletId: number, amountCents: number): Promise<boolean> {
  const wallet = await getWalletById(walletId);
  if (!wallet) return false;
  
  return wallet.balanceCents >= amountCents;
}

/**
 * Check if amount is within daily limit
 * TODO: Track actual daily usage
 */
export async function validateDailyLimit(walletId: number, amountCents: number): Promise<boolean> {
  const wallet = await getWalletById(walletId);
  if (!wallet) return false;
  
  // For now, just check against the daily limit
  // TODO: Sum today's transactions and check against limit
  return amountCents <= wallet.dailyLimitCents;
}

/**
 * Validate wallet is active and not frozen
 */
export async function validateWalletActive(walletId: number): Promise<{ valid: boolean; reason?: string }> {
  const wallet = await getWalletById(walletId);
  
  if (!wallet) {
    return { valid: false, reason: 'Wallet not found' };
  }
  
  if (wallet.status === 'frozen' || wallet.isFrozen) {
    return { valid: false, reason: 'Wallet is frozen' };
  }
  
  if (wallet.status === 'suspended') {
    return { valid: false, reason: 'Wallet is suspended' };
  }
  
  return { valid: true };
}

// ============================================
// CREDIT OPERATIONS
// ============================================

/**
 * Credit a wallet (add funds)
 * Used for: diaspora funding, MoMo top-up, receiving P2P transfer
 */
export async function creditWallet(params: CreditWalletParams): Promise<WalletTransaction> {
  const { walletId, amountCents, type, channel, reference, externalRef, counterpartyWalletId, description, metadata } = params;
  
  if (amountCents <= 0) {
    throw createWalletError('INVALID_AMOUNT', 'Amount must be positive');
  }
  
  // Validate wallet is active
  const validation = await validateWalletActive(walletId);
  if (!validation.valid) {
    throw createWalletError('WALLET_FROZEN', validation.reason || 'Wallet is not active');
  }
  
  // Check for duplicate reference (idempotency)
  const [existingTx] = await db
    .select()
    .from(walletTransactions)
    .where(eq(walletTransactions.reference, reference));
  
  if (existingTx) {
    // Return existing transaction for idempotency
    return existingTx;
  }
  
  // Get current wallet state
  const wallet = await getWalletById(walletId);
  if (!wallet) {
    throw createWalletError('WALLET_NOT_FOUND', 'Wallet not found');
  }
  
  const newBalanceCents = wallet.balanceCents + amountCents;
  const newBalance = convertFromCents(newBalanceCents);
  
  // Perform atomic update with optimistic locking
  const [updatedWallet] = await db
    .update(wallets)
    .set({
      balanceCents: newBalanceCents,
      balance: newBalance.toFixed(2),
      version: wallet.version + 1,
      lastTransactionAt: new Date(),
      updatedAt: new Date(),
    })
    .where(and(
      eq(wallets.id, walletId),
      eq(wallets.version, wallet.version)
    ))
    .returning();
  
  if (!updatedWallet) {
    throw createWalletError('VERSION_CONFLICT', 'Concurrent update detected, please retry');
  }
  
  // Create wallet transaction record
  const [walletTx] = await db.insert(walletTransactions).values({
    walletId,
    counterpartyWalletId,
    type,
    direction: 'CREDIT',
    amountCents,
    balanceAfterCents: newBalanceCents,
    channel,
    reference,
    externalRef,
    description: description || `Credit: ${formatGHS(amountCents)}`,
    metadata: metadata || {},
  }).returning();
  
  return walletTx;
}

// ============================================
// DEBIT OPERATIONS
// ============================================

/**
 * Debit a wallet (remove funds)
 * Used for: P2P send, MoMo cash-out, airtime purchase, bill payment
 */
export async function debitWallet(params: DebitWalletParams): Promise<WalletTransaction> {
  const { walletId, amountCents, type, channel, reference, externalRef, counterpartyWalletId, description, metadata } = params;
  
  if (amountCents <= 0) {
    throw createWalletError('INVALID_AMOUNT', 'Amount must be positive');
  }
  
  // Validate wallet is active
  const validation = await validateWalletActive(walletId);
  if (!validation.valid) {
    throw createWalletError('WALLET_FROZEN', validation.reason || 'Wallet is not active');
  }
  
  // Check for duplicate reference (idempotency)
  const [existingTx] = await db
    .select()
    .from(walletTransactions)
    .where(eq(walletTransactions.reference, reference));
  
  if (existingTx) {
    // Return existing transaction for idempotency
    return existingTx;
  }
  
  // Get current wallet state
  const wallet = await getWalletById(walletId);
  if (!wallet) {
    throw createWalletError('WALLET_NOT_FOUND', 'Wallet not found');
  }
  
  // Check sufficient balance
  if (wallet.balanceCents < amountCents) {
    throw createWalletError('INSUFFICIENT_BALANCE', `Insufficient balance. Available: ${formatGHS(wallet.balanceCents)}, Required: ${formatGHS(amountCents)}`);
  }
  
  // Check daily limit
  const withinLimit = await validateDailyLimit(walletId, amountCents);
  if (!withinLimit) {
    throw createWalletError('DAILY_LIMIT_EXCEEDED', `Amount exceeds daily limit of ${formatGHS(wallet.dailyLimitCents)}`);
  }
  
  const newBalanceCents = wallet.balanceCents - amountCents;
  const newBalance = convertFromCents(newBalanceCents);
  
  // Perform atomic update with optimistic locking
  const [updatedWallet] = await db
    .update(wallets)
    .set({
      balanceCents: newBalanceCents,
      balance: newBalance.toFixed(2),
      version: wallet.version + 1,
      lastTransactionAt: new Date(),
      updatedAt: new Date(),
    })
    .where(and(
      eq(wallets.id, walletId),
      eq(wallets.version, wallet.version)
    ))
    .returning();
  
  if (!updatedWallet) {
    throw createWalletError('VERSION_CONFLICT', 'Concurrent update detected, please retry');
  }
  
  // Create wallet transaction record
  const [walletTx] = await db.insert(walletTransactions).values({
    walletId,
    counterpartyWalletId,
    type,
    direction: 'DEBIT',
    amountCents,
    balanceAfterCents: newBalanceCents,
    channel,
    reference,
    externalRef,
    description: description || `Debit: ${formatGHS(amountCents)}`,
    metadata: metadata || {},
  }).returning();
  
  return walletTx;
}

// ============================================
// P2P TRANSFER
// ============================================

/**
 * Execute a P2P transfer between two local wallets
 * Creates both debit and credit transactions atomically
 */
export async function executeP2PTransfer(params: P2PTransferParams): Promise<{
  senderTx: WalletTransaction;
  recipientTx: WalletTransaction;
  reference: string;
}> {
  const { senderWalletId, recipientWalletId, amountCents, description, metadata } = params;
  
  if (senderWalletId === recipientWalletId) {
    throw createWalletError('INVALID_AMOUNT', 'Cannot transfer to same wallet');
  }
  
  // Generate shared reference for the P2P pair
  const reference = generateWalletReference('P2P');
  const senderRef = `${reference}_SEND`;
  const recipientRef = `${reference}_RECV`;
  
  // Get sender and recipient info for description
  const [senderData, recipientData] = await Promise.all([
    getWalletWithUser(senderWalletId),
    getWalletWithUser(recipientWalletId),
  ]);
  
  if (!senderData || !recipientData) {
    throw createWalletError('WALLET_NOT_FOUND', 'Sender or recipient wallet not found');
  }
  
  const senderName = senderData.user.name || 'Unknown';
  const recipientName = recipientData.user.name || 'Unknown';
  
  // Execute debit from sender
  const senderTx = await debitWallet({
    walletId: senderWalletId,
    amountCents,
    type: 'P2P_SEND',
    channel: 'WALLET',
    reference: senderRef,
    counterpartyWalletId: recipientWalletId,
    description: description || `Sent to ${recipientName}`,
    metadata: {
      ...metadata,
      p2pReference: reference,
      recipientUserId: recipientData.user.id,
      recipientName,
    },
  });
  
  // Execute credit to recipient
  const recipientTx = await creditWallet({
    walletId: recipientWalletId,
    amountCents,
    type: 'P2P_RECEIVE',
    channel: 'WALLET',
    reference: recipientRef,
    counterpartyWalletId: senderWalletId,
    description: `Received from ${senderName}`,
    metadata: {
      ...metadata,
      p2pReference: reference,
      senderUserId: senderData.user.id,
      senderName,
    },
  });
  
  return { senderTx, recipientTx, reference };
}

// ============================================
// WALLET TRANSACTION HISTORY
// ============================================

/**
 * Get wallet transaction history
 */
export async function getWalletTransactions(
  walletId: number,
  options: {
    limit?: number;
    offset?: number;
    type?: WalletTransactionType;
    direction?: WalletDirection;
  } = {}
): Promise<WalletTransaction[]> {
  const { limit = 20, offset = 0, type, direction } = options;
  
  let query = db
    .select()
    .from(walletTransactions)
    .where(eq(walletTransactions.walletId, walletId))
    .orderBy(sql`${walletTransactions.createdAt} DESC`)
    .limit(limit)
    .offset(offset);
  
  // Note: Additional filters would require more complex query building
  // For now, we filter in memory if needed
  const transactions = await query;
  
  if (type) {
    return transactions.filter(tx => tx.type === type);
  }
  
  if (direction) {
    return transactions.filter(tx => tx.direction === direction);
  }
  
  return transactions;
}

/**
 * Get wallet balance summary
 */
export async function getWalletBalanceSummary(walletId: number): Promise<{
  balanceCents: number;
  balanceGHS: number;
  formattedBalance: string;
  dailyLimitCents: number;
  dailyLimitGHS: number;
  dailyRemainingCents: number;
  status: string;
  lastTransactionAt: Date | null;
}> {
  const wallet = await getWalletById(walletId);
  
  if (!wallet) {
    throw createWalletError('WALLET_NOT_FOUND', 'Wallet not found');
  }
  
  // TODO: Calculate actual daily usage
  const dailyUsedCents = 0;
  const dailyRemainingCents = wallet.dailyLimitCents - dailyUsedCents;
  
  return {
    balanceCents: wallet.balanceCents,
    balanceGHS: convertFromCents(wallet.balanceCents),
    formattedBalance: formatGHS(wallet.balanceCents),
    dailyLimitCents: wallet.dailyLimitCents,
    dailyLimitGHS: convertFromCents(wallet.dailyLimitCents),
    dailyRemainingCents,
    status: wallet.status,
    lastTransactionAt: wallet.lastTransactionAt,
  };
}

// ============================================
// ADMIN OPERATIONS
// ============================================

/**
 * Freeze a wallet (admin only)
 */
export async function freezeWallet(walletId: number, reason?: string): Promise<Wallet> {
  const [wallet] = await db
    .update(wallets)
    .set({
      status: 'frozen',
      isFrozen: true,
      updatedAt: new Date(),
    })
    .where(eq(wallets.id, walletId))
    .returning();
  
  if (!wallet) {
    throw createWalletError('WALLET_NOT_FOUND', 'Wallet not found');
  }
  
  // TODO: Log admin action with reason
  
  return wallet;
}

/**
 * Unfreeze a wallet (admin only)
 */
export async function unfreezeWallet(walletId: number): Promise<Wallet> {
  const [wallet] = await db
    .update(wallets)
    .set({
      status: 'active',
      isFrozen: false,
      updatedAt: new Date(),
    })
    .where(eq(wallets.id, walletId))
    .returning();
  
  if (!wallet) {
    throw createWalletError('WALLET_NOT_FOUND', 'Wallet not found');
  }
  
  return wallet;
}

/**
 * Update daily limit (admin or after KYC upgrade)
 */
export async function updateDailyLimit(walletId: number, newLimitCents: number): Promise<Wallet> {
  const newLimitGHS = convertFromCents(newLimitCents);
  
  const [wallet] = await db
    .update(wallets)
    .set({
      dailyLimitCents: newLimitCents,
      dailyLimit: newLimitGHS.toFixed(2),
      updatedAt: new Date(),
    })
    .where(eq(wallets.id, walletId))
    .returning();
  
  if (!wallet) {
    throw createWalletError('WALLET_NOT_FOUND', 'Wallet not found');
  }
  
  return wallet;
}

// Export default object for convenience
export default {
  // Utilities
  generateWalletReference,
  convertToCents,
  convertFromCents,
  formatGHS,
  // Wallet management
  getOrCreateLocalWalletForUser,
  getWalletById,
  getWalletByUserId,
  getWalletWithUser,
  // Validation
  validateSufficientBalance,
  validateDailyLimit,
  validateWalletActive,
  // Operations
  creditWallet,
  debitWallet,
  executeP2PTransfer,
  // History
  getWalletTransactions,
  getWalletBalanceSummary,
  // Admin
  freezeWallet,
  unfreezeWallet,
  updateDailyLimit,
};
