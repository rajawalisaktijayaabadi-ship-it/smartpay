-- ============================================================================
-- 0009_deposits_and_withdrawals.sql
-- Capital Top-Up Deposits, Bank Accounts & Withdrawal Pipelines
-- ============================================================================

-- Top-Up Deposits
CREATE TABLE IF NOT EXISTS public.deposits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deposit_number VARCHAR(100) NOT NULL UNIQUE,
  wallet_id UUID NOT NULL REFERENCES public.wallets(id) ON DELETE RESTRICT,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  merchant_id UUID REFERENCES public.merchants(id) ON DELETE RESTRICT,
  amount NUMERIC(18, 4) NOT NULL,
  fee NUMERIC(18, 4) NOT NULL DEFAULT 0.0000,
  unique_code INT NOT NULL DEFAULT 0,
  net_amount NUMERIC(18, 4) NOT NULL,
  currency VARCHAR(3) NOT NULL DEFAULT 'IDR',
  payment_method VARCHAR(50) NOT NULL, -- QRIS, VA_BCA, VA_MANDIRI, VA_BRI, ALFAMART, INDOMARET
  payment_reference VARCHAR(100),
  status public.payment_status NOT NULL DEFAULT 'created',
  expires_at TIMESTAMPTZ NOT NULL,
  completed_at TIMESTAMPTZ,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_deposit_amount_pos CHECK (amount > 0),
  CONSTRAINT chk_deposit_fee_nonneg CHECK (fee >= 0),
  CONSTRAINT chk_deposit_net_pos CHECK (net_amount > 0)
);

-- Settlement / Bank Accounts
CREATE TABLE IF NOT EXISTS public.settlement_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_type VARCHAR(50) NOT NULL, -- user, merchant, reseller
  owner_id UUID NOT NULL,
  bank_name VARCHAR(100) NOT NULL, -- BCA, MANDIRI, BNI, BRI, PERMATA, CIMB, JAGO
  bank_code VARCHAR(20) NOT NULL,
  account_name VARCHAR(255) NOT NULL,
  account_number_reference TEXT NOT NULL, -- Masked or encrypted reference
  is_verified BOOLEAN NOT NULL DEFAULT false,
  status VARCHAR(30) NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Fund Withdrawals / Payouts
CREATE TABLE IF NOT EXISTS public.withdrawals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  withdrawal_number VARCHAR(100) NOT NULL UNIQUE,
  wallet_id UUID NOT NULL REFERENCES public.wallets(id) ON DELETE RESTRICT,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  settlement_account_id UUID NOT NULL REFERENCES public.settlement_accounts(id) ON DELETE RESTRICT,
  amount NUMERIC(18, 4) NOT NULL,
  fee NUMERIC(18, 4) NOT NULL DEFAULT 0.0000,
  net_amount NUMERIC(18, 4) NOT NULL,
  currency VARCHAR(3) NOT NULL DEFAULT 'IDR',
  disbursement_reference VARCHAR(100),
  status public.settlement_status NOT NULL DEFAULT 'pending',
  completed_at TIMESTAMPTZ,
  failure_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_withdrawal_amount_pos CHECK (amount > 0)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_deposits_wallet ON public.deposits(wallet_id);
CREATE INDEX IF NOT EXISTS idx_deposits_user ON public.deposits(user_id);
CREATE INDEX IF NOT EXISTS idx_deposits_status ON public.deposits(status);
CREATE INDEX IF NOT EXISTS idx_settlement_accounts_owner ON public.settlement_accounts(owner_type, owner_id);
CREATE INDEX IF NOT EXISTS idx_withdrawals_wallet ON public.withdrawals(wallet_id);
CREATE INDEX IF NOT EXISTS idx_withdrawals_status ON public.withdrawals(status);

CREATE TRIGGER trg_deposits_updated_at
BEFORE UPDATE ON public.deposits
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_settlement_accounts_updated_at
BEFORE UPDATE ON public.settlement_accounts
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_withdrawals_updated_at
BEFORE UPDATE ON public.withdrawals
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
