-- ============================================================================
-- 0007_merchants_resellers_agents.sql
-- Merchant Ecosystem & Master Reseller Agency Hierarchy
-- ============================================================================

-- Merchants (Payment Gateway & B2B Invoicing)
CREATE TABLE IF NOT EXISTS public.merchants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES public.organizations(id) ON DELETE SET NULL,
  owner_user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  business_name VARCHAR(255) NOT NULL,
  business_type VARCHAR(50) NOT NULL DEFAULT 'INDIVIDUAL', -- INDIVIDUAL, CV, PT, UD, COOPERATIVE
  status public.user_status NOT NULL DEFAULT 'active',
  kyc_status public.kyc_status NOT NULL DEFAULT 'draft',
  pricing_level VARCHAR(50) DEFAULT 'STANDARD',
  commission_level VARCHAR(50) DEFAULT 'STANDARD',
  sandbox_enabled BOOLEAN NOT NULL DEFAULT true,
  production_enabled BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

-- Merchant team users
CREATE TABLE IF NOT EXISTS public.merchant_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id UUID NOT NULL REFERENCES public.merchants(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role VARCHAR(50) NOT NULL DEFAULT 'operator', -- owner, admin, finance, operator, developer
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_merchant_user UNIQUE (merchant_id, user_id)
);

-- Resellers (Multi-tier Agency Master Network)
CREATE TABLE IF NOT EXISTS public.resellers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES public.organizations(id) ON DELETE SET NULL,
  user_id UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE RESTRICT,
  parent_reseller_id UUID REFERENCES public.resellers(id) ON DELETE SET NULL, -- Multi-level hierarchy
  tier VARCHAR(50) NOT NULL DEFAULT 'STANDARD', -- BRONZE, SILVER, GOLD, PLATINUM
  status public.user_status NOT NULL DEFAULT 'active',
  pricing_level VARCHAR(50) DEFAULT 'RESELLER_BASE',
  commission_level VARCHAR(50) DEFAULT 'TIER_1',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

-- Downline Agents
CREATE TABLE IF NOT EXISTS public.agents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reseller_id UUID NOT NULL REFERENCES public.resellers(id) ON DELETE RESTRICT,
  user_id UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE RESTRICT,
  store_name VARCHAR(255) NOT NULL,
  status public.user_status NOT NULL DEFAULT 'active',
  pricing_level VARCHAR(50) DEFAULT 'AGENT_BASE',
  commission_level VARCHAR(50) DEFAULT 'AGENT_RETAIL',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_merchants_owner ON public.merchants(owner_user_id);
CREATE INDEX IF NOT EXISTS idx_merchants_status ON public.merchants(status);
CREATE INDEX IF NOT EXISTS idx_merchant_users_merchant ON public.merchant_users(merchant_id);
CREATE INDEX IF NOT EXISTS idx_merchant_users_user ON public.merchant_users(user_id);
CREATE INDEX IF NOT EXISTS idx_resellers_user ON public.resellers(user_id);
CREATE INDEX IF NOT EXISTS idx_resellers_parent ON public.resellers(parent_reseller_id);
CREATE INDEX IF NOT EXISTS idx_agents_reseller ON public.agents(reseller_id);
CREATE INDEX IF NOT EXISTS idx_agents_user ON public.agents(user_id);

CREATE TRIGGER trg_merchants_updated_at
BEFORE UPDATE ON public.merchants
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_resellers_updated_at
BEFORE UPDATE ON public.resellers
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_agents_updated_at
BEFORE UPDATE ON public.agents
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
