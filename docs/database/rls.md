# Row-Level Security (RLS) Policy Guide

## RLS Architectural Philosophy

Row-Level Security (RLS) guarantees data privacy and tenant boundary enforcement directly in the PostgreSQL engine:

1. **Deny by Default**: Every user-facing and financial table has RLS enabled.
2. **Owner-Specific Filtering**: Authenticated users can only select and interact with rows where `user_id` matches their own verified JWT (`auth.uid()`).
3. **Role-Based Admin Bypass**: Platform administrators (`Super Admin`, `Admin`, `Finance`, `Operations`) are granted authorized administrative oversight via PostgreSQL helper functions (`public.is_platform_admin()`).
4. **Server-Only Service Role**: Sensitive background processes (e.g. daily automated reconciliation, ledger settlement closures) run server-side using the Supabase Service Role client, which safely bypasses RLS in trusted server code only.

## Summary of Protected Tables

- `profiles`
- `wallets`, `ledger_accounts`, `ledger_transactions`, `ledger_entries`
- `deposits`, `settlement_accounts`, `withdrawals`
- `orders`, `transactions`, `transaction_attempts`
- `payment_intents`, `payment_attempts`, `refunds`
- `travel_searches`, `flight_bookings`, `train_bookings`, `passengers`
- `notifications`, `support_tickets`, `support_messages`
- `api_keys`, `webhook_endpoints`, `webhook_deliveries`
- `ai_conversations`, `ai_messages`, `ai_insights`
- `audit_logs`
