# SmartPay Database Schema Reference

## Table Catalog

| Schema Group | Table Name | Purpose |
| :--- | :--- | :--- |
| **Auth & Identity** | `profiles` | User profiles integrated with Supabase Auth |
| | `roles` | RBAC roles (Super Admin, Admin, Finance, Merchant, Reseller, Customer) |
| | `permissions` | Granular capability codes |
| | `user_roles` | User to role mapping |
| | `role_permissions` | Role to permission mapping |
| **Multi-Tenancy** | `organizations` | Platform, Merchant, Partner, and Enterprise organizations |
| | `organization_members`| Team membership and roles |
| | `merchants` | B2B payment gateway merchant entities |
| | `resellers` | Master agency hierarchical network |
| | `agents` | Retail counter downline agents |
| **KYC & Compliance** | `kyc_profiles` | Formal identity & tax verification data |
| | `kyc_documents` | KTP, Selfie, NPWP storage references |
| **Financial Ledger** | `wallets` | Balance snapshot and lock state |
| | `ledger_accounts` | Double-entry chart of accounts (Asset, Liability, Equity, Revenue, Expense) |
| | `ledger_transactions`| Journal transaction headers |
| | `ledger_entries` | Immutable line-item debits & credits |
| | `deposits` | Top-up deposit funding flows |
| | `settlement_accounts` | Verified bank accounts for payouts |
| | `withdrawals` | Disbursement and payout records |
| **Catalog & Products** | `product_categories`| Pulsa, Data, PLN, Game, E-Money, PDAM, Travel |
| | `products` | Master brand and service definitions |
| | `product_variants` | Nominal SKUs (e.g. Pulsa 5k, 10k, Data 10GB) |
| **Routing & Providers** | `providers` | B2B aggregators (Digiflazz, VIP, IAK, Tripay, Xendit) |
| | `provider_credentials`| Server-side credential references |
| | `provider_products` | Provider SKU and cost matrix |
| | `provider_routes` | Priority, failover rules, and routing conditions |
| **Orders & Commerce** | `orders` | Master checkout and billing orders |
| | `transactions` | Real-time PPOB & service transactions |
| | `transaction_attempts`| Gateway execution history and failover logs |
| | `idempotency_keys` | Duplicate submission prevention |
| **Payments & Refunds** | `payment_methods` | QRIS, Virtual Accounts, E-Wallets, Retail Outlets |
| | `payment_intents` | Checkout payment sessions |
| | `payment_attempts` | QRIS strings, VA numbers, and gateway states |
| | `refunds` | Reversal and refund records |
| **Pricing & Promos** | `pricing_levels` | Retail, Bronze, Silver, Gold, Platinum VIP |
| | `pricing_rules` | Margin rules (fixed and percentage) |
| | `commission_rules` | Reseller downline kickback commission matrix |
| | `promotions` | Discount codes, usage quotas, and validity periods |
| | `cashback_rules` | Automated customer incentive rules |
| **Travel Tech** | `travel_searches` | Cached route inquiries and flight/train lookups |
| | `flight_bookings` | Airline GDS reservations and PNR tickets |
| | `train_bookings` | KAI booking codes and wagon allocations |
| | `passengers` | Passenger manifests and identity documents |
| **Settlement & Recon** | `settlements` | Scheduled merchant payouts |
| | `reconciliation_runs` | Automated daily reconciliation jobs |
| | `reconciliation_items`| Discrepancy resolution register |
| **Developer & API** | `api_keys` | SHA-256 hashed B2B client keys |
| | `webhook_endpoints` | Merchant webhook callback URLs |
| | `webhook_deliveries` | Reliable delivery queue with exponential retry |
| **Support & Comm** | `notifications` | In-app, push, and transactional notifications |
| | `notification_templates`| Email, SMS, WhatsApp templates |
| | `support_tickets` | Customer service helpdesk tickets |
| | `support_messages` | Helpdesk conversation threads |
| **CMS & AI** | `cms_pages` | Dynamic content pages (Terms, Privacy, FAQs) |
| | `cms_banners` | Home hero carousel and promotional banners |
| | `cms_faq` | Frequently asked questions |
| | `ai_conversations` | Fintech Copilot chat sessions |
| | `ai_messages` | Gemini AI contextual interaction logs |
| | `ai_insights` | Automated financial insights and anomaly alerts |
| **Security & System** | `security_events` | Login tracking and suspicious behavior logs |
| | `risk_events` | Real-time transaction fraud scoring |
| | `audit_logs` | Immutable audit trail (Who, What, When, Old/New data) |
| | `system_settings` | Non-secret platform feature flags and limits |
