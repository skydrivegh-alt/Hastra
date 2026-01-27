/**
 * Card Service
 * 
 * Service layer for card payment operations.
 * This provides a future-ready design for:
 * - Card tokenization (save card for later use)
 * - Card spend from wallet (virtual card payments)
 * - Card top-up (add funds from card to wallet)
 * 
 * CURRENT STATUS: Design only - no live integration
 * Card integration will be done in Phase 3 via Paystack Cards
 * 
 * Paystack Cards API Reference: https://paystack.com/docs/payments/cards
 */

import crypto from 'crypto';
import * as walletService from './wallet';
import { db } from '../db';
import { paymentMethods, users } from '../db/schema';
import { eq, and } from 'drizzle-orm';

// ============================================
// TYPES
// ============================================

export type CardBrand = 'visa' | 'mastercard' | 'verve';

export interface CardDetails {
  number: string;        // Full card number (for tokenization only)
  expiryMonth: string;   // MM
  expiryYear: string;    // YYYY or YY
  cvv: string;           // 3 or 4 digits
  cardholderName?: string;
}

export interface TokenizedCard {
  token: string;
  last4: string;
  brand: CardBrand;
  expiryMonth: string;
  expiryYear: string;
  bankName?: string;
  countryCode?: string;
}

export interface CardTopUpParams {
  userId: number;
  amountCents: number;
  paymentMethodId?: number;
  cardDetails?: CardDetails; // For one-time use
  saveCard?: boolean;
}

export interface CardSpendParams {
  userId: number;
  amountCents: number;
  merchantName: string;
  merchantCategory?: string;
  description?: string;
  metadata?: Record<string, any>;
}

export interface CardTransactionResult {
  success: boolean;
  transactionId: string;
  reference: string;
  status: 'pending' | 'processing' | 'completed' | 'failed' | 'requires_3ds';
  message: string;
  authorizationUrl?: string; // For 3DS redirect
  providerRef?: string;
  fee?: number;
}

// ============================================
// CONFIGURATION
// ============================================

const CARD_CONFIG = {
  provider: 'paystack',
  environment: (process.env.PAYSTACK_ENVIRONMENT || 'test') as 'test' | 'live',
  publicKey: process.env.PAYSTACK_PUBLIC_KEY || '',
  secretKey: process.env.PAYSTACK_SECRET_KEY || '',
};

// Fee structure for card operations
const CARD_FEES = {
  topUp: {
    localPercentage: 1.5,      // 1.5% for local cards
    internationalPercentage: 3.9, // 3.9% for international cards
    fixed: 0,                  // No fixed fee
    cap: 200000,               // ₵2000 max fee (in pesewas)
  },
  spend: {
    percentage: 0,             // No fee for card spend (virtual card)
    fixed: 0,
  },
};

// Supported card brands
const SUPPORTED_BRANDS: CardBrand[] = ['visa', 'mastercard', 'verve'];

// ============================================
// UTILITY FUNCTIONS
// ============================================

/**
 * Detect card brand from card number
 */
export function detectCardBrand(cardNumber: string): CardBrand | null {
  const number = cardNumber.replace(/\D/g, '');
  
  // Visa: starts with 4
  if (/^4/.test(number)) return 'visa';
  
  // Mastercard: starts with 51-55 or 2221-2720
  if (/^5[1-5]/.test(number) || /^2[2-7]/.test(number)) return 'mastercard';
  
  // Verve: starts with 506, 507, 650
  if (/^(506|507|650)/.test(number)) return 'verve';
  
  return null;
}

/**
 * Validate card number using Luhn algorithm
 */
export function validateCardNumber(cardNumber: string): boolean {
  const number = cardNumber.replace(/\D/g, '');
  
  if (number.length < 13 || number.length > 19) return false;
  
  // Luhn algorithm
  let sum = 0;
  let isEven = false;
  
  for (let i = number.length - 1; i >= 0; i--) {
    let digit = parseInt(number[i], 10);
    
    if (isEven) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    
    sum += digit;
    isEven = !isEven;
  }
  
  return sum % 10 === 0;
}

/**
 * Validate card expiry
 */
export function validateCardExpiry(month: string, year: string): boolean {
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;
  
  const expMonth = parseInt(month, 10);
  let expYear = parseInt(year, 10);
  
  // Handle 2-digit year
  if (expYear < 100) expYear += 2000;
  
  if (expMonth < 1 || expMonth > 12) return false;
  
  if (expYear < currentYear) return false;
  if (expYear === currentYear && expMonth < currentMonth) return false;
  
  return true;
}

/**
 * Validate CVV
 */
export function validateCVV(cvv: string, brand: CardBrand | null): boolean {
  const cvvLength = brand === 'verve' ? [3, 4] : [3];
  return cvvLength.includes(cvv.length) && /^\d+$/.test(cvv);
}

/**
 * Calculate top-up fee
 */
