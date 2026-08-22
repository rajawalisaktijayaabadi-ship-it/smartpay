-- ============================================================================
-- 0021_rls_security_policies.sql
-- Production Row-Level Security (RLS) & Role-Based Isolation Policies
-- ============================================================================

-- Enable RLS on all sensitive tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kyc_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kyc_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.merchants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.merchant_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resellers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wallets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ledger_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ledger_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ledger_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.deposits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.settlement_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.withdrawals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transaction_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_intents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.refunds ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.travel_searches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.flight_bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.train_bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.passengers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.settlements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.api_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.webhook_endpoints ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.webhook_deliveries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_insights ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.system_settings ENABLE ROW LEVEL SECURITY;

-- Helper functions for RLS inspection
CREATE OR REPLACE FUNCTION public.current_profile_id()
RETURNS UUID
LANGUAGE sql
STABLE
AS $$
  SELECT id FROM public.profiles WHERE user_id = auth.uid() LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.is_platform_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles ur
    JOIN public.roles r ON ur.role_id = r.id
    WHERE ur.user_id = public.current_profile_id()
      AND r.name IN ('Super Admin', 'Admin', 'Finance', 'Operations')
  );
$$;

-- ----------------------------------------------------------------------------
-- PROFILES POLICIES
-- ----------------------------------------------------------------------------
CREATE POLICY "Users can view their own profile"
ON public.profiles FOR SELECT
USING (user_id = auth.uid() OR public.is_platform_admin());

CREATE POLICY "Users can update their own profile"
ON public.profiles FOR UPDATE
USING (user_id = auth.uid())
WITH CHECK (user_id = auth.uid());

CREATE POLICY "Platform admins can insert profiles"
ON public.profiles FOR INSERT
WITH CHECK (user_id = auth.uid() OR public.is_platform_admin());

-- ----------------------------------------------------------------------------
-- WALLETS & FINANCIALS POLICIES
-- ----------------------------------------------------------------------------
CREATE POLICY "Users can view their own wallets"
ON public.wallets FOR SELECT
USING (
  (owner_type = 'user' AND owner_id = public.current_profile_id())
  OR public.is_platform_admin()
);

CREATE POLICY "Users can view their own deposits"
ON public.deposits FOR SELECT
USING (user_id = public.current_profile_id() OR public.is_platform_admin());

CREATE POLICY "Users can view their own withdrawals"
ON public.withdrawals FOR SELECT
USING (user_id = public.current_profile_id() OR public.is_platform_admin());

-- ----------------------------------------------------------------------------
-- ORDERS & TRANSACTIONS POLICIES
-- ----------------------------------------------------------------------------
CREATE POLICY "Users can view their own orders"
ON public.orders FOR SELECT
USING (user_id = public.current_profile_id() OR public.is_platform_admin());

CREATE POLICY "Users can insert their own orders"
ON public.orders FOR INSERT
WITH CHECK (user_id = public.current_profile_id() OR public.is_platform_admin());

CREATE POLICY "Users can view their own transactions"
ON public.transactions FOR SELECT
USING (user_id = public.current_profile_id() OR public.is_platform_admin());

CREATE POLICY "Users can view their own payment intents"
ON public.payment_intents FOR SELECT
USING (user_id = public.current_profile_id() OR public.is_platform_admin());

-- ----------------------------------------------------------------------------
-- NOTIFICATIONS & SUPPORT POLICIES
-- ----------------------------------------------------------------------------
CREATE POLICY "Users can view their own notifications"
ON public.notifications FOR SELECT
USING (user_id = public.current_profile_id() OR public.is_platform_admin());

CREATE POLICY "Users can update their own notifications"
ON public.notifications FOR UPDATE
USING (user_id = public.current_profile_id());

CREATE POLICY "Users can view their own support tickets"
ON public.support_tickets FOR SELECT
USING (user_id = public.current_profile_id() OR public.is_platform_admin());

CREATE POLICY "Users can create their own support tickets"
ON public.support_tickets FOR INSERT
WITH CHECK (user_id = public.current_profile_id() OR public.is_platform_admin());

CREATE POLICY "Ticket participants can view messages"
ON public.support_messages FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.support_tickets t
    WHERE t.id = support_messages.ticket_id
      AND (t.user_id = public.current_profile_id() OR public.is_platform_admin())
  )
);

CREATE POLICY "Ticket participants can send messages"
ON public.support_messages FOR INSERT
WITH CHECK (
  sender_id = public.current_profile_id()
  AND EXISTS (
    SELECT 1 FROM public.support_tickets t
    WHERE t.id = support_messages.ticket_id
      AND (t.user_id = public.current_profile_id() OR public.is_platform_admin())
  )
);

-- ----------------------------------------------------------------------------
-- AI COPILOT POLICIES
-- ----------------------------------------------------------------------------
CREATE POLICY "Users can view their own AI conversations"
ON public.ai_conversations FOR SELECT
USING (user_id = public.current_profile_id() OR public.is_platform_admin());

CREATE POLICY "Users can manage their own AI conversations"
ON public.ai_conversations FOR ALL
USING (user_id = public.current_profile_id() OR public.is_platform_admin());

CREATE POLICY "Users can view their own AI messages"
ON public.ai_messages FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.ai_conversations c
    WHERE c.id = ai_messages.conversation_id
      AND (c.user_id = public.current_profile_id() OR public.is_platform_admin())
  )
);

CREATE POLICY "Users can insert their own AI messages"
ON public.ai_messages FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.ai_conversations c
    WHERE c.id = ai_messages.conversation_id
      AND (c.user_id = public.current_profile_id() OR public.is_platform_admin())
  )
);

-- ----------------------------------------------------------------------------
-- SYSTEM SETTINGS POLICIES
-- ----------------------------------------------------------------------------
CREATE POLICY "Public settings are visible to anyone"
ON public.system_settings FOR SELECT
USING (is_public = true OR public.is_platform_admin());
