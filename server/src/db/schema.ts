import { pgTable, serial, text, integer, decimal, timestamp, boolean, jsonb, uniqueIndex, index } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// Enums
export const userTypeEnum = ['diaspora', 'local', 'admin'] as const;
export const kycStatusEnum = ['none', 'basic', 'verified'] as const;
export const transactionTypeEnum = ['diaspora_send', 'local_p2p', 'airtime', 'bill', 'momo_out'] as const;
export const transactionStatusEnum = ['pending', 'completed', 'failed', 'refunded'] as const;
export const pendingTransferStatusEnum = ['pending', 'claimed', 'expired'] as const;
export const fraudRiskEnum = ['low', 'medium', 'high'] as const;
export const fraudActionEnum = ['allow', 'review', 'block'] as const;
export const verificationStatusEnum = ['pending', 'in_progress', 'completed', 'failed'] as const;
export const verificationTypeEnum = ['id', 'biometric', 'document'] as const;

// Wallet-specific enums (new for local wallet system)
export const walletStatusEnum = ['active', 'frozen', 'suspended'] as const;
export const walletTransactionTypeEnum = ['TOP_UP', 'P2P_SEND', 'P2P_RECEIVE', 'CASH_OUT', 'CARD_SPEND', 'AIRTIME', 'BILL_PAYMENT'] as const;
export const walletTransactionDirectionEnum = ['CREDIT', 'DEBIT'] as const;
export const paymentChannelEnum = ['WALLET', 'MOMO', 'CARD', 'STRIPE', 'PAYSTACK'] as const;
export const paymentMethodTypeEnum = ['MOMO', 'CARD'] as const;
export const paymentMethodStatusEnum = ['active', 'inactive', 'pending_verification'] as const;
export const momoProviderEnum = ['mtn', 'vodafone', 'airteltigo', 'telecel'] as const;
export const cardProviderEnum = ['visa', 'mastercard'] as const;

// Users table
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  userType: text('user_type', { enum: userTypeEnum }).notNull(),
  email: text('email'),
  phone: text('phone'),
  passwordHash: text('password_hash').notNull(),
  name: text('name').notNull(),
  dateOfBirth: timestamp('date_of_birth'),
  city: text('city'),
  kycStatus: text('kyc_status', { enum: kycStatusEnum }).default('none').notNull(),
  emailVerified: boolean('email_verified').default(false).notNull(),
  phoneVerified: boolean('phone_verified').default(false).notNull(),
  smsNotifications: boolean('sms_notifications').default(true).notNull(),
  emailNotifications: boolean('email_notifications').default(true).notNull(),
  language: text('language').default('en').notNull(),
  isDeleted: boolean('is_deleted').default(false).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
  emailUnique: uniqueIndex('users_email_unique').on(table.email),
  phoneUnique: uniqueIndex('users_phone_unique').on(table.phone),
}));

// Wallets table (enhanced for local wallet system)
export const wallets = pgTable('wallets', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id).notNull(),
  balance: decimal('balance', { precision: 15, scale: 2 }).default('0').notNull(),
  balanceCents: integer('balance_cents').default(0).notNull(), // Pesewas for precision
  currency: text('currency').notNull(), // 'GHS' for local users
  dailyLimit: decimal('daily_limit', { precision: 15, scale: 2 }).notNull(),
  dailyLimitCents: integer('daily_limit_cents').default(50000).notNull(), // 500 GHS default in pesewas
  status: text('status', { enum: walletStatusEnum }).default('active').notNull(),
  version: integer('version').default(1).notNull(), // For optimistic locking
  isFrozen: boolean('is_frozen').default(false).notNull(), // Deprecated, use status
  lastTransactionAt: timestamp('last_transaction_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
  userIdUnique: uniqueIndex('wallets_user_id_unique').on(table.userId),
}));

