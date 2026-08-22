# SmartPay Database Architecture

## 1. Executive Summary

SmartPay uses **Supabase PostgreSQL** as its single, enterprise-grade relational data store and ledger engine. The database is architected with strict financial integrity, microsecond double-entry bookkeeping, multi-tenant agency hierarchy, intelligent routing, and role-based access control (RLS).

## 2. Core Principles

- **Financial Immutability**: Critical transaction journals, ledger entries, settlement batches, and audit logs are append-only.
- **Double-Entry Bookkeeping**: Every balance alteration produces matching debit and credit journal entries with balance snapshots before and after.
- **Precision Monetary Values**: All currency figures utilize PostgreSQL `NUMERIC(18, 4)` to prevent floating-point precision loss.
- **UUID Primary Keys**: Eliminates enumeration vulnerabilities and enables offline ID generation.
- **Zero Raw Secrets**: API keys are stored via SHA-256 digests; aggregator credentials use KMS/server reference abstractions.
- **Row-Level Security (RLS)**: Enforces end-user, merchant, and agency data isolation directly in the database engine.
- **Microservice-Ready Separation**: Clear schema boundaries between Auth, Wallets, Catalog, Routing, Travel, Payments, and CMS.
