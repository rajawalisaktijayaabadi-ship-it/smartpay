-- ==============================================================================
-- PROMPT 07 MIGRATION: USER PROFILE, ACCOUNT SECURITY, PIN, 2FA, DEVICES, KYC & STORAGE
-- ==============================================================================

-- 1. ENUMS
DO $$ BEGIN
  CREATE TYPE kyc_application_status AS ENUM (
    'NOT_STARTED', 'DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 
    'NEEDS_CORRECTION', 'APPROVED', 'REJECTED', 'EXPIRED', 'SUSPENDED'
  );
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE kyc_level_enum AS ENUM ('LEVEL_0', 'LEVEL_1', 'LEVEL_2', 'LEVEL_3');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE document_status_enum AS ENUM (
    'UPLOADED', 'PENDING_SCAN', 'SCAN_FAILED', 'UNDER_REVIEW',
    'APPROVED', 'REJECTED', 'EXPIRED', 'REPLACED'
  );
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE device_trust_enum AS ENUM ('TRUSTED', 'UNTRUSTED', 'BLOCKED', 'REVOKED');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- 2. USER SECURITY EXTENSIONS (PIN, 2FA, CREDENTIALS)
CREATE TABLE IF NOT EXISTS public.user_security (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  pin_hash TEXT,
  pin_salt TEXT,
  pin_failed_attempts INT DEFAULT 0,
  pin_locked_until TIMESTAMPTZ,
  two_factor_state TEXT DEFAULT 'DISABLED',
  two_factor_type TEXT,
  totp_secret_encrypted TEXT,
  backup_codes_hashes TEXT[],
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. USER DEVICES & SESSIONS
CREATE TABLE IF NOT EXISTS public.user_devices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  device_name TEXT NOT NULL,
  device_type TEXT NOT NULL,
  browser TEXT NOT NULL,
  browser_version TEXT,
  os TEXT NOT NULL,
  ip_address_masked TEXT NOT NULL,
  location_approximate TEXT,
  is_current BOOLEAN DEFAULT FALSE,
  trust_status device_trust_enum DEFAULT 'UNTRUSTED',
  session_token_hash TEXT,
  first_seen_at TIMESTAMPTZ DEFAULT NOW(),
  last_active_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_user_devices_user_id ON public.user_devices(user_id);
CREATE INDEX IF NOT EXISTS idx_user_devices_last_active ON public.user_devices(last_active_at);

-- 4. LOGIN HISTORY
CREATE TABLE IF NOT EXISTS public.login_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  identifier_masked TEXT NOT NULL,
  status TEXT NOT NULL, -- SUCCESS, FAILED, BLOCKED, CHALLENGED
  login_method TEXT NOT NULL,
  device_name TEXT NOT NULL,
  device_type TEXT NOT NULL,
  browser TEXT NOT NULL,
  os TEXT NOT NULL,
  ip_address_masked TEXT NOT NULL,
  location_approximate TEXT,
  failure_reason TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_login_history_user_id ON public.login_history(user_id);
CREATE INDEX IF NOT EXISTS idx_login_history_created_at ON public.login_history(created_at DESC);

-- 5. KYC PROFILES
CREATE TABLE IF NOT EXISTS public.kyc_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  applicant_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  account_type TEXT NOT NULL,
  kyc_level kyc_level_enum DEFAULT 'LEVEL_0',
  status kyc_application_status DEFAULT 'NOT_STARTED',
  
  -- Identity data (Masked for standard access)
  nik_masked TEXT,
  nik_encrypted TEXT,
  npwp_masked TEXT,
  npwp_encrypted TEXT,
  birth_place TEXT,
  birth_date DATE,
  gender TEXT,
  nationality TEXT DEFAULT 'Indonesia (WNI)',
  occupation TEXT,
  address TEXT,
  province TEXT,
  city TEXT,
  district TEXT,
  postal_code TEXT,
  
  -- Business fields
  business_name TEXT,
  business_type TEXT,
  business_registration_number TEXT,

  -- Review workflow metadata
  submitted_at TIMESTAMPTZ,
  reviewed_at TIMESTAMPTZ,
  reviewer_id UUID REFERENCES auth.users(id),
  reviewer_name TEXT,
  approved_at TIMESTAMPTZ,
  rejected_at TIMESTAMPTZ,
  rejection_reason_code TEXT,
  rejection_reason_message TEXT,
  correction_request_notes TEXT,
  internal_reviewer_notes TEXT,
  expires_at TIMESTAMPTZ,
  risk_level TEXT DEFAULT 'LOW',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_kyc_profiles_user_id ON public.kyc_profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_kyc_profiles_status ON public.kyc_profiles(status);
CREATE INDEX IF NOT EXISTS idx_kyc_profiles_submitted_at ON public.kyc_profiles(submitted_at DESC);

-- 6. KYC DOCUMENTS
CREATE TABLE IF NOT EXISTS public.kyc_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  kyc_profile_id UUID NOT NULL REFERENCES public.kyc_profiles(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  document_type TEXT NOT NULL,
  file_name TEXT NOT NULL,
  file_size INT NOT NULL,
  mime_type TEXT NOT NULL,
  storage_path TEXT NOT NULL,
  version INT DEFAULT 1,
  status document_status_enum DEFAULT 'UPLOADED',
  rejection_reason TEXT,
  extracted_data JSONB,
  verified_at TIMESTAMPTZ,
  rejected_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_kyc_documents_profile ON public.kyc_documents(kyc_profile_id);
CREATE INDEX IF NOT EXISTS idx_kyc_documents_status ON public.kyc_documents(status);

-- 7. KYC REVIEW AUDIT TRAIL
CREATE TABLE IF NOT EXISTS public.kyc_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  kyc_profile_id UUID NOT NULL REFERENCES public.kyc_profiles(id) ON DELETE CASCADE,
  reviewer_id UUID NOT NULL REFERENCES auth.users(id),
  reviewer_name TEXT NOT NULL,
  reviewer_role TEXT NOT NULL,
  action TEXT NOT NULL,
  previous_status kyc_application_status NOT NULL,
  new_status kyc_application_status NOT NULL,
  reason_code TEXT,
  user_visible_message TEXT,
  internal_note TEXT,
  affected_document_ids UUID[],
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_kyc_reviews_profile ON public.kyc_reviews(kyc_profile_id);

-- ==============================================================================
-- ROW-LEVEL SECURITY (RLS) POLICIES
-- ==============================================================================

ALTER TABLE public.user_security ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_devices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.login_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kyc_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kyc_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kyc_reviews ENABLE ROW LEVEL SECURITY;

-- 1. USER SECURITY RLS (Owner can read basic status; service role or security definer handles PIN/2FA)
CREATE POLICY "user_security_select_own" ON public.user_security
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "user_security_update_own" ON public.user_security
  FOR UPDATE USING (auth.uid() = user_id);

-- 2. USER DEVICES RLS
CREATE POLICY "user_devices_select_own" ON public.user_devices
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "user_devices_update_own" ON public.user_devices
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "user_devices_admin_read" ON public.user_devices
  FOR SELECT USING (public.has_permission('users.read'));

-- 3. LOGIN HISTORY RLS
CREATE POLICY "login_history_select_own" ON public.login_history
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "login_history_admin_read" ON public.login_history
  FOR SELECT USING (public.has_permission('audit.read'));

-- 4. KYC PROFILES RLS
CREATE POLICY "kyc_profiles_select_own" ON public.kyc_profiles
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "kyc_profiles_insert_own" ON public.kyc_profiles
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "kyc_profiles_update_own" ON public.kyc_profiles
  FOR UPDATE USING (auth.uid() = user_id AND status IN ('NOT_STARTED', 'DRAFT', 'NEEDS_CORRECTION'));

CREATE POLICY "kyc_profiles_reviewer_select" ON public.kyc_profiles
  FOR SELECT USING (public.has_permission('kyc.read') OR public.has_permission('kyc.read_all'));

CREATE POLICY "kyc_profiles_reviewer_update" ON public.kyc_profiles
  FOR UPDATE USING (public.has_permission('kyc.review') OR public.has_permission('kyc.approve'));

-- 5. KYC DOCUMENTS RLS
CREATE POLICY "kyc_documents_select_own" ON public.kyc_documents
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "kyc_documents_insert_own" ON public.kyc_documents
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "kyc_documents_reviewer_select" ON public.kyc_documents
  FOR SELECT USING (public.has_permission('kyc.documents.read') OR public.has_permission('kyc.read_all'));

-- 6. KYC REVIEWS RLS
CREATE POLICY "kyc_reviews_select_own" ON public.kyc_reviews
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.kyc_profiles WHERE kyc_profiles.id = kyc_reviews.kyc_profile_id AND kyc_profiles.user_id = auth.uid())
  );

