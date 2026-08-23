-- ==============================================================================
-- PROMPT 08 MIGRATION: WALLET ENGINE, BALANCE, IMMUTABLE LEDGER, DOUBLE-ENTRY,
-- DEPOSIT, WITHDRAWAL, HOLD, ADJUSTMENT, CASHBACK, COMMISSION, LIMITS & RECONCILIATION
-- ==============================================================================

-- 1. ENUMS
DO $$ BEGIN
  CREATE TYPE wallet_status_enum AS ENUM ('ACTIVE', 'INACTIVE', 'LOCKED', 'SUSPENDED', 'CLOSED');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE ledger_direction_enum AS ENUM ('CREDIT', 'DEBIT');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE ledger_tx_type_enum AS ENUM (
    'DEPOSIT', 'WITHDRAWAL', 'PAYMENT', 'REFUND', 'REVERSAL',
    'ADJUSTMENT', 'CASHBACK', 'COMMISSION', 'FEE', 'HOLD', 'RELEASE', 'TRANSFER'
  );
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE ledger_status_enum AS ENUM ('PENDING', 'POSTED', 'REVERSED', 'FAILED', 'CANCELLED');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE deposit_status_enum AS ENUM (
    'INITIATED', 'PENDING', 'PROCESSING', 'SUCCESS', 'FAILED', 'EXPIRED', 'CANCELLED', 'REFUNDED'
  );
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE withdrawal_status_enum AS ENUM (
    'REQUESTED', 'PENDING', 'PROCESSING', 'SUCCESS', 'FAILED', 'REJECTED', 'CANCELLED', 'REFUNDED'
  );
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE hold_status_enum AS ENUM ('ACTIVE', 'RELEASED', 'CAPTURED', 'EXPIRED', 'CANCELLED');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE adjustment_status_enum AS ENUM ('REQUESTED', 'APPROVED', 'REJECTED', 'POSTED', 'REVERSED');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE cashback_status_enum AS ENUM ('PENDING', 'APPROVED', 'POSTED', 'REJECTED', 'EXPIRED', 'REVERSED');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE commission_status_enum AS ENUM ('PENDING', 'APPROVED', 'POSTED', 'REJECTED', 'REVERSED');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE financial_account_type_enum AS ENUM ('ASSET', 'LIABILITY', 'EQUITY', 'REVENUE', 'EXPENSE');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- 2. FINANCIAL ACCOUNTS (CHART OF ACCOUNTS FOR DOUBLE-ENTRY FOUNDATION)
CREATE TABLE IF NOT EXISTS public.financial_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE, -- USER_WALLET, PLATFORM_REVENUE, PROVIDER_PAYABLE, COMMISSION_POOL, CASHBACK_POOL, FEES, SUSPENSE
  name TEXT NOT NULL,
  account_type financial_account_type_enum NOT NULL,
  currency TEXT NOT NULL DEFAULT 'IDR',
  balance NUMERIC(20, 0) NOT NULL DEFAULT 0,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Seed Default Chart of Accounts if not exists
INSERT INTO public.financial_accounts (code, name, account_type, currency, description)
VALUES
  ('USER_WALLETS', 'Liabilitas Dana Nasabah & Mitra', 'LIABILITY', 'IDR', 'Total saldo mengendap user di platform'),
  ('PLATFORM_REVENUE', 'Pendapatan Fee Platform SmartPay', 'REVENUE', 'IDR', 'Total fee & margin keuntungan platform'),
  ('PROVIDER_PAYABLE', 'Utang Kliring & Settlement Provider Biller', 'LIABILITY', 'IDR', 'Kewajiban bayar ke biller/aggregator'),
  ('COMMISSION_POOL', 'Alokasi Beban Komisi Reseller & Agen', 'EXPENSE', 'IDR', 'Alokasi pengeluaran komisi berjenjang'),
  ('CASHBACK_POOL', 'Beban Promosi & Loyalty Cashback', 'EXPENSE', 'IDR', 'Alokasi loyalty cashback pengguna'),
  ('FEES_GATEWAY', 'Pendapatan Merchant MDR & Convenience Fee', 'REVENUE', 'IDR', 'Pendapatan biaya transaksi payment gateway'),
  ('SUSPENSE_HOLD', 'Rekening Penampungan Transaksi Dalam Proses (Escrow/Hold)', 'LIABILITY', 'IDR', 'Dana tertahan untuk settlement & hold')
