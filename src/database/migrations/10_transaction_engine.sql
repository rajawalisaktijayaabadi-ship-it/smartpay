-- ============================================================================
-- PROMPT 10: TRANSACTION ENGINE & ORCHESTRATION SCHEMA
-- PostgreSQL & Supabase Database Migration
-- ============================================================================

-- 1. Create Enums
DO $$ BEGIN
    CREATE TYPE transaction_status AS ENUM (
        'INITIATED',
        'PENDING',
        'PROCESSING',
        'SUCCESS',
        'FAILED',
        'EXPIRED',
        'CANCELLED',
        'REFUNDED',
        'PARTIALLY_REFUNDED'
    );
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE transaction_type AS ENUM (
        'PPOB',
        'PAYMENT',
        'DEPOSIT',
        'WITHDRAWAL',
        'REFUND',
        'TRANSFER',
        'TICKET',
        'VOUCHER',
        'COMMISSION',
        'CASHBACK',
        'SETTLEMENT'
    );
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE service_type AS ENUM (
        'PULSA',
        'DATA',
        'PLN',
        'PDAM',
        'BPJS',
        'INTERNET',
        'TV',
        'MULTIFINANCE',
        'EWALLET',
        'GAME',
        'VOUCHER',
        'FLIGHT',
        'TRAIN',
        'PAYMENT',
        'DEPOSIT',
        'WITHDRAWAL',
        'TRANSFER',
        'SETTLEMENT'
    );
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- 2. Create Transactions Table
CREATE TABLE IF NOT EXISTS transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    transaction_id VARCHAR(64) UNIQUE NOT NULL, -- e.g. TRX-20260823-99882211
    order_id VARCHAR(64) NOT NULL,
    user_id VARCHAR(64) NOT NULL,
    merchant_id VARCHAR(64),
    reseller_id VARCHAR(64),
    agent_id VARCHAR(64),
    
    transaction_type transaction_type NOT NULL,
    service_type service_type NOT NULL,
    status transaction_status NOT NULL DEFAULT 'INITIATED',
    
    -- Financial Breakdown (in minor units / exact integer Rupiah)
    amount NUMERIC(16, 2) NOT NULL CHECK (amount >= 0),
    fee_amount NUMERIC(16, 2) NOT NULL DEFAULT 0 CHECK (fee_amount >= 0),
    discount_amount NUMERIC(16, 2) NOT NULL DEFAULT 0 CHECK (discount_amount >= 0),
    cashback_amount NUMERIC(16, 2) NOT NULL DEFAULT 0 CHECK (cashback_amount >= 0),
    commission_amount NUMERIC(16, 2) NOT NULL DEFAULT 0 CHECK (commission_amount >= 0),
    total_amount NUMERIC(16, 2) NOT NULL CHECK (total_amount >= 0),
    refunded_amount NUMERIC(16, 2) NOT NULL DEFAULT 0 CHECK (refunded_amount >= 0 AND refunded_amount <= amount),
    currency VARCHAR(3) NOT NULL DEFAULT 'IDR',
    
    -- Provider & Payment routing
    payment_method VARCHAR(64),
    payment_reference VARCHAR(128),
    provider_id VARCHAR(64),
    provider_reference VARCHAR(128),
    product_code VARCHAR(64),
    product_name VARCHAR(255),
    
    -- Customer Contact / Destination
    customer_phone VARCHAR(32),
    customer_email VARCHAR(128),
    customer_account_no VARCHAR(64),
    
    -- Idempotency & Retry
    idempotency_key VARCHAR(128),
    attempt_count INT NOT NULL DEFAULT 0 CHECK (attempt_count >= 0),
    max_attempts INT NOT NULL DEFAULT 3 CHECK (max_attempts >= 1),
    
    -- Lifecycle Timestamps
    expires_at TIMESTAMPTZ,
    processed_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    failed_at TIMESTAMPTZ,
    cancelled_at TIMESTAMPTZ,
    
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Idempotency Keys Table
CREATE TABLE IF NOT EXISTS idempotency_keys (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    key VARCHAR(128) NOT NULL,
    scope VARCHAR(64) NOT NULL DEFAULT 'TRANSACTION_CREATE',
    request_hash VARCHAR(128) NOT NULL,
    response_status INT NOT NULL,
    response_body JSONB NOT NULL,
    resource_type VARCHAR(64) NOT NULL DEFAULT 'TRANSACTION',
    resource_id VARCHAR(64) NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_idempotency_scope_key UNIQUE (scope, key)
);

