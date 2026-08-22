-- ============================================================================
-- 0002_core_enums.sql
-- Stable PostgreSQL Domain Enums for Fintech & Core Systems
-- ============================================================================

-- User & Account Status
CREATE TYPE public.user_status AS ENUM (
  'active',
  'inactive',
  'suspended',
  'pending',
  'deleted'
);

-- KYC Verification Status
CREATE TYPE public.kyc_status AS ENUM (
  'draft',
  'submitted',
  'under_review',
  'approved',
  'rejected',
  'revision_required',
  'suspended'
);

-- Transaction Lifecycle Status
CREATE TYPE public.transaction_status AS ENUM (
  'initiated',
  'pending',
  'processing',
  'success',
  'failed',
  'expired',
  'cancelled',
  'refunded',
  'partially_refunded'
);

-- Payment Status
CREATE TYPE public.payment_status AS ENUM (
  'created',
  'pending',
  'processing',
  'success',
  'failed',
  'expired',
  'cancelled',
  'refunded',
  'partially_refunded'
);

-- Provider System Status
CREATE TYPE public.provider_status AS ENUM (
  'active',
  'inactive',
  'maintenance',
  'suspended'
);

-- Environment Target
CREATE TYPE public.environment_type AS ENUM (
  'sandbox',
  'production'
);

-- Settlement Status
CREATE TYPE public.settlement_status AS ENUM (
  'pending',
  'processing',
  'completed',
  'failed',
  'cancelled'
);

-- Refund Status
CREATE TYPE public.refund_status AS ENUM (
  'requested',
  'pending',
  'processing',
  'completed',
  'failed',
  'rejected'
);

-- Order Lifecycle Status
CREATE TYPE public.order_status AS ENUM (
  'draft',
  'pending',
  'paid',
  'processing',
  'completed',
  'cancelled',
  'failed',
  'refunded'
);

-- Double-Entry Ledger Entry Type
CREATE TYPE public.ledger_entry_type AS ENUM (
  'debit',
  'credit'
);

-- Value calculation type for markups & commissions
CREATE TYPE public.rate_calculation_type AS ENUM (
  'fixed',
  'percentage'
);

-- Support Ticket Priority
CREATE TYPE public.ticket_priority AS ENUM (
  'low',
  'medium',
  'high',
  'urgent'
);

-- Support Ticket Status
CREATE TYPE public.ticket_status AS ENUM (
  'open',
  'in_progress',
  'waiting_customer',
  'resolved',
  'closed'
);

-- Security/Risk Severity
CREATE TYPE public.risk_severity AS ENUM (
  'low',
  'medium',
  'high',
  'critical'
);