ON CONFLICT (code) DO NOTHING;

-- 3. WALLETS TABLE (PROJECTED / MATERIALIZED CASH BALANCE, LEDGER IS SOURCE OF TRUTH)
CREATE TABLE IF NOT EXISTS public.wallets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  currency TEXT NOT NULL DEFAULT 'IDR',
  status wallet_status_enum NOT NULL DEFAULT 'ACTIVE',
  available_balance NUMERIC(20, 0) NOT NULL DEFAULT 0 CHECK (available_balance >= 0),
  pending_balance NUMERIC(20, 0) NOT NULL DEFAULT 0 CHECK (pending_balance >= 0),
  hold_balance NUMERIC(20, 0) NOT NULL DEFAULT 0 CHECK (hold_balance >= 0),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT uq_wallet_user_currency UNIQUE (user_id, currency)
);

CREATE INDEX IF NOT EXISTS idx_wallets_user_id ON public.wallets(user_id);
CREATE INDEX IF NOT EXISTS idx_wallets_status ON public.wallets(status);

-- 4. LEDGER TRANSACTIONS (IMMUTABLE TRANSACTION HEADER WITH IDEMPOTENCY)
CREATE TABLE IF NOT EXISTS public.ledger_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  transaction_type ledger_tx_type_enum NOT NULL,
  reference_type TEXT NOT NULL,
  reference_id TEXT NOT NULL,
  currency TEXT NOT NULL DEFAULT 'IDR',
  amount NUMERIC(20, 0) NOT NULL CHECK (amount > 0),
  status ledger_status_enum NOT NULL DEFAULT 'POSTED',
  idempotency_key TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL,
  metadata JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_ledger_tx_idempotency ON public.ledger_transactions(idempotency_key);
CREATE INDEX IF NOT EXISTS idx_ledger_tx_reference ON public.ledger_transactions(reference_type, reference_id);
CREATE INDEX IF NOT EXISTS idx_ledger_tx_created ON public.ledger_transactions(created_at DESC);

-- 5. WALLET LEDGER ENTRIES (IMMUTABLE DOUBLE-ENTRY LINE ITEMS)
CREATE TABLE IF NOT EXISTS public.wallet_ledger_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wallet_id UUID NOT NULL REFERENCES public.wallets(id) ON DELETE RESTRICT,
  account_id UUID REFERENCES public.financial_accounts(id),
  transaction_id UUID REFERENCES public.ledger_transactions(id) ON DELETE RESTRICT,
  entry_type ledger_tx_type_enum NOT NULL,
  direction ledger_direction_enum NOT NULL, -- CREDIT or DEBIT
  amount NUMERIC(20, 0) NOT NULL CHECK (amount > 0),
  currency TEXT NOT NULL DEFAULT 'IDR',
  balance_before NUMERIC(20, 0) NOT NULL,
  balance_after NUMERIC(20, 0) NOT NULL,
  reference_type TEXT NOT NULL,
  reference_id TEXT NOT NULL,
  description TEXT NOT NULL,
  metadata JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ledger_entries_wallet ON public.wallet_ledger_entries(wallet_id);
