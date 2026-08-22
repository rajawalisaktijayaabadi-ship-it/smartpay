-- ============================================================================
-- 0008_wallets_and_ledger.sql
-- Financial Engine: Wallets, Double-Entry Immutable Ledger & Integrity Constraints
-- ============================================================================

-- Wallets Table (Snapshot Balance Cache backed by Ledger)
CREATE TABLE IF NOT EXISTS public.wallets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_type VARCHAR(50) NOT NULL, -- user, merchant, reseller, agent, platform
  owner_id UUID NOT NULL, -- references profile/merchant/reseller/agent
  currency VARCHAR(3) NOT NULL DEFAULT 'IDR',
  available_balance NUMERIC(18, 4) NOT NULL DEFAULT 0.0000,
  pending_balance NUMERIC(18, 4) NOT NULL DEFAULT 0.0000,
  hold_balance NUMERIC(18, 4) NOT NULL DEFAULT 0.0000,
  status VARCHAR(30) NOT NULL DEFAULT 'active', -- active, frozen, closed
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_wallet_available_non_negative CHECK (available_balance >= 0),
  CONSTRAINT chk_wallet_pending_non_negative CHECK (pending_balance >= 0),
  CONSTRAINT chk_wallet_hold_non_negative CHECK (hold_balance >= 0),
  CONSTRAINT uq_wallet_owner UNIQUE (owner_type, owner_id, currency)
);

-- Ledger Accounts (Double-Entry Chart of Accounts)
CREATE TABLE IF NOT EXISTS public.ledger_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wallet_id UUID REFERENCES public.wallets(id) ON DELETE RESTRICT,
  account_code VARCHAR(50) NOT NULL UNIQUE,
  account_type VARCHAR(50) NOT NULL, -- ASSET, LIABILITY, EQUITY, REVENUE, EXPENSE
  name VARCHAR(100) NOT NULL,
  currency VARCHAR(3) NOT NULL DEFAULT 'IDR',
  status VARCHAR(30) NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Ledger Transactions (Journal Headers)
CREATE TABLE IF NOT EXISTS public.ledger_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  transaction_number VARCHAR(100) NOT NULL UNIQUE,
  reference_type VARCHAR(50) NOT NULL, -- deposit, ppob_purchase, payment_gateway, refund, commission, settlement
  reference_id VARCHAR(100) NOT NULL,
  description TEXT NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'posted', -- pending, posted, voided
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Ledger Entries (Double-Entry Line Items: Immutable Debit & Credit)
CREATE TABLE IF NOT EXISTS public.ledger_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ledger_transaction_id UUID NOT NULL REFERENCES public.ledger_transactions(id) ON DELETE RESTRICT,
  ledger_account_id UUID NOT NULL REFERENCES public.ledger_accounts(id) ON DELETE RESTRICT,
  entry_type public.ledger_entry_type NOT NULL,
  amount NUMERIC(18, 4) NOT NULL,
  currency VARCHAR(3) NOT NULL DEFAULT 'IDR',
  balance_before NUMERIC(18, 4) NOT NULL,
  balance_after NUMERIC(18, 4) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_ledger_entry_amount_positive CHECK (amount > 0)
);

-- Financial Indexes
CREATE INDEX IF NOT EXISTS idx_wallets_owner ON public.wallets(owner_type, owner_id);
CREATE INDEX IF NOT EXISTS idx_wallets_status ON public.wallets(status);
CREATE INDEX IF NOT EXISTS idx_ledger_accounts_wallet ON public.ledger_accounts(wallet_id);
CREATE INDEX IF NOT EXISTS idx_ledger_trxs_ref ON public.ledger_transactions(reference_type, reference_id);
CREATE INDEX IF NOT EXISTS idx_ledger_trxs_created ON public.ledger_transactions(created_at);
CREATE INDEX IF NOT EXISTS idx_ledger_entries_trx ON public.ledger_entries(ledger_transaction_id);
CREATE INDEX IF NOT EXISTS idx_ledger_entries_account ON public.ledger_entries(ledger_account_id);
CREATE INDEX IF NOT EXISTS idx_ledger_entries_created ON public.ledger_entries(created_at);

CREATE TRIGGER trg_wallets_updated_at
BEFORE UPDATE ON public.wallets
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_ledger_accounts_updated_at
BEFORE UPDATE ON public.ledger_accounts
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
