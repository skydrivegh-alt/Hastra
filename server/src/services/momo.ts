/**
 * Mobile Money (MoMo) Service
 * 
 * Service layer for MoMo operations via ExpressPay Ghana.
 * This provides a future-ready design for:
 * - Top-up: Load wallet from MoMo
 * - Cash-out: Withdraw wallet to MoMo
 * 
 * CURRENT STATUS: Design only - no live integration
 * ExpressPay will be integrated in Phase 2
 * 
 * ExpressPay API Reference: https://expresspaygh.com/docs
 */

import crypto from 'crypto';
import * as walletService from './wallet';
import { db } from '../db';
import { paymentMethods, users } from '../db/schema';
import { eq, and } from 'drizzle-orm';

// ============================================
// TYPES
// ============================================

export type MomoNetwork = 'mtn' | 'vodafone' | 'airteltigo' | 'telecel';

export interface MomoTopUpParams {
  userId: number;
  phoneNumber: string;
  network: MomoNetwork;
  amountCents: number;
  paymentMethodId?: number;
}

export interface MomoCashOutParams {
  userId: number;
  phoneNumber: string;
  network: MomoNetwork;
  amountCents: number;
  paymentMethodId?: number;
}

export interface MomoTransactionResult {
  success: boolean;
  transactionId: string;
  reference: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  message: string;
  providerRef?: string;
  fee?: number;
}

export interface ExpressPayConfig {
  merchantId: string;
  apiKey: string;
  environment: 'sandbox' | 'production';
}

// ============================================
// CONFIGURATION
// ============================================

const EXPRESS_PAY_CONFIG: ExpressPayConfig = {
  merchantId: process.env.EXPRESSPAY_MERCHANT_ID || '',
  apiKey: process.env.EXPRESSPAY_API_KEY || '',
  environment: (process.env.EXPRESSPAY_ENVIRONMENT || 'sandbox') as 'sandbox' | 'production',
};

const EXPRESS_PAY_URLS = {
  sandbox: 'https://sandbox.expresspaygh.com/api',
  production: 'https://expresspaygh.com/api',
};

// Fee structure for MoMo operations
const MOMO_FEES = {
  topUp: {
    percentage: 0, // No fee for top-up
    fixed: 0,
  },
  cashOut: {
    percentage: 1.5, // 1.5% fee
    fixed: 100, // ₵1 minimum fee (in pesewas)
    cap: 2000, // ₵20 maximum fee (in pesewas)
  },
};

// Network codes for ExpressPay
const NETWORK_CODES: Record<MomoNetwork, string> = {
  mtn: 'MTN',
  vodafone: 'VOD',
  airteltigo: 'ATL',
  telecel: 'TGO', // Telecel Ghana
};

// ============================================
// UTILITY FUNCTIONS
// ============================================

/**
 * Calculate cash-out fee in pesewas
 */
export function calculateCashOutFee(amountCents: number): number {
  const percentageFee = Math.round(amountCents * (MOMO_FEES.cashOut.percentage / 100));
  const fee = Math.max(percentageFee, MOMO_FEES.cashOut.fixed);
  return Math.min(fee, MOMO_FEES.cashOut.cap);
}

/**
 * Generate ExpressPay reference
 */
export function generateMomoReference(prefix: string = 'MOMO'): string {
  const timestamp = Date.now().toString(36);
  const random = crypto.randomBytes(4).toString('hex');
  return `${prefix}_${timestamp}_${random}`.toUpperCase();
}

/**
 * Validate phone number for MoMo
 */