export function calculateTopUpFee(amountCents: number, isInternational: boolean): number {
  const percentage = isInternational 
    ? CARD_FEES.topUp.internationalPercentage 
    : CARD_FEES.topUp.localPercentage;
  
  const fee = Math.round(amountCents * (percentage / 100)) + CARD_FEES.topUp.fixed;
  return Math.min(fee, CARD_FEES.topUp.cap);
}

/**
 * Generate card reference
 */
export function generateCardReference(prefix: string = 'CARD'): string {
  const timestamp = Date.now().toString(36);
  const random = crypto.randomBytes(4).toString('hex');
  return `${prefix}_${timestamp}_${random}`.toUpperCase();
}

/**
 * Mask card number (show last 4)
 */
export function maskCardNumber(number: string): string {
  const clean = number.replace(/\D/g, '');
  return `****${clean.slice(-4)}`;
}

// ============================================
// CARD TOKENIZATION
// ============================================

/**
 * Tokenize a card for future use
 * 
 * @stub This is a design stub - not connected to Paystack
 */
export async function tokenizeCard(
  userId: number,
  cardDetails: CardDetails
): Promise<{ success: boolean; card?: TokenizedCard; error?: string }> {
  // Validate card number
  if (!validateCardNumber(cardDetails.number)) {
    return { success: false, error: 'Invalid card number' };
  }
  
  // Detect brand
  const brand = detectCardBrand(cardDetails.number);
  if (!brand || !SUPPORTED_BRANDS.includes(brand)) {
    return { success: false, error: 'Unsupported card brand. We accept Visa, Mastercard, and Verve.' };
  }
  
  // Validate expiry
  if (!validateCardExpiry(cardDetails.expiryMonth, cardDetails.expiryYear)) {
    return { success: false, error: 'Card has expired or invalid expiry date' };
  }
  
  // Validate CVV
  if (!validateCVV(cardDetails.cvv, brand)) {
    return { success: false, error: 'Invalid CVV' };
  }
  
  // === STUB: Paystack Tokenization ===
  // In production, this would:
  // 1. Send card details to Paystack
  // 2. Paystack returns authorization token
  // 3. Store token in payment_methods
  
  console.log(`[CARD STUB] Tokenizing card for user ${userId}:`, {
    brand,
    last4: cardDetails.number.slice(-4),
    expiry: `${cardDetails.expiryMonth}/${cardDetails.expiryYear}`,
  });
  
  // Simulate successful tokenization
  const token = `tok_${crypto.randomBytes(16).toString('hex')}`;
  
  return {
    success: true,
    card: {
      token,
      last4: cardDetails.number.slice(-4),
      brand,
      expiryMonth: cardDetails.expiryMonth,
      expiryYear: cardDetails.expiryYear.length === 2 
        ? `20${cardDetails.expiryYear}` 
        : cardDetails.expiryYear,
    },
  };
}

/**
 * Save tokenized card as payment method
 */
export async function saveCardAsPaymentMethod(
  userId: number,
  card: TokenizedCard
): Promise<{ success: boolean; paymentMethodId?: number; error?: string }> {
  try {
    // Check if card already exists
    const existing = await db
      .select()
      .from(paymentMethods)
      .where(and(
        eq(paymentMethods.userId, userId),
        eq(paymentMethods.type, 'CARD')
      ));
    
    // Check for duplicate (same last4 and brand)
    const duplicate = existing.find(pm => 
      pm.details?.last4 === card.last4 && 
      pm.details?.cardBrand === card.brand
    );
    
    if (duplicate) {
      return { success: false, error: 'This card is already saved' };
    }
    
    // Create label
    const label = `${card.brand.toUpperCase()} ****${card.last4}`;
    
    // Check if first card (make primary)
    const isPrimary = existing.length === 0;
    
    // Insert payment method
    const [newMethod] = await db.insert(paymentMethods).values({
      userId,
      type: 'CARD',
      provider: card.brand,
      label,
      status: 'active', // Cards are verified during tokenization
      isPrimary,
      verifiedAt: new Date(),
      details: {
        last4: card.last4,
        cardBrand: card.brand,
        expiryMonth: card.expiryMonth,
        expiryYear: card.expiryYear,
        cardToken: card.token,
      },
    }).returning();
    
    return { success: true, paymentMethodId: newMethod.id };
  } catch (error) {
    console.error('Save card error:', error);
    return { success: false, error: 'Failed to save card' };
  }
}

// ============================================
// CARD TOP-UP (Card → Wallet)
// ============================================

/**
 * Initiate card top-up
 * 
 * Flow:
 * 1. Validate card/payment method
 * 2. Calculate fee
 * 3. Charge card via Paystack
 * 4. Credit wallet on success
 * 
 * @stub This is a design stub - not connected to Paystack
 */
