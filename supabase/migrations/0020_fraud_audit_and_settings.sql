-- ============================================================================
-- 0020_fraud_audit_and_settings.sql
-- Fraud Detection Engine, Immutable Audit Log & Platform System Settings
-- ============================================================================

-- Security Events (Login anomalies, brute-force, suspicious IP changes)
CREATE TABLE IF NOT EXISTS public.security_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  event_type VARCHAR(100) NOT NULL, -- LOGIN_FAILED, 2FA_CHALLENGE, PASSWORD_RESET, UNUSUAL_IP
  severity public.risk_severity NOT NULL DEFAULT 'low',
  ip_reference VARCHAR(45) NOT NULL, -- IPv4 / IPv6
  user_agent TEXT,
  device_fingerprint VARCHAR(100),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Transaction Risk Engine Logs
CREATE TABLE IF NOT EXISTS public.risk_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  transaction_id UUID REFERENCES public.transactions(id) ON DELETE CASCADE,
  risk_type VARCHAR(100) NOT NULL, -- VELOCITY_SPIKE, CARD_TESTING, HIGH_NOMINAL, GEOLOCATION_MISMATCH
  risk_score INT NOT NULL DEFAULT 0, -- 0 to 100
  reason TEXT NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'flagged', -- flagged, approved_manual, blocked
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Append-Only Immutable System Audit Logs (Who, What, When, Where, Old vs New Data)
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  action VARCHAR(100) NOT NULL, -- CREATE, UPDATE, DELETE, EXECUTE, OVERRIDE, APPROVE
  resource_type VARCHAR(100) NOT NULL, -- WALLET, TRANSACTION, PRICING_RULE, PROVIDER, USER_ROLE
  resource_id VARCHAR(100) NOT NULL,
  old_data JSONB,
  new_data JSONB,
  ip_reference VARCHAR(45),
  user_agent TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- System Configurations (Non-secret platform parameters, business limits, feature flags)
CREATE TABLE IF NOT EXISTS public.system_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key VARCHAR(100) NOT NULL UNIQUE,
  value JSONB NOT NULL,
  value_type VARCHAR(30) NOT NULL DEFAULT 'json', -- string, number, boolean, json
  category VARCHAR(50) NOT NULL DEFAULT 'GENERAL', -- GENERAL, TRANSACTION, SECURITY, SETTLEMENT, NOTIFICATION
  description TEXT,
  is_public BOOLEAN NOT NULL DEFAULT false, -- If true, client app can fetch anonymously
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_security_events_user ON public.security_events(user_id, created_at);
CREATE INDEX IF NOT EXISTS idx_risk_events_trx ON public.risk_events(transaction_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_actor ON public.audit_logs(actor_user_id, created_at);
CREATE INDEX IF NOT EXISTS idx_audit_logs_resource ON public.audit_logs(resource_type, resource_id);
CREATE INDEX IF NOT EXISTS idx_system_settings_key ON public.system_settings(key);

CREATE TRIGGER trg_system_settings_updated_at
BEFORE UPDATE ON public.system_settings
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
