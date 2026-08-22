-- ============================================================================
-- 0006_kyc.sql
-- Know Your Customer (KYC) Verification Engine & Document Registry
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.kyc_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  status public.kyc_status NOT NULL DEFAULT 'draft',
  full_name VARCHAR(255) NOT NULL,
  identity_number VARCHAR(50) NOT NULL, -- NIK KTP / Passport
  tax_number VARCHAR(50), -- NPWP
  business_name VARCHAR(255),
  business_type VARCHAR(50),
  address TEXT NOT NULL,
  submitted_at TIMESTAMPTZ,
  reviewed_at TIMESTAMPTZ,
  approved_at TIMESTAMPTZ,
  rejected_at TIMESTAMPTZ,
  reviewed_by UUID REFERENCES public.profiles(id),
  review_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.kyc_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  kyc_profile_id UUID NOT NULL REFERENCES public.kyc_profiles(id) ON DELETE CASCADE,
  document_type VARCHAR(50) NOT NULL, -- ktp, selfie_ktp, npwp, nib, siup
  storage_path TEXT NOT NULL, -- Supabase Storage object path
  status VARCHAR(30) NOT NULL DEFAULT 'pending', -- pending, verified, rejected
  verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_kyc_user ON public.kyc_profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_kyc_status ON public.kyc_profiles(status);
CREATE INDEX IF NOT EXISTS idx_kyc_identity ON public.kyc_profiles(identity_number);
CREATE INDEX IF NOT EXISTS idx_kyc_docs_profile ON public.kyc_documents(kyc_profile_id);

CREATE TRIGGER trg_kyc_profiles_updated_at
BEFORE UPDATE ON public.kyc_profiles
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_kyc_docs_updated_at
BEFORE UPDATE ON public.kyc_documents
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