CREATE POLICY "kyc_reviews_admin_select" ON public.kyc_reviews
  FOR SELECT USING (public.has_permission('kyc.read') OR public.has_permission('audit.read'));

CREATE POLICY "kyc_reviews_insert_reviewer" ON public.kyc_reviews
  FOR INSERT WITH CHECK (public.has_permission('kyc.review') OR public.has_permission('kyc.approve'));

-- ==============================================================================
-- SUPABASE STORAGE POLICIES (PRIVATE BUCKET)
-- ==============================================================================

-- Storage bucket creation
INSERT INTO storage.buckets (id, name, public)
VALUES ('kyc-documents-private', 'kyc-documents-private', false)
ON CONFLICT (id) DO UPDATE SET public = false;

-- Storage RLS: Users can only upload to their own folder `kyc/{user_id}/...`
CREATE POLICY "storage_kyc_upload_own" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'kyc-documents-private' AND
    auth.uid()::text = (storage.foldername(name))[2]
  );

-- Storage RLS: Users can only read their own documents
CREATE POLICY "storage_kyc_read_own" ON storage.objects
  FOR SELECT USING (
    bucket_id = 'kyc-documents-private' AND
    auth.uid()::text = (storage.foldername(name))[2]
  );

-- Storage RLS: KYC Reviewers can read documents
CREATE POLICY "storage_kyc_reviewer_read" ON storage.objects
  FOR SELECT USING (
    bucket_id = 'kyc-documents-private' AND
    (public.has_permission('kyc.documents.read') OR public.has_permission('kyc.read_all'))
  );
