-- ============================================================================
-- 0001_extensions_and_helpers.sql
-- Extensions & Reusable Database Functions
-- ============================================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Function: set_updated_at()
-- Automatically updates the updated_at timestamp column on row modifications
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- Function: generate_business_number()
-- Generates unique, human-readable reference IDs: TRX-YYYYMMDD-XXXXXXXX, ORD-YYYYMMDD-XXXXXXXX, etc.
CREATE OR REPLACE FUNCTION public.generate_business_number(prefix_code TEXT)
RETURNS TEXT
LANGUAGE plpgsql
AS $$
DECLARE
  date_part TEXT;
  random_part TEXT;
BEGIN
  date_part := TO_CHAR(NOW(), 'YYYYMMDD');
  random_part := UPPER(SUBSTRING(ENCODE(GEN_RANDOM_BYTES(6), 'hex') FROM 1 FOR 8));
  RETURN prefix_code || '-' || date_part || '-' || random_part;
END;
$$;
