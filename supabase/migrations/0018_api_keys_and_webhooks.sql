-- ============================================================================
-- 0018_api_keys_and_webhooks.sql
-- B2B Developer Platform: Secure Hashed API Keys & Reliable Webhook Outbox
-- ============================================================================

-- B2B / Merchant API Keys (Stores cryptographic hash, never plaintext raw secret)
CREATE TABLE IF NOT EXISTS public.api_keys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_type VARCHAR(50) NOT NULL, -- merchant, reseller, partner
  owner_id UUID NOT NULL,
  name VARCHAR(100) NOT NULL,
  key_prefix VARCHAR(20) NOT NULL, -- e.g. sk_live_abc123... (first 10 chars for identification)
  key_hash VARCHAR(64) NOT NULL UNIQUE, -- SHA-256 hash of secret key
  environment public.environment_type NOT NULL DEFAULT 'sandbox',
  ip_whitelist TEXT[] DEFAULT '{}',
  rate_limit_per_minute INT NOT NULL DEFAULT 60,
  status VARCHAR(30) NOT NULL DEFAULT 'active',
  last_used_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Merchant Webhook Subscriptions
CREATE TABLE IF NOT EXISTS public.webhook_endpoints (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_type VARCHAR(50) NOT NULL, -- merchant, reseller, partner
  owner_id UUID NOT NULL,
  url TEXT NOT NULL,
  secret_reference VARCHAR(255) NOT NULL, -- Signature HMAC Secret ID
  events TEXT[] NOT NULL DEFAULT '{"*"}', -- e.g. transaction.success, payment.paid
  environment public.environment_type NOT NULL DEFAULT 'sandbox',
  status VARCHAR(30) NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Webhook Outbox & Event Delivery Journal
CREATE TABLE IF NOT EXISTS public.webhook_deliveries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  endpoint_id UUID NOT NULL REFERENCES public.webhook_endpoints(id) ON DELETE CASCADE,
  event_type VARCHAR(100) NOT NULL,
  event_id VARCHAR(100) NOT NULL,
  attempt_number INT NOT NULL DEFAULT 1,
  payload JSONB NOT NULL,
  request_headers JSONB,
  response_status INT,
  response_body TEXT,
  status VARCHAR(30) NOT NULL DEFAULT 'pending', -- pending, delivered, failed, scheduled_retry
  next_retry_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_webhook_event_attempt UNIQUE (endpoint_id, event_id, attempt_number)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_api_keys_hash ON public.api_keys(key_hash);
CREATE INDEX IF NOT EXISTS idx_api_keys_owner ON public.api_keys(owner_type, owner_id);
CREATE INDEX IF NOT EXISTS idx_webhook_endpoints_owner ON public.webhook_endpoints(owner_type, owner_id);
CREATE INDEX IF NOT EXISTS idx_webhook_deliveries_pending ON public.webhook_deliveries(status, next_retry_at);

CREATE TRIGGER trg_api_keys_updated_at
BEFORE UPDATE ON public.api_keys
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_webhook_endpoints_updated_at
BEFORE UPDATE ON public.webhook_endpoints
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_webhook_deliveries_updated_at
BEFORE UPDATE ON public.webhook_deliveries
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
