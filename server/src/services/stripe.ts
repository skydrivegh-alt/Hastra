import Stripe from 'stripe';

// Check if Stripe API key is available
const stripeKey = process.env.STRIPE_SECRET_KEY || process.env.STRIPE_TEST_SECRET_KEY;

// Create Stripe instance only if key is available
let stripe: Stripe | null = null;

if (stripeKey) {
  stripe = new Stripe(stripeKey, {
    apiVersion: '2024-12-18.acacia',
  });
  console.log('💳 Stripe initialized');
} else {
  console.warn('⚠️ Stripe API key not configured - payment features will be disabled');
}

export interface PaymentIntentMetadata {
  userId: string;
  recipientPhone: string;
  amountGhs: string;
  usdAmount: string;
  rate: string;
}

export async function createPaymentIntent(
  amountUsd: number,
  metadata: PaymentIntentMetadata
): Promise<Stripe.PaymentIntent> {
  if (!stripe) {
    throw new Error('Stripe is not configured. Please set STRIPE_SECRET_KEY environment variable.');
  }

  // Convert USD to cents for Stripe
  const amountCents = Math.round(amountUsd * 100);

  const paymentIntent = await stripe.paymentIntents.create({
    amount: amountCents,
    currency: 'usd',
    metadata,
    automatic_payment_methods: {
      enabled: true,
    },
  });

  return paymentIntent;
}

export async function retrievePaymentIntent(paymentIntentId: string): Promise<Stripe.PaymentIntent> {
  if (!stripe) {
    throw new Error('Stripe is not configured. Please set STRIPE_SECRET_KEY environment variable.');
  }
  return stripe.paymentIntents.retrieve(paymentIntentId);
}

export async function createRefund(paymentIntentId: string): Promise<Stripe.Refund> {
  if (!stripe) {
    throw new Error('Stripe is not configured. Please set STRIPE_SECRET_KEY environment variable.');
  }
  return stripe.refunds.create({
    payment_intent: paymentIntentId,
  });
}

export async function constructEventFromPayload(
  payload: string | Buffer,
  signature: string,
  webhookSecret: string
): Promise<Stripe.Event> {
  if (!stripe) {
    throw new Error('Stripe is not configured. Please set STRIPE_SECRET_KEY environment variable.');
  }
  return stripe.webhooks.constructEvent(payload, signature, webhookSecret);
}

export default stripe;