// Transactions table
export const transactions = pgTable('transactions', {
  id: serial('id').primaryKey(),
  type: text('type', { enum: transactionTypeEnum }).notNull(),
  senderId: integer('sender_id').references(() => users.id).notNull(),
  recipientId: integer('recipient_id').references(() => users.id),
  recipientPhone: text('recipient_phone'),
  amount: decimal('amount', { precision: 15, scale: 2 }).notNull(),
  currency: text('currency').notNull(),
  fee: decimal('fee', { precision: 15, scale: 2 }).default('0').notNull(),
  status: text('status', { enum: transactionStatusEnum }).default('pending').notNull(),
  stripePaymentId: text('stripe_payment_id'),
  paystackReference: text('paystack_reference'),
  metadata: jsonb('metadata'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  completedAt: timestamp('completed_at'),
});

// Verification codes table
export const verificationCodes = pgTable('verification_codes', {
  id: serial('id').primaryKey(),
  email: text('email').notNull(),
  code: text('code').notNull(),
  expiresAt: timestamp('expires_at').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (table) => ({
  emailUnique: uniqueIndex('verification_codes_email_unique').on(table.email),
}));

// Pending transfers table
export const pendingTransfers = pgTable('pending_transfers', {
  id: serial('id').primaryKey(),
  senderId: integer('sender_id').references(() => users.id).notNull(),
  recipientPhone: text('recipient_phone').notNull(),
  amountGhs: decimal('amount_ghs', { precision: 15, scale: 2 }).notNull(),
  amountUsd: decimal('amount_usd', { precision: 15, scale: 2 }).notNull(),
  stripePaymentId: text('stripe_payment_id').notNull(),
  smsSent: boolean('sms_sent').default(false).notNull(),
  expiresAt: timestamp('expires_at').notNull(),
  status: text('status', { enum: pendingTransferStatusEnum }).default('pending').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// ============================================
// WALLET TRANSACTION LEDGER (NEW)
// ============================================

// Wallet transactions table - detailed ledger for all wallet movements
export const walletTransactions = pgTable('wallet_transactions', {
  id: serial('id').primaryKey(),
  walletId: integer('wallet_id').references(() => wallets.id).notNull(),
  counterpartyWalletId: integer('counterparty_wallet_id').references(() => wallets.id),
  type: text('type', { enum: walletTransactionTypeEnum }).notNull(),
  direction: text('direction', { enum: walletTransactionDirectionEnum }).notNull(),
  amountCents: integer('amount_cents').notNull(), // Store in pesewas (cents)
  balanceAfterCents: integer('balance_after_cents').notNull(),
  channel: text('channel', { enum: paymentChannelEnum }).notNull(),
  reference: text('reference').notNull().unique(), // Internal reference for idempotency
  externalRef: text('external_ref'), // External provider reference (Stripe, Paystack, ExpressPay)
  description: text('description'), // Human-readable description
  metadata: jsonb('metadata').$type<Record<string, any>>().default({}),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
  walletIdIdx: index('wallet_transactions_wallet_id_idx').on(table.walletId),
  referenceIdx: index('wallet_transactions_reference_idx').on(table.reference), // reference is already unique via column constraint
}));

// ============================================
// PAYMENT METHODS (NEW - FOR FUTURE MOMO/CARD)
// ============================================

// Payment methods table - stores MoMo numbers and card tokens for local users
export const paymentMethods = pgTable('payment_methods', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id).notNull(),
  type: text('type', { enum: paymentMethodTypeEnum }).notNull(), // 'MOMO' or 'CARD'
  provider: text('provider').notNull(), // 'mtn', 'vodafone', 'airteltigo', 'visa', 'mastercard', etc.
  label: text('label').notNull(), // Display name like "MTN ****1234"
  status: text('status', { enum: paymentMethodStatusEnum }).default('pending_verification').notNull(),
  details: jsonb('details').$type<{
    // For MoMo
    phoneNumber?: string;
    network?: string;
    accountName?: string;
    // For Card
    last4?: string;
    expiryMonth?: string;
    expiryYear?: string;
    cardToken?: string;
    cardBrand?: string;
  }>(),
  isPrimary: boolean('is_primary').default(false).notNull(),
  verifiedAt: timestamp('verified_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
  userIdIdx: index('payment_methods_user_id_idx').on(table.userId), // Not unique - user can have multiple payment methods
}));

// KYC documents table
export const kycDocuments = pgTable('kyc_documents', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id).notNull(),
  documentType: text('document_type', { enum: ['ghana_card', 'passport'] }).notNull(),
  documentNumber: text('document_number').notNull(),
  documentImageUrl: text('document_image_url').notNull(),
  selfieImageUrl: text('selfie_image_url').notNull(),
  status: text('status', { enum: ['pending', 'approved', 'rejected'] }).default('pending').notNull(),
  adminNotes: text('admin_notes'),
  reviewedAt: timestamp('reviewed_at'),
  reviewedBy: integer('reviewed_by').references(() => users.id),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
  userIdUnique: uniqueIndex('kyc_documents_user_id_unique').on(table.userId),
}));