CREATE INDEX IF NOT EXISTS idx_ledger_entries_tx ON public.wallet_ledger_entries(transaction_id);
CREATE INDEX IF NOT EXISTS idx_ledger_entries_created ON public.wallet_ledger_entries(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ledger_entries_reference ON public.wallet_ledger_entries(reference_type, reference_id);

-- TRIGGER FOR IMMUTABLE LEDGER ENTRIES
CREATE OR REPLACE FUNCTION prevent_ledger_mutation()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'FINANCIAL INTEGRITY VIOLATION: Ledger records are strictly immutable and cannot be modified or deleted. Create a reversal or adjustment entry instead.';
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_prevent_ledger_update ON public.wallet_ledger_entries;
CREATE TRIGGER trg_prevent_ledger_update
BEFORE UPDATE OR DELETE ON public.wallet_ledger_entries
FOR EACH ROW EXECUTE FUNCTION prevent_ledger_mutation();

-- 6. WALLET DEPOSITS
CREATE TABLE IF NOT EXISTS public.wallet_deposits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wallet_id UUID NOT NULL REFERENCES public.wallets(id) ON DELETE RESTRICT,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  amount NUMERIC(20, 0) NOT NULL CHECK (amount > 0),
  fee NUMERIC(20, 0) NOT NULL DEFAULT 0,
  net_amount NUMERIC(20, 0) NOT NULL CHECK (net_amount > 0),
  currency TEXT NOT NULL DEFAULT 'IDR',
  payment_method TEXT NOT NULL, -- QRIS, VA_BCA, VA_MANDIRI, VA_BRI, EWALLET
  payment_reference TEXT NOT NULL UNIQUE,
  external_reference TEXT,
  status deposit_status_enum NOT NULL DEFAULT 'INITIATED',
  idempotency_key TEXT NOT NULL UNIQUE,
  expired_at TIMESTAMPTZ NOT NULL,
  completed_at TIMESTAMPTZ,
  metadata JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_deposits_wallet ON public.wallet_deposits(wallet_id);
CREATE INDEX IF NOT EXISTS idx_deposits_status ON public.wallet_deposits(status);
CREATE INDEX IF NOT EXISTS idx_deposits_payment_ref ON public.wallet_deposits(payment_reference);

-- 7. WALLET WITHDRAWALS
CREATE TABLE IF NOT EXISTS public.wallet_withdrawals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wallet_id UUID NOT NULL REFERENCES public.wallets(id) ON DELETE RESTRICT,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  amount NUMERIC(20, 0) NOT NULL CHECK (amount > 0),
  fee NUMERIC(20, 0) NOT NULL DEFAULT 0,
  net_amount NUMERIC(20, 0) NOT NULL CHECK (net_amount > 0),
  currency TEXT NOT NULL DEFAULT 'IDR',
  destination_type TEXT NOT NULL DEFAULT 'BANK_ACCOUNT',
  destination_bank TEXT NOT NULL,
  destination_account TEXT NOT NULL,
  destination_name TEXT NOT NULL,
  status withdrawal_status_enum NOT NULL DEFAULT 'REQUESTED',
  idempotency_key TEXT NOT NULL UNIQUE,
  hold_id UUID,
  failure_reason TEXT,
  risk_score INT DEFAULT 0,
  reviewer_id UUID REFERENCES auth.users(id),
  reviewer_notes TEXT,
  requested_at TIMESTAMPTZ DEFAULT NOW(),
  processed_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  failed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_withdrawals_wallet ON public.wallet_withdrawals(wallet_id);
CREATE INDEX IF NOT EXISTS idx_withdrawals_status ON public.wallet_withdrawals(status);

-- 8. WALLET HOLDS (ESCROW & SETTLEMENT LOCKS)
CREATE TABLE IF NOT EXISTS public.wallet_holds (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wallet_id UUID NOT NULL REFERENCES public.wallets(id) ON DELETE RESTRICT,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  amount NUMERIC(20, 0) NOT NULL CHECK (amount > 0),
  currency TEXT NOT NULL DEFAULT 'IDR',
  reference_type TEXT NOT NULL,
  reference_id TEXT NOT NULL,
  status hold_status_enum NOT NULL DEFAULT 'ACTIVE',
  idempotency_key TEXT NOT NULL UNIQUE,
  description TEXT,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  released_at TIMESTAMPTZ,
  captured_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_holds_wallet ON public.wallet_holds(wallet_id);
CREATE INDEX IF NOT EXISTS idx_holds_status ON public.wallet_holds(status);

-- 9. WALLET ADJUSTMENTS (MAKER-CHECKER WORKFLOW)
CREATE TABLE IF NOT EXISTS public.wallet_adjustments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wallet_id UUID NOT NULL REFERENCES public.wallets(id) ON DELETE RESTRICT,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  amount NUMERIC(20, 0) NOT NULL CHECK (amount > 0),
  direction ledger_direction_enum NOT NULL,
  reason_code TEXT NOT NULL,
  reason TEXT NOT NULL,
  reference_id TEXT NOT NULL,
  maker_user_id UUID NOT NULL REFERENCES auth.users(id),
  maker_name TEXT NOT NULL,
  checker_user_id UUID REFERENCES auth.users(id),
  checker_name TEXT,
  checker_notes TEXT,
  status adjustment_status_enum NOT NULL DEFAULT 'REQUESTED',
  idempotency_key TEXT NOT NULL UNIQUE,
  ledger_transaction_id UUID REFERENCES public.ledger_transactions(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  reviewed_at TIMESTAMPTZ,
  posted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_adjustments_wallet ON public.wallet_adjustments(wallet_id);
CREATE INDEX IF NOT EXISTS idx_adjustments_status ON public.wallet_adjustments(status);

-- 10. CASHBACK RULES & TRANSACTIONS
CREATE TABLE IF NOT EXISTS public.cashback_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  code TEXT NOT NULL UNIQUE,
  percentage NUMERIC(5, 2) DEFAULT 0,
  fixed_amount NUMERIC(20, 0) DEFAULT 0,
  maximum_cashback NUMERIC(20, 0) NOT NULL,
  minimum_transaction NUMERIC(20, 0) NOT NULL DEFAULT 0,
  daily_limit NUMERIC(20, 0),
  monthly_limit NUMERIC(20, 0),
  campaign_limit NUMERIC(20, 0),
  start_at TIMESTAMPTZ NOT NULL,
  end_at TIMESTAMPTZ NOT NULL,
  eligible_products TEXT[],
  eligible_user_roles TEXT[],
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.cashback_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  wallet_id UUID NOT NULL REFERENCES public.wallets(id) ON DELETE RESTRICT,
  transaction_id UUID NOT NULL REFERENCES public.ledger_transactions(id) ON DELETE RESTRICT,
  rule_id UUID REFERENCES public.cashback_rules(id),
  gross_amount NUMERIC(20, 0) NOT NULL,
  cashback_amount NUMERIC(20, 0) NOT NULL CHECK (cashback_amount > 0),
  status cashback_status_enum NOT NULL DEFAULT 'POSTED',
  idempotency_key TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  posted_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_cashback_user ON public.cashback_transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_cashback_tx ON public.cashback_transactions(transaction_id);

-- 11. COMMISSION RULES & TRANSACTIONS (TIERED / MULTI-ROLE FOR RESELLERS & AGENTS)
CREATE TABLE IF NOT EXISTS public.commission_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  code TEXT NOT NULL UNIQUE,
  calculation_type TEXT NOT NULL DEFAULT 'PERCENTAGE', -- PERCENTAGE, FIXED, TIERED
  base_percentage NUMERIC(5, 2) DEFAULT 0,
  fixed_amount NUMERIC(20, 0) DEFAULT 0,
  tiers JSONB, -- e.g. [{"tier": 1, "minVolume": 0, "maxVolume": 10000000, "rate": 1.5}, {"tier": 2, "minVolume": 10000000, "maxVolume": 50000000, "rate": 2.0}, {"tier": 3, "minVolume": 50000000, "maxVolume": 999999999, "rate": 2.5}]
  eligible_role TEXT NOT NULL DEFAULT 'RESELLER',
  product_id TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.commission_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  wallet_id UUID NOT NULL REFERENCES public.wallets(id) ON DELETE RESTRICT,
  transaction_id UUID NOT NULL REFERENCES public.ledger_transactions(id) ON DELETE RESTRICT,
  rule_id UUID REFERENCES public.commission_rules(id),
  base_amount NUMERIC(20, 0) NOT NULL,
  commission_amount NUMERIC(20, 0) NOT NULL CHECK (commission_amount > 0),
  tier_applied INT DEFAULT 1,
  status commission_status_enum NOT NULL DEFAULT 'POSTED',
  idempotency_key TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  posted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_commission_user ON public.commission_transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_commission_tx ON public.commission_transactions(transaction_id);

-- 12. WALLET LIMITS (DYNAMIC ROLE-BASED CONSTRAINTS)
CREATE TABLE IF NOT EXISTS public.wallet_limits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  role TEXT NOT NULL UNIQUE,
  minimum_deposit NUMERIC(20, 0) NOT NULL DEFAULT 10000,
  maximum_deposit NUMERIC(20, 0) NOT NULL DEFAULT 10000000,
  minimum_withdrawal NUMERIC(20, 0) NOT NULL DEFAULT 50000,
  maximum_withdrawal NUMERIC(20, 0) NOT NULL DEFAULT 25000000,
  daily_withdrawal_limit NUMERIC(20, 0) NOT NULL DEFAULT 50000000,
  monthly_withdrawal_limit NUMERIC(20, 0) NOT NULL DEFAULT 500000000,
  daily_transaction_limit NUMERIC(20, 0) NOT NULL DEFAULT 100000000,
  single_transaction_limit NUMERIC(20, 0) NOT NULL DEFAULT 20000000,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

INSERT INTO public.wallet_limits (role, minimum_deposit, maximum_deposit, minimum_withdrawal, maximum_withdrawal, daily_withdrawal_limit, monthly_withdrawal_limit)
VALUES
  ('CUSTOMER', 10000, 10000000, 50000, 10000000, 25000000, 100000000),
  ('AGENT', 25000, 50000000, 50000, 50000000, 100000000, 500000000),
  ('RESELLER', 50000, 100000000, 50000, 100000000, 200000000, 1000000000),
  ('MERCHANT', 100000, 500000000, 100000, 500000000, 500000000, 2500000000)
ON CONFLICT (role) DO NOTHING;

-- 13. RECONCILIATION LOGS (AUDIT OF LEDGER INTEGRITY VS MATERIALIZED BALANCES)
CREATE TABLE IF NOT EXISTS public.reconciliation_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wallet_id UUID NOT NULL REFERENCES public.wallets(id) ON DELETE CASCADE,
  ledger_balance NUMERIC(20, 0) NOT NULL,
  materialized_balance NUMERIC(20, 0) NOT NULL,
  difference NUMERIC(20, 0) NOT NULL,
  status TEXT NOT NULL, -- MATCH, MISMATCH, RESOLVED
  notes TEXT,
  checked_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_reconciliation_wallet ON public.reconciliation_logs(wallet_id);
CREATE INDEX IF NOT EXISTS idx_reconciliation_status ON public.reconciliation_logs(status);

-- ==============================================================================
-- ROW-LEVEL SECURITY (RLS) POLICIES
-- ==============================================================================
ALTER TABLE public.financial_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wallets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ledger_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wallet_ledger_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wallet_deposits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wallet_withdrawals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wallet_holds ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wallet_adjustments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cashback_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.commission_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reconciliation_logs ENABLE ROW LEVEL SECURITY;

-- 1. Wallets: Users can read own wallet; Finance/Admin can read all
CREATE POLICY "wallets_select_own" ON public.wallets
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "wallets_admin_select" ON public.wallets
  FOR SELECT USING (public.has_permission('wallet.read') OR public.has_permission('wallet.read_all'));

-- 2. Ledger Entries: Users can read own entries; Finance/Auditor can read all
CREATE POLICY "ledger_entries_select_own" ON public.wallet_ledger_entries
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.wallets WHERE wallets.id = wallet_ledger_entries.wallet_id AND wallets.user_id = auth.uid())
  );

CREATE POLICY "ledger_entries_admin_select" ON public.wallet_ledger_entries
  FOR SELECT USING (public.has_permission('ledger.read') OR public.has_permission('audit.read'));

-- 3. Deposits & Withdrawals: Users can read/create own; Finance can review/update
CREATE POLICY "deposits_select_own" ON public.wallet_deposits
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "deposits_admin_select" ON public.wallet_deposits
  FOR SELECT USING (public.has_permission('wallet.deposit.review') OR public.has_permission('wallet.read'));

CREATE POLICY "withdrawals_select_own" ON public.wallet_withdrawals
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "withdrawals_admin_select" ON public.wallet_withdrawals
  FOR SELECT USING (public.has_permission('wallet.withdrawal.review') OR public.has_permission('wallet.read'));