export function validateMomoPhone(phone: string, network: MomoNetwork): { valid: boolean; error?: string } {
  // Format phone to +233XXXXXXXXX
  let formatted = phone;
  if (phone.startsWith('0') && phone.length === 10) {
    formatted = '+233' + phone.substring(1);
  }
  
  if (!/^\+233\d{9}$/.test(formatted)) {
    return { valid: false, error: 'Invalid phone format. Use 0244123456 or +233244123456' };
  }
  
  // Validate network prefix
  const prefixMap: Record<MomoNetwork, string[]> = {
    mtn: ['24', '25', '53', '54', '55', '59'],
    vodafone: ['20', '50'],
    airteltigo: ['26', '27', '56', '57'],
    telecel: ['28'],
  };
  
  const phonePrefix = formatted.substring(4, 6);
  if (!prefixMap[network]?.includes(phonePrefix)) {
    return { 
      valid: false, 
      error: `Phone number prefix ${phonePrefix} does not match ${network.toUpperCase()} network` 
    };
  }
  
  return { valid: true };
}

// ============================================
// TOP-UP OPERATIONS (MoMo → Wallet)
// ============================================

/**
 * Initiate MoMo top-up request
 * 
 * Flow:
 * 1. Validate phone number and network
 * 2. Create pending transaction with ExpressPay
 * 3. User receives STK push to approve
 * 4. Webhook confirms payment
 * 5. Credit user wallet
 * 
 * @stub This is a design stub - not connected to ExpressPay
 */
export async function initiateMomoTopUp(params: MomoTopUpParams): Promise<MomoTransactionResult> {
  const { userId, phoneNumber, network, amountCents, paymentMethodId } = params;
  
  // Validate phone number
  const phoneValidation = validateMomoPhone(phoneNumber, network);
  if (!phoneValidation.valid) {
    return {
      success: false,
      transactionId: '',
      reference: '',
      status: 'failed',
      message: phoneValidation.error || 'Invalid phone number',
    };
  }
  
  // Validate minimum amount (₵1 = 100 pesewas)
  if (amountCents < 100) {
    return {
      success: false,
      transactionId: '',
      reference: '',
      status: 'failed',
      message: 'Minimum top-up amount is ₵1',
    };
  }
  
  // Generate reference
  const reference = generateMomoReference('TOPUP');
  
  // Get user details
  const [user] = await db.select().from(users).where(eq(users.id, userId));
  if (!user) {
    return {
      success: false,
      transactionId: '',
      reference: '',
      status: 'failed',
      message: 'User not found',
    };
  }
  
  // === STUB: ExpressPay Integration ===
  // In production, this would:
  // 1. Call ExpressPay API to create payment request
  // 2. ExpressPay sends STK push to user's phone
  // 3. User enters PIN to approve
  // 4. ExpressPay sends webhook on completion
  // 5. We credit user's wallet
  
  console.log(`[MOMO STUB] Top-up initiated:`, {
    userId,
    phoneNumber,
    network,
    amountCents,
    reference,
    environment: EXPRESS_PAY_CONFIG.environment,
  });
  
  // Simulate successful initiation
  return {
    success: true,
    transactionId: `STUB_${Date.now()}`,
    reference,
    status: 'pending',
    message: 'Top-up request initiated. Please approve the payment on your phone.',
    providerRef: `EP_${reference}`,
    fee: 0,
  };
}

/**
 * Process MoMo top-up webhook callback
 * Called by ExpressPay when payment is confirmed
 * 
 * @stub This is a design stub
 */
export async function processMomoTopUpWebhook(payload: {
  reference: string;
  status: 'success' | 'failed' | 'cancelled';
  providerRef: string;
  amountCents: number;
  userId: number;
}): Promise<boolean> {
  const { reference, status, providerRef, amountCents, userId } = payload;
  
  if (status !== 'success') {
    console.log(`[MOMO STUB] Top-up failed/cancelled: ${reference}`);
    return false;
  }
  
  // Get user's wallet
  const wallet = await walletService.getWalletByUserId(userId);
  if (!wallet) {
    console.error(`[MOMO STUB] Wallet not found for user ${userId}`);
    return false;
  }
  
  // Credit wallet using wallet service
  try {
    await walletService.creditWallet({
      walletId: wallet.id,
      amountCents,
      type: 'TOP_UP',
      channel: 'MOMO',
      reference: walletService.generateWalletReference('TOPUP'),
      externalRef: providerRef,
      description: 'MoMo top-up',
      metadata: {
        momoReference: reference,
        providerRef,
      },
    });
    
    console.log(`[MOMO STUB] Top-up completed: ${reference}, credited ${amountCents} pesewas`);
    return true;
  } catch (error) {
    console.error(`[MOMO STUB] Failed to credit wallet:`, error);
    return false;
  }
}