export async function initiateCardTopUp(params: CardTopUpParams): Promise<CardTransactionResult> {
  const { userId, amountCents, paymentMethodId, cardDetails, saveCard } = params;
  
  // Validate minimum amount (₵10 = 1000 pesewas)
  if (amountCents < 1000) {
    return {
      success: false,
      transactionId: '',
      reference: '',
      status: 'failed',
      message: 'Minimum top-up amount is ₵10',
    };
  }
  
  // Get user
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
  
  // Calculate fee (assume local card for now)
  const fee = calculateTopUpFee(amountCents, false);
  const totalCharge = amountCents + fee;
  
  // Generate reference
  const reference = generateCardReference('TOPUP');
  
  // === STUB: Paystack Charge ===
  // In production, this would:
  // 1. Charge card via Paystack
  // 2. Handle 3DS if required
  // 3. Credit wallet on success
  
  console.log(`[CARD STUB] Top-up initiated:`, {
    userId,
    amountCents,
    fee,
    totalCharge,
    reference,
    paymentMethodId,
    usingNewCard: !!cardDetails,
  });
  
  // Simulate requiring 3DS
  return {
    success: true,
    transactionId: `STUB_${Date.now()}`,
    reference,
    status: 'requires_3ds',
    message: 'Please complete 3D Secure verification',
    authorizationUrl: `https://checkout.paystack.com/stub_${reference}`,
    providerRef: `PS_${reference}`,
    fee: walletService.convertFromCents(fee),
  };
}

/**
 * Process card top-up callback (after 3DS)
 * 
 * @stub This is a design stub
 */
export async function processCardTopUpCallback(payload: {
  reference: string;
  status: 'success' | 'failed';
  providerRef: string;
  amountCents: number;
  feeCents: number;
  userId: number;
}): Promise<boolean> {
  const { reference, status, providerRef, amountCents, userId } = payload;
  
  if (status !== 'success') {
    console.log(`[CARD STUB] Top-up failed: ${reference}`);
    return false;
  }
  
  // Get user's wallet
  const wallet = await walletService.getWalletByUserId(userId);
  if (!wallet) {
    console.error(`[CARD STUB] Wallet not found for user ${userId}`);
    return false;
  }
  
  // Credit wallet
  try {
    await walletService.creditWallet({
      walletId: wallet.id,
      amountCents,
      type: 'TOP_UP',
      channel: 'CARD',
      reference: walletService.generateWalletReference('TOPUP'),
      externalRef: providerRef,
      description: 'Card top-up',
      metadata: {
        cardReference: reference,
        providerRef,
      },
    });
    
    console.log(`[CARD STUB] Top-up completed: ${reference}`);
    return true;
  } catch (error) {
    console.error(`[CARD STUB] Failed to credit wallet:`, error);
    return false;
  }
}

// ============================================
// CARD SPEND (Virtual Card)
// ============================================

/**
 * Initiate card spend from wallet
 * 
 * This would be used with a virtual card feature where
 * users can make online payments directly from their wallet
 * 
 * @stub This is a design stub - virtual cards not yet implemented
 */
export async function initiateCardSpend(params: CardSpendParams): Promise<CardTransactionResult> {
  const { userId, amountCents, merchantName, merchantCategory, description, metadata } = params;
  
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
  if (!(await walletService.validateSufficientBalance(wallet.id, amountCents))) {
    return {
      success: false,
      transactionId: '',
      reference: '',
      status: 'failed',
      message: `Insufficient balance. Available: ${walletService.formatGHS(wallet.balanceCents)}`,
    };
  }
  
  // Generate reference
  const reference = generateCardReference('SPEND');
  
  // === STUB: Virtual Card Spend ===
  // In production, this would:
  // 1. Authorize spend via virtual card provider
  // 2. Debit wallet
  // 3. Complete transaction
  
  console.log(`[CARD STUB] Card spend initiated:`, {
    userId,
    amountCents,
    merchantName,
    merchantCategory,
    reference,
  });
  
  // Debit wallet
  try {
    await walletService.debitWallet({
      walletId: wallet.id,
      amountCents,
      type: 'CARD_SPEND',
      channel: 'CARD',
      reference: walletService.generateWalletReference('SPEND'),
      description: description || `Payment to ${merchantName}`,
      metadata: {
        ...metadata,
        merchantName,
        merchantCategory,
        spendReference: reference,
      },
    });
  } catch (error: any) {
    return {
      success: false,
      transactionId: '',
      reference: '',
      status: 'failed',
      message: error.message || 'Failed to process payment',
    };
  }
  
  return {
    success: true,
    transactionId: `STUB_${Date.now()}`,
    reference,
    status: 'completed',
    message: `Payment of ${walletService.formatGHS(amountCents)} to ${merchantName} successful`,
    fee: 0,
  };
}

// ============================================
// EXPORTS
// ============================================

export default {
  // Configuration
  CARD_FEES,
  SUPPORTED_BRANDS,
  // Utilities
  detectCardBrand,
  validateCardNumber,
  validateCardExpiry,
  validateCVV,
  calculateTopUpFee,
  generateCardReference,
  maskCardNumber,
  // Tokenization
  tokenizeCard,
  saveCardAsPaymentMethod,
  // Operations
  initiateCardTopUp,
  processCardTopUpCallback,
  initiateCardSpend,
};
