-- Migration: Wallet Ledger and Payment Methods
-- Description: Add wallet_transactions table for detailed ledger and payment_methods for future MoMo/Card rails

-- ============================================
-- WALLET TABLE ENHANCEMENTS
-- ============================================

-- Add new columns to wallets table
ALTER TABLE "wallets" ADD COLUMN IF NOT EXISTS "balance_cents" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "wallets" ADD COLUMN IF NOT EXISTS "daily_limit_cents" INTEGER NOT NULL DEFAULT 50000;
ALTER TABLE "wallets" ADD COLUMN IF NOT EXISTS "status" TEXT NOT NULL DEFAULT 'active';
ALTER TABLE "wallets" ADD COLUMN IF NOT EXISTS "version" INTEGER NOT NULL DEFAULT 1;
ALTER TABLE "wallets" ADD COLUMN IF NOT EXISTS "last_transaction_at" TIMESTAMP;
ALTER TABLE "wallets" ADD COLUMN IF NOT EXISTS "created_at" TIMESTAMP DEFAULT NOW() NOT NULL;

-- Migrate existing balance data to cents (balance * 100)
UPDATE "wallets" SET "balance_cents" = CAST("balance" * 100 AS INTEGER) WHERE "balance_cents" = 0;

-- Migrate existing daily_limit to cents
UPDATE "wallets" SET "daily_limit_cents" = CAST("daily_limit" * 100 AS INTEGER) WHERE "daily_limit_cents" = 50000 AND "daily_limit" != '500';

-- Add constraint for status enum
ALTER TABLE "wallets" ADD CONSTRAINT "wallets_status_check" CHECK ("status" IN ('active', 'frozen', 'suspended'));

-- ============================================
-- WALLET TRANSACTIONS TABLE (NEW)
-- ============================================

CREATE TABLE IF NOT EXISTS "wallet_transactions" (
  "id" SERIAL PRIMARY KEY,
  "wallet_id" INTEGER NOT NULL REFERENCES "wallets"("id"),
  "counterparty_wallet_id" INTEGER REFERENCES "wallets"("id"),
  "type" TEXT NOT NULL,
  "direction" TEXT NOT NULL,
  "amount_cents" INTEGER NOT NULL,
  "balance_after_cents" INTEGER NOT NULL,
  "channel" TEXT NOT NULL,
  "reference" TEXT NOT NULL UNIQUE,
  "external_ref" TEXT,
  "description" TEXT,
  "metadata" JSONB DEFAULT '{}',
  "created_at" TIMESTAMP DEFAULT NOW() NOT NULL,
  "updated_at" TIMESTAMP DEFAULT NOW() NOT NULL,
  CONSTRAINT "wallet_transactions_type_check" CHECK ("type" IN ('TOP_UP', 'P2P_SEND', 'P2P_RECEIVE', 'CASH_OUT', 'CARD_SPEND', 'AIRTIME', 'BILL_PAYMENT')),
  CONSTRAINT "wallet_transactions_direction_check" CHECK ("direction" IN ('CREDIT', 'DEBIT')),
  CONSTRAINT "wallet_transactions_channel_check" CHECK ("channel" IN ('WALLET', 'MOMO', 'CARD', 'STRIPE', 'PAYSTACK'))
);

-- Create indexes for wallet_transactions
CREATE INDEX IF NOT EXISTS "idx_wallet_transactions_wallet_id" ON "wallet_transactions"("wallet_id");
CREATE UNIQUE INDEX IF NOT EXISTS "idx_wallet_transactions_reference" ON "wallet_transactions"("reference"); -- Unique for idempotency
CREATE INDEX IF NOT EXISTS "idx_wallet_transactions_created_at" ON "wallet_transactions"("created_at");
CREATE INDEX IF NOT EXISTS "idx_wallet_transactions_type" ON "wallet_transactions"("type");
CREATE INDEX IF NOT EXISTS "idx_wallet_transactions_direction" ON "wallet_transactions"("direction");

-- ============================================
-- PAYMENT METHODS TABLE (NEW)
-- ============================================

CREATE TABLE IF NOT EXISTS "payment_methods" (
  "id" SERIAL PRIMARY KEY,
  "user_id" INTEGER NOT NULL REFERENCES "users"("id"),
  "type" TEXT NOT NULL,
  "provider" TEXT NOT NULL,
  "label" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'pending_verification',
  "details" JSONB,
  "is_primary" BOOLEAN DEFAULT false NOT NULL,
  "verified_at" TIMESTAMP,
  "created_at" TIMESTAMP DEFAULT NOW() NOT NULL,
  "updated_at" TIMESTAMP DEFAULT NOW() NOT NULL,
  CONSTRAINT "payment_methods_type_check" CHECK ("type" IN ('MOMO', 'CARD')),
  CONSTRAINT "payment_methods_status_check" CHECK ("status" IN ('active', 'inactive', 'pending_verification'))
);

-- Create indexes for payment_methods
CREATE INDEX IF NOT EXISTS "idx_payment_methods_user_id" ON "payment_methods"("user_id");
CREATE INDEX IF NOT EXISTS "idx_payment_methods_type" ON "payment_methods"("type");
CREATE INDEX IF NOT EXISTS "idx_payment_methods_status" ON "payment_methods"("status");
