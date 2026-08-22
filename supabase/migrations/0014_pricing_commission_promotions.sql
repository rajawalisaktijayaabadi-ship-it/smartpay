-- ============================================================================
-- 0014_pricing_commission_promotions.sql
-- Tiered Pricing Engine, Reseller Commissions, Promo Codes & Cashback Rules
-- ============================================================================

-- Pricing Tier Levels (e.g. Retail, Bronze Reseller, Silver Reseller, Gold, Platinum, VIP)
CREATE TABLE IF NOT EXISTS public.pricing_levels (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(50) NOT NULL UNIQUE,
  name VARCHAR(100) NOT NULL,
  description TEXT,
  status VARCHAR(30) NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Granular Pricing & Markup Matrix
CREATE TABLE IF NOT EXISTS public.pricing_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pricing_level_id UUID NOT NULL REFERENCES public.pricing_levels(id) ON DELETE CASCADE,
  variant_id UUID REFERENCES public.product_variants(id) ON DELETE CASCADE, -- Null = applies to all variants in category
  category_id UUID REFERENCES public.product_categories(id) ON DELETE CASCADE,
  fixed_markup NUMERIC(18, 4) NOT NULL DEFAULT 0.0000,
  percentage_markup NUMERIC(8, 4) NOT NULL DEFAULT 0.0000,
  fixed_price NUMERIC(18, 4),
  min_price NUMERIC(18, 4),
  max_price NUMERIC(18, 4),
  priority INT NOT NULL DEFAULT 1,
  status VARCHAR(30) NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Reseller Multi-Tier Commission Rules
CREATE TABLE IF NOT EXISTS public.commission_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pricing_level_id UUID NOT NULL REFERENCES public.pricing_levels(id) ON DELETE CASCADE,
  variant_id UUID REFERENCES public.product_variants(id) ON DELETE CASCADE,
  category_id UUID REFERENCES public.product_categories(id) ON DELETE CASCADE,
  commission_type public.rate_calculation_type NOT NULL DEFAULT 'fixed',
  commission_value NUMERIC(18, 4) NOT NULL DEFAULT 0.0000,
  status VARCHAR(30) NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Promotional Discount Campaigns
CREATE TABLE IF NOT EXISTS public.promotions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  code VARCHAR(50) NOT NULL UNIQUE,
  description TEXT,
  promotion_type VARCHAR(50) NOT NULL DEFAULT 'DISCOUNT', -- DISCOUNT, CASHBACK, VOUCHER
  discount_type public.rate_calculation_type NOT NULL DEFAULT 'fixed',
  discount_value NUMERIC(18, 4) NOT NULL DEFAULT 0.0000,
  minimum_transaction NUMERIC(18, 4) NOT NULL DEFAULT 0.0000,
  maximum_discount NUMERIC(18, 4),
  usage_limit INT,
  used_count INT NOT NULL DEFAULT 0,
  start_at TIMESTAMPTZ NOT NULL,
  end_at TIMESTAMPTZ NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'active',
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

-- Cashback Incentive Rules
CREATE TABLE IF NOT EXISTS public.cashback_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  variant_id UUID REFERENCES public.product_variants(id) ON DELETE CASCADE,
  category_id UUID REFERENCES public.product_categories(id) ON DELETE CASCADE,
  cashback_type public.rate_calculation_type NOT NULL DEFAULT 'percentage',
  cashback_value NUMERIC(18, 4) NOT NULL DEFAULT 0.0000,
  minimum_amount NUMERIC(18, 4) NOT NULL DEFAULT 0.0000,
  maximum_cashback NUMERIC(18, 4),
  start_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  end_at TIMESTAMPTZ,
  status VARCHAR(30) NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_pricing_rules_lookup ON public.pricing_rules(pricing_level_id, variant_id, status);
CREATE INDEX IF NOT EXISTS idx_commission_rules_lookup ON public.commission_rules(pricing_level_id, variant_id);
CREATE INDEX IF NOT EXISTS idx_promotions_code ON public.promotions(code);
CREATE INDEX IF NOT EXISTS idx_promotions_active ON public.promotions(status, start_at, end_at);

CREATE TRIGGER trg_pricing_levels_updated_at
BEFORE UPDATE ON public.pricing_levels
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_pricing_rules_updated_at
BEFORE UPDATE ON public.pricing_rules
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_commission_rules_updated_at
BEFORE UPDATE ON public.commission_rules
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_promotions_updated_at
BEFORE UPDATE ON public.promotions
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_cashback_rules_updated_at
BEFORE UPDATE ON public.cashback_rules
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
