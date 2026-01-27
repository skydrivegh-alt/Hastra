-- Migration: Add fraud detection and verification tables
-- Description: Creates tables for SEON fraud checks and SmileID verification jobs

-- Create fraud_checks table
CREATE TABLE IF NOT EXISTS "fraud_checks" (
  "id" SERIAL PRIMARY KEY,
  "user_id" INTEGER NOT NULL REFERENCES "users"("id"),
  "check_type" TEXT NOT NULL CHECK ("check_type" IN ('transaction', 'registration', 'login', 'email', 'phone')),
  "score" INTEGER NOT NULL DEFAULT 0,
  "risk" TEXT NOT NULL DEFAULT 'low' CHECK ("risk" IN ('low', 'medium', 'high')),
  "action" TEXT NOT NULL DEFAULT 'allow' CHECK ("action" IN ('allow', 'review', 'block')),
  "reasons" JSONB DEFAULT '[]',
  "metadata" JSONB,
  "transaction_id" INTEGER REFERENCES "transactions"("id"),
  "ip_address" TEXT,
  "user_agent" TEXT,
  "device_fingerprint" TEXT,
  "created_at" TIMESTAMP DEFAULT NOW() NOT NULL
);

-- Create verification_jobs table
CREATE TABLE IF NOT EXISTS "verification_jobs" (
  "id" SERIAL PRIMARY KEY,
  "user_id" INTEGER NOT NULL REFERENCES "users"("id"),
  "job_id" TEXT NOT NULL UNIQUE,
  "status" TEXT NOT NULL DEFAULT 'pending' CHECK ("status" IN ('pending', 'in_progress', 'completed', 'failed')),
  "verification_type" TEXT NOT NULL DEFAULT 'id' CHECK ("verification_type" IN ('id', 'biometric', 'document')),
  "id_type" TEXT CHECK ("id_type" IN ('ghana_card', 'passport', 'voter_id', 'drivers_license')),
  "id_number" TEXT,
  "confidence" INTEGER DEFAULT 0,
  "result_code" TEXT,
  "result_text" TEXT,
  "actions" JSONB,
  "metadata" JSONB,
  "created_at" TIMESTAMP DEFAULT NOW() NOT NULL,
  "updated_at" TIMESTAMP DEFAULT NOW() NOT NULL
);

-- Add new notification types to notifications table (alter enum check)
-- Note: PostgreSQL doesn't support altering check constraints easily,
-- so we drop and recreate if needed. In this case, we're using text type
-- so we just need to ensure the application handles the new types.

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS "idx_fraud_checks_user_id" ON "fraud_checks"("user_id");
CREATE INDEX IF NOT EXISTS "idx_fraud_checks_created_at" ON "fraud_checks"("created_at");
CREATE INDEX IF NOT EXISTS "idx_fraud_checks_risk" ON "fraud_checks"("risk");
CREATE INDEX IF NOT EXISTS "idx_verification_jobs_user_id" ON "verification_jobs"("user_id");
CREATE INDEX IF NOT EXISTS "idx_verification_jobs_job_id" ON "verification_jobs"("job_id");
CREATE INDEX IF NOT EXISTS "idx_verification_jobs_status" ON "verification_jobs"("status");