// ============================================
// CASH-OUT OPERATIONS (Wallet → MoMo)
// ============================================

/**
 * Initiate MoMo cash-out request
 * 
 * Flow:
 * 1. Validate phone number and network
 * 2. Check wallet balance (including fee)
 * 3. Debit wallet
 * 4. Call ExpressPay to transfer to MoMo
 * 5. Webhook confirms transfer success/failure
 * 
 * @stub This is a design stub - not connected to ExpressPay
 */
export async function initiateMomoCashOut(params: MomoCashOutParams): Promise<MomoTransactionResult> {
  const { userId, phoneNumber, network, amountCents, paymentMethodId } = params;
  
  // Validate phone number
  const phoneValidation = validateMomoPhone(phoneNumber, network);
  if (!phoneValidation.valid) {
    return {
      success: false,
      transactionId: '',
      reference: '',
      status: 'failed',
      message: phoneValidation.error || 'Invalid phone number',
    };
  }
  
  // Validate minimum amount (₵5 = 500 pesewas)
  if (amountCents < 500) {
    return {
      success: false,
      transactionId: '',
      reference: '',
      status: 'failed',
      message: 'Minimum cash-out amount is ₵5',
    };
  }
  
  // Calculate fee
  const fee = calculateCashOutFee(amountCents);
  const totalDeduction = amountCents + fee;
  
  // Get user's wallet
  const wallet = await walletService.getWalletByUserId(userId);
  if (!wallet) {
    return {
      success: false,
      transactionId: '',
      reference: '',
      status: 'failed',
      message: 'Wallet not found',
    };
  }
  
  // Check balance
  if (!(await walletService.validateSufficientBalance(wallet.id, totalDeduction))) {
    return {
      success: false,
      transactionId: '',
      reference: '',
      status: 'failed',
      message: `Insufficient balance. You need ${walletService.formatGHS(totalDeduction)} (including ${walletService.formatGHS(fee)} fee)`,
    };
  }
  
  // Generate reference
  const reference = generateMomoReference('CASHOUT');
  
  // === STUB: ExpressPay Integration ===
  // In production, this would:
  // 1. Debit user's wallet
  // 2. Call ExpressPay API to initiate transfer
  // 3. ExpressPay processes the transfer
  // 4. ExpressPay sends webhook on completion
  // 5. If failed, refund user's wallet
  
  console.log(`[MOMO STUB] Cash-out initiated:`, {
    userId,
    phoneNumber,
    network,
    amountCents,
    fee,
    totalDeduction,
    reference,
    environment: EXPRESS_PAY_CONFIG.environment,
  });
  
  // Debit wallet (in production, would be done atomically with ExpressPay call)
  try {
    await walletService.debitWallet({
      walletId: wallet.id,
      amountCents: totalDeduction,
      type: 'CASH_OUT',
      channel: 'MOMO',
      reference: walletService.generateWalletReference('CASHOUT'),
      externalRef: reference,
      description: `MoMo cash-out to ${phoneNumber}`,
      metadata: {
        network,
        phoneNumber,
        fee,
        originalAmount: amountCents,
      },
    });
  } catch (error: any) {
    return {
      success: false,
      transactionId: '',
      reference: '',
      status: 'failed',
      message: error.message || 'Failed to debit wallet',
    };
  }
  
  // Simulate successful initiation
  return {
    success: true,
    transactionId: `STUB_${Date.now()}`,
    reference,
    status: 'processing',
    message: `Cash-out of ${walletService.formatGHS(amountCents)} initiated to ${phoneNumber}. Fee: ${walletService.formatGHS(fee)}`,
    providerRef: `EP_${reference}`,
    fee: walletService.convertFromCents(fee),
  };
}

