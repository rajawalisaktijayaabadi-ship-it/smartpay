-- ============================================================================
-- 0016_settlement_and_reconciliation.sql
-- Financial Settlement Engine & Automated Provider Reconciliation
-- ============================================================================

-- Merchant & Reseller Settlement Batches
CREATE TABLE IF NOT EXISTS public.settlements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  settlement_number VARCHAR(100) NOT NULL UNIQUE,
  owner_type VARCHAR(50) NOT NULL, -- merchant, reseller
  owner_id UUID NOT NULL,
  settlement_account_id UUID REFERENCES public.settlement_accounts(id) ON DELETE RESTRICT,
  amount NUMERIC(18, 4) NOT NULL,
  fee NUMERIC(18, 4) NOT NULL DEFAULT 0.0000,
  net_amount NUMERIC(18, 4) NOT NULL,
  currency VARCHAR(3) NOT NULL DEFAULT 'IDR',
  status public.settlement_status NOT NULL DEFAULT 'pending',
  period_start TIMESTAMPTZ NOT NULL,
  period_end TIMESTAMPTZ NOT NULL,
  bank_reference VARCHAR(100),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  CONSTRAINT chk_settlement_amount_pos CHECK (amount > 0),
  CONSTRAINT chk_settlement_net_pos CHECK (net_amount > 0)
);

-- Automated Daily Reconciliation Runs
CREATE TABLE IF NOT EXISTS public.reconciliation_runs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  run_number VARCHAR(100) NOT NULL UNIQUE,
  provider_id UUID NOT NULL REFERENCES public.providers(id) ON DELETE RESTRICT,
  run_type VARCHAR(50) NOT NULL DEFAULT 'DAILY_AUTOMATED', -- DAILY_AUTOMATED, MANUAL_IMPORT
  period_start TIMESTAMPTZ NOT NULL,
  period_end TIMESTAMPTZ NOT NULL,
  total_internal_count INT NOT NULL DEFAULT 0,
  total_provider_count INT NOT NULL DEFAULT 0,
  matched_count INT NOT NULL DEFAULT 0,
  discrepancy_count INT NOT NULL DEFAULT 0,
  status VARCHAR(30) NOT NULL DEFAULT 'pending', -- pending, completed, discrepancy_detected, resolved
  summary JSONB NOT NULL DEFAULT '{}'::jsonb,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Itemized Reconciliation Discrepancy Registry
CREATE TABLE IF NOT EXISTS public.reconciliation_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reconciliation_run_id UUID NOT NULL REFERENCES public.reconciliation_runs(id) ON DELETE CASCADE,
  transaction_id UUID REFERENCES public.transactions(id) ON DELETE SET NULL,
  provider_reference VARCHAR(100),
  internal_amount NUMERIC(18, 4) NOT NULL DEFAULT 0.0000,
  provider_amount NUMERIC(18, 4) NOT NULL DEFAULT 0.0000,
  internal_status VARCHAR(50),
  provider_status VARCHAR(50),
  difference NUMERIC(18, 4) NOT NULL DEFAULT 0.0000,
  resolution_status VARCHAR(50) NOT NULL DEFAULT 'UNRESOLVED', -- UNRESOLVED, RESOLVED_AUTO, RESOLVED_MANUAL, IGNORED
  resolution_notes TEXT,
  resolved_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_settlements_owner ON public.settlements(owner_type, owner_id);
CREATE INDEX IF NOT EXISTS idx_settlements_status ON public.settlements(status);
CREATE INDEX IF NOT EXISTS idx_reconciliation_runs_prov ON public.reconciliation_runs(provider_id);
CREATE INDEX IF NOT EXISTS idx_reconciliation_items_run ON public.reconciliation_items(reconciliation_run_id);
CREATE INDEX IF NOT EXISTS idx_reconciliation_items_trx ON public.reconciliation_items(transaction_id);

CREATE TRIGGER trg_settlements_updated_at
BEFORE UPDATE ON public.settlements
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_reconciliation_items_updated_at
BEFORE UPDATE ON public.reconciliation_items
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
