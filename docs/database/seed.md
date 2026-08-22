# Database Seed Guide

## Development Seed Data Overview

The `supabase/seed.sql` script sets up initial master data for development and testing:

1. **System Roles**: Super Admin, Admin, Finance, Operations, Support, Developer, Auditor, Merchant, Reseller, Agent, Customer.
2. **System Permissions**: 20 granular permission codes across dashboard, user, wallet, transaction, provider, product, pricing, merchant, reseller, report, and audit scopes.
3. **Core PPOB & Travel Categories**: Pulsa, Paket Data, PLN, Voucher Game, E-Money, PDAM, BPJS, Internet & TV, Flight, Train.
4. **Pricing Tier Levels**: Retail, Bronze, Silver, Gold, Platinum VIP.
5. **Indonesian Payment Methods**: QRIS Dinamis, BCA VA, Mandiri VA, BRI VA, BNI VA, GoPay, OVO, DANA, ShopeePay, Indomaret, Alfamart, Wallet Balance.
6. **System Settings**: Application branding, currency default, minimum/maximum limits, and Gemini AI Copilot configuration.
7. **FAQ Content**: Initial user helpdesk FAQ entries.

## Executing the Seed

```bash
supabase db reset
# or
psql -h <host> -U postgres -d postgres -f supabase/seed.sql
```