// Notifications table
export const notifications = pgTable('notifications', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id).notNull(),
  type: text('type', {
    enum: [
      'money_received',
      'money_sent',
      'airtime_purchased',
      'bill_paid',
      'kyc_approved',
      'kyc_rejected',
      'transfer_expired',
      'transfer_pending',
      'welcome',
      'fraud_alert',
      'verification_complete'
    ]
  }).notNull(),
  title: text('title').notNull(),
  message: text('message').notNull(),
  isRead: boolean('is_read').default(false).notNull(),
  actionUrl: text('action_url'), // Optional URL to navigate to
  metadata: jsonb('metadata'), // Additional data like transaction IDs, amounts, etc.
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Fraud checks table - stores SEON fraud detection results
export const fraudChecks = pgTable('fraud_checks', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id).notNull(),
  checkType: text('check_type', { enum: ['transaction', 'registration', 'login', 'email', 'phone'] }).notNull(),
  score: integer('score').default(0).notNull(), // 0-100
  risk: text('risk', { enum: fraudRiskEnum }).default('low').notNull(),
  action: text('action', { enum: fraudActionEnum }).default('allow').notNull(),
  reasons: jsonb('reasons').$type<string[]>().default([]),
  metadata: jsonb('metadata'), // Additional data like amounts, transaction types, device info
  transactionId: integer('transaction_id').references(() => transactions.id),
  ipAddress: text('ip_address'),
  userAgent: text('user_agent'),
  deviceFingerprint: text('device_fingerprint'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Verification jobs table - stores SmileID verification results
export const verificationJobs = pgTable('verification_jobs', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id).notNull(),
  jobId: text('job_id').notNull().unique(), // SmileID job ID
  status: text('status', { enum: verificationStatusEnum }).default('pending').notNull(),
  verificationType: text('verification_type', { enum: verificationTypeEnum }).default('id').notNull(),
  idType: text('id_type', { enum: ['ghana_card', 'passport', 'voter_id', 'drivers_license'] }),
  idNumber: text('id_number'),
  confidence: integer('confidence').default(0), // 0-100
  resultCode: text('result_code'),
  resultText: text('result_text'),
  actions: jsonb('actions'), // SmileID actions (selfie_actions, document_actions)
  metadata: jsonb('metadata'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Relations
export const usersRelations = relations(users, ({ one }) => ({
  wallet: one(wallets, {
    fields: [users.id],
    references: [wallets.userId],
  }),
  sentTransactions: one(transactions, {
    fields: [users.id],
    references: [transactions.senderId],
  }),
  receivedTransactions: one(transactions, {
    fields: [users.id],
    references: [transactions.recipientId],
  }),
  pendingTransfers: one(pendingTransfers, {
    fields: [users.id],
    references: [pendingTransfers.senderId],
  }),
}));

export const walletsRelations = relations(wallets, ({ one, many }) => ({
  user: one(users, {
    fields: [wallets.userId],
    references: [users.id],
  }),
  walletTransactions: many(walletTransactions),
}));

export const walletTransactionsRelations = relations(walletTransactions, ({ one }) => ({
  wallet: one(wallets, {
    fields: [walletTransactions.walletId],
    references: [wallets.id],
  }),
  counterpartyWallet: one(wallets, {
    fields: [walletTransactions.counterpartyWalletId],
    references: [wallets.id],
  }),
}));

export const paymentMethodsRelations = relations(paymentMethods, ({ one }) => ({
  user: one(users, {
    fields: [paymentMethods.userId],
    references: [users.id],
  }),
}));

export const transactionsRelations = relations(transactions, ({ one }) => ({
  sender: one(users, {
    fields: [transactions.senderId],
    references: [users.id],
  }),
  recipient: one(users, {
    fields: [transactions.recipientId],
    references: [users.id],
  }),
}));

export const pendingTransfersRelations = relations(pendingTransfers, ({ one }) => ({
  sender: one(users, {
    fields: [pendingTransfers.senderId],
    references: [users.id],
  }),
}));

export const kycDocumentsRelations = relations(kycDocuments, ({ one }) => ({
  user: one(users, {
    fields: [kycDocuments.userId],
    references: [users.id],
  }),
  reviewer: one(users, {
    fields: [kycDocuments.reviewedBy],
    references: [users.id],
  }),
}));

export const notificationsRelations = relations(notifications, ({ one }) => ({
  user: one(users, {
    fields: [notifications.userId],
    references: [users.id],
  }),
}));

export const fraudChecksRelations = relations(fraudChecks, ({ one }) => ({
  user: one(users, {
    fields: [fraudChecks.userId],
    references: [users.id],
  }),
  transaction: one(transactions, {
    fields: [fraudChecks.transactionId],
    references: [transactions.id],
  }),
}));

export const verificationJobsRelations = relations(verificationJobs, ({ one }) => ({
  user: one(users, {
    fields: [verificationJobs.userId],
    references: [users.id],
  }),
}));

// Types
export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;

export type Wallet = typeof wallets.$inferSelect;
export type NewWallet = typeof wallets.$inferInsert;

export type Transaction = typeof transactions.$inferSelect;
export type NewTransaction = typeof transactions.$inferInsert;

export type VerificationCode = typeof verificationCodes.$inferSelect;
export type NewVerificationCode = typeof verificationCodes.$inferInsert;

export type PendingTransfer = typeof pendingTransfers.$inferSelect;
export type NewPendingTransfer = typeof pendingTransfers.$inferInsert;

export type KYCDocument = typeof kycDocuments.$inferSelect;
export type NewKYCDocument = typeof kycDocuments.$inferInsert;

export type Notification = typeof notifications.$inferSelect;
export type NewNotification = typeof notifications.$inferInsert;

export type FraudCheck = typeof fraudChecks.$inferSelect;
export type NewFraudCheck = typeof fraudChecks.$inferInsert;

export type VerificationJob = typeof verificationJobs.$inferSelect;
export type NewVerificationJob = typeof verificationJobs.$inferInsert;

export type WalletTransaction = typeof walletTransactions.$inferSelect;
export type NewWalletTransaction = typeof walletTransactions.$inferInsert;

export type PaymentMethod = typeof paymentMethods.$inferSelect;
export type NewPaymentMethod = typeof paymentMethods.$inferInsert;

// Enum types for wallet operations
export type WalletStatus = typeof walletStatusEnum[number];
export type WalletTransactionType = typeof walletTransactionTypeEnum[number];
export type WalletTransactionDirection = typeof walletTransactionDirectionEnum[number];
export type PaymentChannel = typeof paymentChannelEnum[number];
export type PaymentMethodType = typeof paymentMethodTypeEnum[number];
export type PaymentMethodStatus = typeof paymentMethodStatusEnum[number];
export type MomoProvider = typeof momoProviderEnum[number];
export type CardProvider = typeof cardProviderEnum[number];