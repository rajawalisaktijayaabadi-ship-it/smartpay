# Database Migrations Index

The database migrations follow a strictly ordered, deterministic sequence:

| Migration File | Domain |
| :--- | :--- |
| `0001_extensions_and_helpers.sql` | PostgreSQL extensions (`uuid-ossp`, `pgcrypto`), `set_updated_at()`, `generate_business_number()` |
| `0002_core_enums.sql` | Domain enums for accounts, transactions, payments, providers, tickets, risks |
| `0003_auth_profiles.sql` | User profiles integrated with Supabase Auth |
| `0004_roles_permissions.sql` | Granular Role-Based Access Control (RBAC) |
| `0005_organizations.sql` | Multi-tenant organization foundations |
| `0006_kyc.sql` | Identity & business verification registry |
| `0007_merchants_resellers_agents.sql` | Merchant B2B gateway, reseller master agency tree |
| `0008_wallets_and_ledger.sql` | Multi-currency wallet balance caches & double-entry journal entries |
| `0009_deposits_and_withdrawals.sql` | Deposit top-ups, bank payout destinations & withdrawals |
| `0010_products_and_variants.sql` | Categories, master products & nominal variant SKUs |
| `0011_providers_and_routes.sql` | Aggregator providers, credentials reference & failover routing engine |
| `0012_orders_and_transactions.sql` | Orders, real-time PPOB transactions, attempts & idempotency keys |
| `0013_payments_and_refunds.sql` | Payment methods, intents, gateway attempts & refunds |
| `0014_pricing_commission_promotions.sql` | Pricing rules, markup matrices, commissions & cashback campaigns |
| `0015_travel_and_bookings.sql` | Flight bookings, train tickets, and passenger manifest |
| `0016_settlement_and_reconciliation.sql` | Merchant settlements & automated daily provider reconciliation |
| `0017_notifications_and_support.sql` | Notifications, communication templates & helpdesk tickets |
| `0018_api_keys_and_webhooks.sql` | Hashed B2B API keys & webhook outbox with retry management |
| `0019_cms_and_ai.sql` | Content management system & Gemini AI assistant context |
| `0020_fraud_audit_and_settings.sql` | Security events, risk engine, audit logs & system settings |
| `0021_rls_security_policies.sql` | Row-Level Security policies across all sensitive tables |
| `0022_financial_functions_and_atomic_triggers.sql` | `credit_wallet()`, `debit_wallet()`, atomic ledger transactions |

## Applying Migrations

With Supabase CLI:
```bash
supabase db push
# or
supabase migration up
```
