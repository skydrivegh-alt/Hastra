import Paystack from 'paystack-node';

// Check if Paystack API keys are available
const paystackSecretKey = process.env.PAYSTACK_SECRET_KEY || process.env.PAYSTACK_TEST_SECRET_KEY;
const paystackPublicKey = process.env.PAYSTACK_PUBLIC_KEY || process.env.PAYSTACK_TEST_PUBLIC_KEY;

let paystack: any = null;

if (paystackSecretKey && paystackPublicKey) {
  paystack = new Paystack(paystackSecretKey, paystackPublicKey);
  console.log('💰 Paystack initialized');
} else {
  console.warn('⚠️ Paystack API keys not configured - local payment features will be disabled');
}

export interface MoMoTransferData {
  recipientPhone: string;
  amount: number;
  network: 'mtn' | 'vodafone' | 'airteltigo' | 'telecel';
  description?: string;
}

export interface PaystackTransferResponse {
  status: boolean;
  message: string;
  data?: {
    id: number;
    reference: string;
    amount: number;
    currency: string;
    status: string;
    transfer_code: string;
    reason?: string;
  };
}

export interface AirtimePurchaseData {
  phone: string;
  amount: number;
  network: 'mtn' | 'vodafone' | 'airteltigo' | 'telecel';
}

/**
 * Create a transfer recipient for MoMo
 */
export async function createMoMoTransferRecipient(data: MoMoTransferData) {
  if (!paystack) {
    throw new Error('Paystack is not configured. Please set PAYSTACK_SECRET_KEY and PAYSTACK_PUBLIC_KEY environment variables.');
  }
  try {
    const response = await paystack.transfer_recipient.create({
      type: 'mobile_money',
      name: `MoMo Transfer to ${data.recipientPhone}`,
      account_number: data.recipientPhone,
      bank_code: getNetworkCode(data.network),
      currency: 'GHS',
    });

    return response;
  } catch (error) {
    console.error('Paystack create transfer recipient error:', error);
    throw error;
  }
}

/**
 * Initiate a transfer to MoMo
 */
export async function initiateMoMoTransfer(recipientCode: string, amount: number, reference: string) {
  if (!paystack) {
    throw new Error('Paystack is not configured. Please set PAYSTACK_SECRET_KEY and PAYSTACK_PUBLIC_KEY environment variables.');
  }
  try {
    const response = await paystack.transfer.create({
      source: 'balance',
      amount: Math.round(amount * 100), // Paystack expects amount in pesewas (multiply by 100)
      recipient: recipientCode,
      reference,
      reason: 'HastraPay MoMo Transfer',
    });

    return response as PaystackTransferResponse;
  } catch (error) {
    console.error('Paystack initiate transfer error:', error);
    throw error;
  }
}

/**
 * Get transfer status
 */
export async function getTransferStatus(transferId: number) {
  if (!paystack) {
    throw new Error('Paystack is not configured. Please set PAYSTACK_SECRET_KEY and PAYSTACK_PUBLIC_KEY environment variables.');
  }
  try {
    const response = await paystack.transfer.verify({ id: transferId });
    return response;
  } catch (error) {
    console.error('Paystack get transfer status error:', error);
    throw error;
  }
}

/**
 * Get network code for Paystack
 */
function getNetworkCode(network: string): string {
  const networkCodes: { [key: string]: string } = {
    mtn: 'MTN',
    vodafone: 'VOD',
    airteltigo: 'ATL',
    telecel: 'TGO',
  };

  return networkCodes[network] || 'MTN';
}

/**
 * Generate unique reference for transfers
 */
export function generateTransferReference(): string {
  return `HSP_MOMO_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`;
}

/**
 * Purchase airtime using Paystack
 */
export async function purchaseAirtime(data: AirtimePurchaseData) {
  if (!paystack) {
    throw new Error('Paystack is not configured. Please set PAYSTACK_SECRET_KEY and PAYSTACK_PUBLIC_KEY environment variables.');
  }
  try {
    // Paystack airtime purchase uses bill payment API
    const response = await paystack.bills.create({
      type: 'airtime',
      provider: getAirtimeProviderCode(data.network),
      number: data.phone,
      amount: Math.round(data.amount * 100), // Convert to pesewas
    });

    return response;
  } catch (error) {
    console.error('Paystack airtime purchase error:', error);
    throw error;
  }
}

/**
 * Get airtime provider code for Paystack
 */
function getAirtimeProviderCode(network: string): string {
  const providerCodes: { [key: string]: string } = {
    mtn: 'mtn',
    vodafone: 'vodafone',
    airteltigo: 'airteltigo',
    telecel: 'telecel',
  };

  return providerCodes[network] || 'mtn';
}

/**
 * Generate unique reference for airtime purchases
 */
export function generateAirtimeReference(): string {
  return `HSP_AIRTIME_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`;
}

export default paystack;