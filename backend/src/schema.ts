import { pgTable, serial, text, integer, real, timestamp, boolean } from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  email: text('email').unique(),
  phone: text('phone').unique(),
  passwordHash: text('password_hash'),
  verified: boolean('verified').default(false),
  stripeCustomerId: text('stripe_customer_id'),
  balance: real('balance').default(0),
  isDiaspora: boolean('is_diaspora').default(true), // true for diaspora, false for local
  createdAt: timestamp('created_at').defaultNow(),
});

export const verificationCodes = pgTable('verification_codes', {
  id: serial('id').primaryKey(),
  identifier: text('identifier'), // email or phone
  code: text('code'),
  type: text('type'), // 'email' or 'sms'
  expires: timestamp('expires'),
});

export const transfers = pgTable('transfers', {
  id: serial('id').primaryKey(),
  senderId: integer('sender_id').references(() => users.id),
  recipientPhone: text('recipient_phone'),
  amountUsd: real('amount_usd'),
  amountGhs: real('amount_ghs'),
  fee: real('fee'),
  status: text('status'), // 'completed', 'pending', 'failed'
  stripePaymentId: text('stripe_payment_id'),
  paystackReference: text('paystack_reference'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const recipients = pgTable('recipients', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id),
  phone: text('phone'),
  name: text('name'),
});

export const walletTransactions = pgTable('wallet_transactions', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id),
  type: text('type'), // 'credit', 'debit'
  amount: real('amount'),
  description: text('description'),
  createdAt: timestamp('created_at').defaultNow(),
});