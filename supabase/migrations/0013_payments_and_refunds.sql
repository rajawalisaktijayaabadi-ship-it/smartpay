-- ============================================================================
-- 0013_payments_and_refunds.sql
-- Payment Gateway Engine: Intents, Channels, Attempts & Reversals/Refunds
-- ============================================================================

-- Payment Methods Configuration (QRIS, VA BCA/Mandiri/BRI/BNI, E-Wallets, Retail)
CREATE TABLE IF NOT EXISTS public.payment_methods (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(50) NOT NULL UNIQUE,
  name VARCHAR(100) NOT NULL,
  category VARCHAR(50) NOT NULL, -- QRIS, VIRTUAL_ACCOUNT, EWALLET, RETAIL_OUTLET, CREDIT_CARD, WALLET_BALANCE
  icon_url TEXT,
  fee_fixed NUMERIC(18, 4) NOT NULL DEFAULT 0.0000,
  fee_percentage NUMERIC(8, 4) NOT NULL DEFAULT 0.0000,
  min_amount NUMERIC(18, 4) NOT NULL DEFAULT 1000.0000,
  max_amount NUMERIC(18, 4) NOT NULL DEFAULT 50000000.0000,
  status VARCHAR(30) NOT NULL DEFAULT 'active',
  configuration JSONB NOT NULL DEFAULT '{}'::jsonb, -- Safe non-secret configs (display info, instruction templates)
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Payment Intents (Order Settlement Intent)
CREATE TABLE IF NOT EXISTS public.payment_intents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  payment_intent_number VARCHAR(100) NOT NULL UNIQUE,
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE RESTRICT,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  amount NUMERIC(18, 4) NOT NULL,
  fee NUMERIC(18, 4) NOT NULL DEFAULT 0.0000,
  total_payable NUMERIC(18, 4) NOT NULL,
  currency VARCHAR(3) NOT NULL DEFAULT 'IDR',
  status public.payment_status NOT NULL DEFAULT 'created',
  expires_at TIMESTAMPTZ NOT NULL,
  paid_at TIMESTAMPTZ,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Payment Attempts (Gateway Execution Records)
CREATE TABLE IF NOT EXISTS public.payment_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  payment_intent_id UUID NOT NULL REFERENCES public.payment_intents(id) ON DELETE CASCADE,
  payment_method_id UUID NOT NULL REFERENCES public.payment_methods(id) ON DELETE RESTRICT,
  provider_id UUID REFERENCES public.providers(id) ON DELETE SET NULL,
  attempt_number INT NOT NULL DEFAULT 1,
  amount NUMERIC(18, 4) NOT NULL,
  payment_reference VARCHAR(100), -- VA number, QRIS string, or checkout URL
  qr_content TEXT,
  deep_link_url TEXT,
  status public.payment_status NOT NULL DEFAULT 'pending',
  provider_response JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Financial Refunds & Transaction Reversals
CREATE TABLE IF NOT EXISTS public.refunds (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  refund_number VARCHAR(100) NOT NULL UNIQUE,
  transaction_id UUID NOT NULL REFERENCES public.transactions(id) ON DELETE RESTRICT,
  wallet_id UUID REFERENCES public.wallets(id) ON DELETE RESTRICT,
  amount NUMERIC(18, 4) NOT NULL,
  currency VARCHAR(3) NOT NULL DEFAULT 'IDR',
  reason TEXT NOT NULL,
  status public.refund_status NOT NULL DEFAULT 'requested',
  requested_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  approved_by UUID REFERENCES public.profiles(id) ON DELETE RESTRICT,
  provider_reference VARCHAR(100),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  CONSTRAINT chk_refund_amount_pos CHECK (amount > 0)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_payment_intents_order ON public.payment_intents(order_id);
CREATE INDEX IF NOT EXISTS idx_payment_intents_status ON public.payment_intents(status);
CREATE INDEX IF NOT EXISTS idx_payment_attempts_intent ON public.payment_attempts(payment_intent_id);
CREATE INDEX IF NOT EXISTS idx_refunds_trx ON public.refunds(transaction_id);
CREATE INDEX IF NOT EXISTS idx_refunds_status ON public.refunds(status);

CREATE TRIGGER trg_payment_methods_updated_at
BEFORE UPDATE ON public.payment_methods
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_payment_intents_updated_at
BEFORE UPDATE ON public.payment_intents
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_payment_attempts_updated_at
BEFORE UPDATE ON public.payment_attempts
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_refunds_updated_at
BEFORE UPDATE ON public.refunds
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
