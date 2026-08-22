# Entity Relationship Maps

## 1. Authentication & Organization Hierarchy
```text
auth.users (Supabase Auth)
    │
    ▼ (1:1)
public.profiles
    ├──────── (1:N) ──► user_roles ◄── (N:1) ── roles
    │                                              │
    │                                              ▼ (1:N)
    │                                         role_permissions
    │                                              ▲
    │                                              │ (N:1)
    │                                         permissions
    │
    ├──────── (1:N) ──► organization_members ◄── (N:1) ── organizations
    │
    ├──────── (1:1) ──► merchants ── (1:N) ── merchant_users
    │
    ├──────── (1:1) ──► resellers ── (1:N) ── resellers (Hierarchy)
    │                       │
    │                       └── (1:N) ──► agents
    │
    └──────── (1:1) ──► kyc_profiles ── (1:N) ── kyc_documents
```

## 2. Financial Ledger & Wallet Architecture
```text
profiles / merchants / resellers / agents
    │
    ▼ (1:1)
wallets (available_balance, pending_balance, hold_balance)
    │
    ├─ (1:N) ──► ledger_accounts (Asset, Liability, Equity, Revenue, Expense)
    │                 │
    │                 ▼ (1:N)
    │            ledger_entries (Immutable Debit / Credit lines)
    │                 ▲
    │                 │ (N:1)
    └─ (1:N) ──► ledger_transactions (Business journal headers)
```

## 3. Commerce, PPOB Catalog & Smart Routing
```text
product_categories
    │
    ▼ (1:N)
products
    │
    ▼ (1:N)
product_variants (SKUs)
    │
    ├─ (1:N) ──► provider_routes (Priority, Failover Matrix)
    │                 │
    │                 ▼ (N:1)
    │            providers (Digiflazz, VIP, IAK, Tripay, Xendit)
    │                 ▲
    │                 │ (1:N)
    └─ (1:N) ──► provider_products
```

## 4. Orders, Transactions & Payment Lifecycle
```text
orders (order_number, subtotal, fee, total)
    │
    ├─ (1:N) ──► transactions (MSISDN, serial_number, idempotency_key)
    │                 │
    │                 ├─ (1:N) ──► transaction_attempts (Retries & Switch Logs)
    │                 └─ (1:N) ──► refunds
    │
    └─ (1:N) ──► payment_intents (amount, expires_at)
                      │
                      └─ (1:N) ──► payment_attempts (QRIS, VA, E-Wallet)
                                        │
                                        ▼ (N:1)
                                   payment_methods
```
