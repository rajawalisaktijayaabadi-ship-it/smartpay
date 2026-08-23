-- ==============================================================================
-- PROMPT 09 MIGRATION: DOUBLE-ENTRY LEDGER ENGINE & ACCOUNTING CORE
-- ==============================================================================
-- Principle: TOTAL DEBIT = TOTAL CREDIT.
-- Immutable source of truth for all financial transactions in SmartPay.
-- ==============================================================================

-- 1. ENUMS
DO $$ BEGIN
  CREATE TYPE financial_account_type_enum AS ENUM ('ASSET', 'LIABILITY', 'EQUITY', 'REVENUE', 'EXPENSE');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE financial_account_status_enum AS ENUM ('ACTIVE', 'INACTIVE', 'LOCKED', 'CLOSED');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE financial_owner_type_enum AS ENUM ('SYSTEM', 'WALLET', 'USER', 'MERCHANT', 'PROVIDER');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE journal_type_enum AS ENUM (
    'DEPOSIT', 'WITHDRAWAL', 'PAYMENT', 'REFUND', 'TRANSFER',
    'COMMISSION', 'CASHBACK', 'FEE', 'ADJUSTMENT', 'REVERSAL', 'SETTLEMENT', 'RECONCILIATION'
  );
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE journal_status_enum AS ENUM ('DRAFT', 'PENDING', 'POSTED', 'REVERSED', 'VOID', 'FAILED');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE double_entry_type_enum AS ENUM ('DEBIT', 'CREDIT');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE accounting_period_status_enum AS ENUM ('OPEN', 'CLOSING', 'CLOSED');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- 2. FINANCIAL ACCOUNTS (Chart of Accounts)
CREATE TABLE IF NOT EXISTS financial_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_code VARCHAR(64) UNIQUE NOT NULL,
  account_name VARCHAR(255) NOT NULL,
  account_type financial_account_type_enum NOT NULL,
  owner_type financial_owner_type_enum NOT NULL DEFAULT 'SYSTEM',
  owner_id VARCHAR(128),
  currency VARCHAR(3) NOT NULL DEFAULT 'IDR',
  status financial_account_status_enum NOT NULL DEFAULT 'ACTIVE',
  parent_account_id UUID REFERENCES financial_accounts(id) ON DELETE SET NULL,
  balance BIGINT NOT NULL DEFAULT 0,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_fin_accounts_code ON financial_accounts(account_code);
CREATE INDEX IF NOT EXISTS idx_fin_accounts_type ON financial_accounts(account_type);
CREATE INDEX IF NOT EXISTS idx_fin_accounts_owner ON financial_accounts(owner_type, owner_id);

