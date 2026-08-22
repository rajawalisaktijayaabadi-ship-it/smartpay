-- ============================================================================
-- 0011_providers_and_routes.sql
-- B2B Aggregator Providers, Multi-Route Failover & Smart Switching Engine
-- ============================================================================

-- B2B Aggregator / Biller Providers (e.g. Digiflazz, VIP Payment, IAK, Tripay, Xendit)
CREATE TABLE IF NOT EXISTS public.providers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL,
  code VARCHAR(50) NOT NULL UNIQUE,
  provider_type VARCHAR(50) NOT NULL, -- PPOB, PAYMENT_GATEWAY, FLIGHT_GDS, TRAIN_GDS, DISBURSEMENT
  status public.provider_status NOT NULL DEFAULT 'active',
  environment public.environment_type NOT NULL DEFAULT 'sandbox',
  priority INT NOT NULL DEFAULT 1,
  base_url TEXT NOT NULL,
  timeout_ms INT NOT NULL DEFAULT 15000,
  balance NUMERIC(18, 4) NOT NULL DEFAULT 0.0000,
  last_balance_check_at TIMESTAMPTZ,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

-- Provider Secret References (Abstraction for secure server-side key lookups)
CREATE TABLE IF NOT EXISTS public.provider_credentials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_id UUID NOT NULL REFERENCES public.providers(id) ON DELETE CASCADE,
  environment public.environment_type NOT NULL DEFAULT 'sandbox',
  credential_type VARCHAR(50) NOT NULL, -- API_KEY, SECRET_KEY, USERNAME_PIN, PRIVATE_CERT
  credential_reference VARCHAR(255) NOT NULL, -- Key identifier in KMS / server environment
  status VARCHAR(30) NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_provider_cred UNIQUE (provider_id, environment, credential_type)
);

-- Provider SKUs / Product Mapping
CREATE TABLE IF NOT EXISTS public.provider_products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_id UUID NOT NULL REFERENCES public.providers(id) ON DELETE CASCADE,
  variant_id UUID NOT NULL REFERENCES public.product_variants(id) ON DELETE CASCADE,
  provider_product_code VARCHAR(100) NOT NULL,
  provider_product_name VARCHAR(255) NOT NULL,
  provider_cost NUMERIC(18, 4) NOT NULL,
  is_available BOOLEAN NOT NULL DEFAULT true,
  status public.provider_status NOT NULL DEFAULT 'active',
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_provider_product UNIQUE (provider_id, provider_product_code),
  CONSTRAINT chk_provider_cost_pos CHECK (provider_cost >= 0)
);

-- Smart Routing Engine & Automatic Failover Matrix
CREATE TABLE IF NOT EXISTS public.provider_routes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  variant_id UUID NOT NULL REFERENCES public.product_variants(id) ON DELETE CASCADE,
  provider_id UUID NOT NULL REFERENCES public.providers(id) ON DELETE CASCADE,
  priority INT NOT NULL DEFAULT 1, -- Lower = higher priority (1 is primary)
  is_primary BOOLEAN NOT NULL DEFAULT true,
  is_backup BOOLEAN NOT NULL DEFAULT false,
  status public.provider_status NOT NULL DEFAULT 'active',
  min_amount NUMERIC(18, 4) DEFAULT 0.0000,
  max_amount NUMERIC(18, 4),
  routing_rules JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_route_variant_provider UNIQUE (variant_id, provider_id)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_providers_code ON public.providers(code);
CREATE INDEX IF NOT EXISTS idx_providers_status ON public.providers(status);
CREATE INDEX IF NOT EXISTS idx_provider_products_variant ON public.provider_products(variant_id);
CREATE INDEX IF NOT EXISTS idx_provider_products_provider ON public.provider_products(provider_id);
CREATE INDEX IF NOT EXISTS idx_provider_routes_lookup ON public.provider_routes(variant_id, priority, status);

CREATE TRIGGER trg_providers_updated_at
BEFORE UPDATE ON public.providers
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_provider_credentials_updated_at
BEFORE UPDATE ON public.provider_credentials
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_provider_products_updated_at
BEFORE UPDATE ON public.provider_products
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_provider_routes_updated_at
BEFORE UPDATE ON public.provider_routes
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
