-- ============================================================================
-- 0010_products_and_variants.sql
-- Digital Catalog, PPOB Products & Granular Nominal Variants
-- ============================================================================

-- Product Categories (e.g. Pulsa, Data, PLN, Game, E-Money, PDAM, Flight, Train)
CREATE TABLE IF NOT EXISTS public.product_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL,
  slug VARCHAR(100) NOT NULL UNIQUE,
  icon_url TEXT,
  description TEXT,
  status VARCHAR(30) NOT NULL DEFAULT 'active',
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

-- Master Products (e.g. Telkomsel Pra Bayar, PLN Token, Mobile Legends)
CREATE TABLE IF NOT EXISTS public.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id UUID NOT NULL REFERENCES public.product_categories(id) ON DELETE RESTRICT,
  code VARCHAR(50) NOT NULL UNIQUE,
  sku VARCHAR(100) NOT NULL UNIQUE,
  name VARCHAR(255) NOT NULL,
  brand VARCHAR(100) NOT NULL,
  description TEXT,
  product_type VARCHAR(50) NOT NULL DEFAULT 'PREPAID', -- PREPAID, POSTPAID, VOUCHER, BOOKING
  status VARCHAR(30) NOT NULL DEFAULT 'active',
  icon_url TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

-- Product Nominal Variants (e.g. Pulsa 5k, 10k, Data 10GB, PLN 50k, 86 Diamond)
CREATE TABLE IF NOT EXISTS public.product_variants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
  code VARCHAR(50) NOT NULL UNIQUE,
  sku VARCHAR(100) NOT NULL UNIQUE,
  name VARCHAR(255) NOT NULL,
  nominal NUMERIC(18, 4) NOT NULL DEFAULT 0.0000,
  unit VARCHAR(50) DEFAULT 'IDR',
  base_cost NUMERIC(18, 4) NOT NULL DEFAULT 0.0000,
  suggested_price NUMERIC(18, 4) NOT NULL DEFAULT 0.0000,
  status VARCHAR(30) NOT NULL DEFAULT 'active',
  is_unlimited_stock BOOLEAN NOT NULL DEFAULT true,
  stock_count INT NOT NULL DEFAULT 0,
  sort_order INT NOT NULL DEFAULT 0,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ,
  CONSTRAINT chk_variant_nominal_nonneg CHECK (nominal >= 0),
  CONSTRAINT chk_variant_base_cost_nonneg CHECK (base_cost >= 0)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_product_categories_slug ON public.product_categories(slug);
CREATE INDEX IF NOT EXISTS idx_products_category ON public.products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_code ON public.products(code);
CREATE INDEX IF NOT EXISTS idx_products_status ON public.products(status);
CREATE INDEX IF NOT EXISTS idx_product_variants_product ON public.product_variants(product_id);
CREATE INDEX IF NOT EXISTS idx_product_variants_code ON public.product_variants(code);
CREATE INDEX IF NOT EXISTS idx_product_variants_status ON public.product_variants(status);

CREATE TRIGGER trg_product_categories_updated_at
BEFORE UPDATE ON public.product_categories
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_products_updated_at
BEFORE UPDATE ON public.products
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_product_variants_updated_at
BEFORE UPDATE ON public.product_variants
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