-- 3. MATERIALIZED ACCOUNT BALANCES
CREATE TABLE IF NOT EXISTS account_balances (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  financial_account_id UUID NOT NULL REFERENCES financial_accounts(id) ON DELETE CASCADE UNIQUE,
  currency VARCHAR(3) NOT NULL DEFAULT 'IDR',
  balance BIGINT NOT NULL DEFAULT 0,
  last_ledger_entry_id UUID,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. ACCOUNTING PERIODS
CREATE TABLE IF NOT EXISTS accounting_periods (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  period_name VARCHAR(64) NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  status accounting_period_status_enum NOT NULL DEFAULT 'OPEN',
  closed_at TIMESTAMPTZ,
  closed_by VARCHAR(128),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. JOURNALS
CREATE TABLE IF NOT EXISTS journals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  journal_number VARCHAR(64) UNIQUE NOT NULL,
  journal_type journal_type_enum NOT NULL,
  reference_type VARCHAR(64) NOT NULL,
  reference_id VARCHAR(128) NOT NULL,
  description TEXT NOT NULL,
  currency VARCHAR(3) NOT NULL DEFAULT 'IDR',
  status journal_status_enum NOT NULL DEFAULT 'DRAFT',
  idempotency_key VARCHAR(128) UNIQUE NOT NULL,
  created_by VARCHAR(128) NOT NULL,
  posted_at TIMESTAMPTZ,
  reversed_at TIMESTAMPTZ,
  original_journal_id UUID REFERENCES journals(id) ON DELETE SET NULL,
  reversal_journal_id UUID REFERENCES journals(id) ON DELETE SET NULL,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_journals_num ON journals(journal_number);
CREATE INDEX IF NOT EXISTS idx_journals_idem ON journals(idempotency_key);
CREATE INDEX IF NOT EXISTS idx_journals_ref ON journals(reference_type, reference_id);
CREATE INDEX IF NOT EXISTS idx_journals_status ON journals(status);
CREATE INDEX IF NOT EXISTS idx_journals_created ON journals(created_at DESC);

-- 6. LEDGER TRANSACTIONS
CREATE TABLE IF NOT EXISTS ledger_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  journal_id UUID NOT NULL REFERENCES journals(id) ON DELETE CASCADE,
  transaction_number VARCHAR(64) UNIQUE NOT NULL,
  transaction_type journal_type_enum NOT NULL,
  reference_type VARCHAR(64) NOT NULL,
  reference_id VARCHAR(128) NOT NULL,
  currency VARCHAR(3) NOT NULL DEFAULT 'IDR',
  total_amount BIGINT NOT NULL CHECK (total_amount >= 0),
  status journal_status_enum NOT NULL DEFAULT 'POSTED',
  idempotency_key VARCHAR(128) UNIQUE NOT NULL,
  posted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ltx_num ON ledger_transactions(transaction_number);
CREATE INDEX IF NOT EXISTS idx_ltx_journal ON ledger_transactions(journal_id);
CREATE INDEX IF NOT EXISTS idx_ltx_idem ON ledger_transactions(idempotency_key);

-- 7. IMMUTABLE LEDGER ENTRIES (Double-Entry Line Items)
CREATE TABLE IF NOT EXISTS ledger_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ledger_transaction_id UUID NOT NULL REFERENCES ledger_transactions(id) ON DELETE CASCADE,
  journal_id UUID REFERENCES journals(id) ON DELETE SET NULL,
  financial_account_id UUID NOT NULL REFERENCES financial_accounts(id),
  entry_type double_entry_type_enum NOT NULL,
  amount BIGINT NOT NULL CHECK (amount > 0),
  currency VARCHAR(3) NOT NULL DEFAULT 'IDR',
  sequence INT NOT NULL DEFAULT 1,
  balance_before BIGINT NOT NULL DEFAULT 0,
  balance_after BIGINT NOT NULL DEFAULT 0,
  description TEXT NOT NULL,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_le_tx ON ledger_entries(ledger_transaction_id);
CREATE INDEX IF NOT EXISTS idx_le_account ON ledger_entries(financial_account_id);
CREATE INDEX IF NOT EXISTS idx_le_created ON ledger_entries(created_at DESC);

-- 8. LEDGER ADJUSTMENTS (Maker-Checker Workflow)
CREATE TABLE IF NOT EXISTS ledger_adjustments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  adjustment_number VARCHAR(64) UNIQUE NOT NULL,
  source_account_id UUID NOT NULL REFERENCES financial_accounts(id),
  target_account_id UUID NOT NULL REFERENCES financial_accounts(id),
  amount BIGINT NOT NULL CHECK (amount > 0),
  currency VARCHAR(3) NOT NULL DEFAULT 'IDR',
  reason_code VARCHAR(64) NOT NULL,
  reason TEXT NOT NULL,
  reference_id VARCHAR(128),
  maker_user_id VARCHAR(128) NOT NULL,
  checker_user_id VARCHAR(128),
  status VARCHAR(32) NOT NULL DEFAULT 'REQUESTED',
  journal_id UUID REFERENCES journals(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  approved_at TIMESTAMPTZ
);

-- 9. IMMUTABILITY TRIGGER (Strict Financial Integrity)
CREATE OR REPLACE FUNCTION enforce_ledger_immutability()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    RAISE EXCEPTION 'IMMUTABLE_LEDGER_VIOLATION: Posted ledger entries cannot be updated. Use a reversal or adjustment journal.'
      USING ERRCODE = '23505';
  ELSIF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'IMMUTABLE_LEDGER_VIOLATION: Posted ledger entries cannot be deleted. Financial history is permanent.'
      USING ERRCODE = '23505';
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_immutable_ledger_entries ON ledger_entries;
CREATE TRIGGER trg_immutable_ledger_entries
BEFORE UPDATE OR DELETE ON ledger_entries
FOR EACH ROW EXECUTE FUNCTION enforce_ledger_immutability();

-- 10. SEED DEFAULT SYSTEM ACCOUNTS (Chart of Accounts)
INSERT INTO financial_accounts (account_code, account_name, account_type, owner_type, currency, description)
VALUES
  ('1000', 'Cash on Hand (Vault / Operational)', 'ASSET', 'SYSTEM', 'IDR', 'Physical & petty cash operational pool'),
  ('1100', 'Bank Settlement Account', 'ASSET', 'SYSTEM', 'IDR', 'Direct bank settlement & liquidity holding account'),
  ('1200', 'Payment Gateway Clearing Account', 'ASSET', 'SYSTEM', 'IDR', 'In-transit deposits and incoming clearing pool'),
  ('2000', 'Master User Wallets Liability', 'LIABILITY', 'SYSTEM', 'IDR', 'Aggregate customer and merchant stored balances'),
  ('2100', 'Provider Payable Account', 'LIABILITY', 'SYSTEM', 'IDR', 'Payables to PPOB and telco service providers'),
  ('2200', 'Merchant Settlement Payable', 'LIABILITY', 'SYSTEM', 'IDR', 'Pending payout obligations to payment merchants'),
  ('2300', 'Commission Payable Pool', 'LIABILITY', 'SYSTEM', 'IDR', 'Accrued reseller and partner affiliate commissions'),
  ('2400', 'Refund Payable Pool', 'LIABILITY', 'SYSTEM', 'IDR', 'Reserved funds for customer disputed refunds'),
  ('3000', 'Retained Earnings & Reserves', 'EQUITY', 'SYSTEM', 'IDR', 'Platform retained capital and equity surplus'),
  ('4000', 'Platform Gross Revenue', 'REVENUE', 'SYSTEM', 'IDR', 'Core processing and gateway service markup revenue'),
  ('4100', 'Transaction Fee Revenue', 'REVENUE', 'SYSTEM', 'IDR', 'Customer processing fees and convenience surcharges'),
  ('5000', 'Cashback Marketing Expense', 'EXPENSE', 'SYSTEM', 'IDR', 'Platform loyalty and promo cashback disbursements'),
  ('5100', 'Reseller Commission Expense', 'EXPENSE', 'SYSTEM', 'IDR', 'Disbursed multi-tier reseller commissions'),
  ('9999', 'Suspense & Reconciliation Clearing', 'ASSET', 'SYSTEM', 'IDR', 'Temporary holding account for reconciliation discrepancies')
ON CONFLICT (account_code) DO NOTHING;

-- Initial Active Accounting Period
INSERT INTO accounting_periods (period_name, start_date, end_date, status)
VALUES ('FY2026-Q3-Active', '2026-07-01', '2026-09-30', 'OPEN')
ON CONFLICT DO NOTHING;

-- 11. SUPABASE RLS POLICIES
ALTER TABLE financial_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE account_balances ENABLE ROW LEVEL SECURITY;
ALTER TABLE journals ENABLE ROW LEVEL SECURITY;
ALTER TABLE ledger_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE ledger_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE ledger_adjustments ENABLE ROW LEVEL SECURITY;
ALTER TABLE accounting_periods ENABLE ROW LEVEL SECURITY;

-- Customers can view their own financial account and ledger entries
CREATE POLICY "customer_own_fin_account" ON financial_accounts
  FOR SELECT USING (
    owner_type = 'WALLET' AND owner_id IN (
      SELECT id::text FROM wallets WHERE user_id = auth.uid()::text
    )
  );

CREATE POLICY "customer_own_ledger_entries" ON ledger_entries
  FOR SELECT USING (
    financial_account_id IN (
      SELECT id FROM financial_accounts WHERE owner_type = 'WALLET' AND owner_id IN (
        SELECT id::text FROM wallets WHERE user_id = auth.uid()::text
      )
    )
  );

-- Finance / Admin full read access
CREATE POLICY "finance_full_read_fin_accounts" ON financial_accounts
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid()::text AND role IN ('SUPER_ADMIN', 'FINANCE', 'AUDITOR'))
  );

CREATE POLICY "finance_full_read_journals" ON journals
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid()::text AND role IN ('SUPER_ADMIN', 'FINANCE', 'AUDITOR'))
  );

CREATE POLICY "finance_full_read_ledger_entries" ON ledger_entries
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid()::text AND role IN ('SUPER_ADMIN', 'FINANCE', 'AUDITOR'))
  );