-- 4. Transaction Attempts Table
CREATE TABLE IF NOT EXISTS transaction_attempts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    transaction_id VARCHAR(64) NOT NULL REFERENCES transactions(transaction_id) ON DELETE CASCADE,
    attempt_number INT NOT NULL CHECK (attempt_number >= 1),
    provider_id VARCHAR(64) NOT NULL,
    provider_reference VARCHAR(128),
    request_payload JSONB,
    response_payload JSONB,
    status transaction_status NOT NULL,
    started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at TIMESTAMPTZ,
    error_code VARCHAR(64),
    error_message TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_attempt_trx_num UNIQUE (transaction_id, attempt_number)
);

-- 5. Append-Only Transaction Logs Table
CREATE TABLE IF NOT EXISTS transaction_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    transaction_id VARCHAR(64) NOT NULL,
    event_type VARCHAR(64) NOT NULL,
    previous_status transaction_status,
    new_status transaction_status NOT NULL,
    message TEXT NOT NULL,
    source VARCHAR(64) NOT NULL,
    actor_type VARCHAR(32) NOT NULL, -- 'SYSTEM', 'USER', 'ADMIN', 'PROVIDER', 'WORKER', 'WEBHOOK'
    actor_id VARCHAR(64),
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Provider Webhook Ingestion Events Table
CREATE TABLE IF NOT EXISTS provider_webhook_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    provider_id VARCHAR(64) NOT NULL,
    event_id VARCHAR(128) NOT NULL,
    transaction_reference VARCHAR(128) NOT NULL,
    payload_hash VARCHAR(128) NOT NULL,
    payload JSONB NOT NULL,
    signature_valid BOOLEAN NOT NULL DEFAULT false,
    processed BOOLEAN NOT NULL DEFAULT false,
    processed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_provider_webhook_event UNIQUE (provider_id, event_id)
);

-- 7. High-Performance Indexes
CREATE INDEX IF NOT EXISTS idx_transactions_trx_id ON transactions (transaction_id);
CREATE INDEX IF NOT EXISTS idx_transactions_order_id ON transactions (order_id);
CREATE INDEX IF NOT EXISTS idx_transactions_user_id ON transactions (user_id);
CREATE INDEX IF NOT EXISTS idx_transactions_merchant_id ON transactions (merchant_id);
CREATE INDEX IF NOT EXISTS idx_transactions_reseller_id ON transactions (reseller_id);
CREATE INDEX IF NOT EXISTS idx_transactions_status ON transactions (status);
CREATE INDEX IF NOT EXISTS idx_transactions_provider_ref ON transactions (provider_reference);
CREATE INDEX IF NOT EXISTS idx_transactions_payment_ref ON transactions (payment_reference);
CREATE INDEX IF NOT EXISTS idx_transactions_idempotency ON transactions (idempotency_key);
CREATE INDEX IF NOT EXISTS idx_transactions_created_at ON transactions (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_transactions_status_created ON transactions (status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_idempotency_lookup ON idempotency_keys (scope, key, expires_at);
CREATE INDEX IF NOT EXISTS idx_attempts_trx_id ON transaction_attempts (transaction_id);
CREATE INDEX IF NOT EXISTS idx_logs_trx_id ON transaction_logs (transaction_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_webhooks_lookup ON provider_webhook_events (provider_id, event_id);

-- 8. Row Level Security (RLS)
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE idempotency_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE transaction_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE transaction_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE provider_webhook_events ENABLE ROW LEVEL SECURITY;

-- Customers can view their own transactions
CREATE POLICY rls_trx_customer_select ON transactions
    FOR SELECT TO authenticated
    USING (
        user_id = auth.uid()::text 
        OR merchant_id = auth.uid()::text
        OR reseller_id = auth.uid()::text
        OR EXISTS (
            SELECT 1 FROM user_roles ur 
            WHERE ur.user_id = auth.uid()::text 
            AND ur.role IN ('SUPER_ADMIN', 'ADMIN', 'AUDITOR', 'FINANCE', 'OPERATIONS')
        )
    );

-- Logs visible to authorized admins and auditors
CREATE POLICY rls_logs_admin_select ON transaction_logs
    FOR SELECT TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM user_roles ur 
            WHERE ur.user_id = auth.uid()::text 
            AND ur.role IN ('SUPER_ADMIN', 'ADMIN', 'AUDITOR', 'FINANCE', 'OPERATIONS')
        )
    );