/**
 * Process MoMo cash-out webhook callback
 * Called by ExpressPay when transfer is confirmed
 * 
 * @stub This is a design stub
 */
export async function processMomoCashOutWebhook(payload: {
  reference: string;
  status: 'success' | 'failed';
  providerRef: string;
  failureReason?: string;
  userId: number;
  amountCents: number;
  feeCents: number;
}): Promise<boolean> {
  const { reference, status, providerRef, failureReason, userId, amountCents, feeCents } = payload;
  
  if (status === 'success') {
    console.log(`[MOMO STUB] Cash-out completed: ${reference}`);
    return true;
  }
  
  // Failed - need to refund
  console.log(`[MOMO STUB] Cash-out failed: ${reference}, reason: ${failureReason}`);
  
  const wallet = await walletService.getWalletByUserId(userId);
  if (!wallet) {
    console.error(`[MOMO STUB] Wallet not found for refund: user ${userId}`);
    return false;
  }
  
  // Refund full amount (including fee)
  try {
    await walletService.creditWallet({
      walletId: wallet.id,
      amountCents: amountCents + feeCents,
      type: 'TOP_UP', // Using TOP_UP for refund
      channel: 'WALLET',
      reference: walletService.generateWalletReference('RFND'),
      description: `Refund for failed cash-out: ${reference}`,
      metadata: {
        originalReference: reference,
        reason: failureReason,
      },
    });
    
    console.log(`[MOMO STUB] Refund completed for ${reference}`);
    return true;
  } catch (error) {
    console.error(`[MOMO STUB] Refund failed:`, error);
    return false;
  }
}

// ============================================
// PAYMENT METHOD VERIFICATION
// ============================================

/**
 * Verify MoMo number ownership via OTP
 * 
 * @stub This is a design stub
 */
export async function sendMomoVerificationOTP(
  userId: number,
  phoneNumber: string,
  network: MomoNetwork
): Promise<{ success: boolean; message: string }> {
  // Validate phone
  const validation = validateMomoPhone(phoneNumber, network);
  if (!validation.valid) {
    return { success: false, message: validation.error || 'Invalid phone number' };
  }
  
  // In production:
  // 1. Generate 6-digit OTP
  // 2. Store OTP in cache with expiry (5 mins)
  // 3. Send OTP via SMS
  
  console.log(`[MOMO STUB] OTP sent to ${phoneNumber} for verification`);
  
  return {
    success: true,
    message: 'Verification code sent to your phone',
  };
}

/**
 * Verify OTP and activate payment method
 * 
 * @stub This is a design stub
 */
export async function verifyMomoOTP(
  userId: number,
  paymentMethodId: number,
  otp: string
): Promise<{ success: boolean; message: string }> {
  // In production:
  // 1. Retrieve stored OTP from cache
  // 2. Compare with submitted OTP
  // 3. Mark payment method as verified
  
  console.log(`[MOMO STUB] OTP verification for payment method ${paymentMethodId}`);
  
  // Update payment method status
  try {
    await db
      .update(paymentMethods)
      .set({
        status: 'active',
        verifiedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(and(
        eq(paymentMethods.id, paymentMethodId),
        eq(paymentMethods.userId, userId)
      ));
    
    return { success: true, message: 'MoMo number verified successfully' };
  } catch (error) {
    return { success: false, message: 'Verification failed' };
  }
}

// ============================================
// EXPORTS
// ============================================

export default {
  // Configuration
  MOMO_FEES,
  NETWORK_CODES,
  // Utilities
  calculateCashOutFee,
  generateMomoReference,
  validateMomoPhone,
  // Operations
  initiateMomoTopUp,
  processMomoTopUpWebhook,
  initiateMomoCashOut,
  processMomoCashOutWebhook,
  // Verification
  sendMomoVerificationOTP,
  verifyMomoOTP,
};
