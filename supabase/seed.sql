-- ============================================================================
-- seed.sql
-- Deterministic, Safe Development Seed Data (Never contains live production keys)
-- ============================================================================

-- 1. ROLES
INSERT INTO public.roles (name, description) VALUES
('Super Admin', 'Platform root administrator with comprehensive unrestricted access'),
('Admin', 'Operations and management platform administrator'),
('Finance', 'Financial reconciliation, settlements, payouts and balance auditing'),
('Operations', 'Provider routes, catalog inventory and ticket resolution team'),
('Support', 'Customer care helpdesk agent and ticket handling'),
('Developer', 'Technical integrator, API keys and sandbox simulator access'),
('Auditor', 'Read-only compliance and financial ledger audit inspector'),
('Merchant', 'B2B payment gateway merchant store owner'),
('Reseller', 'Master agency reseller with downline network hierarchy'),
('Agent', 'Retail counter agent outlet'),
('Customer', 'Direct end-user consumer account')
ON CONFLICT (name) DO NOTHING;

-- 2. PERMISSIONS
INSERT INTO public.permissions (code, name, description) VALUES
('dashboard.view', 'View Dashboard', 'Access operational and metric dashboards'),
('user.view', 'View Users', 'Inspect registered user profiles and status'),
('user.manage', 'Manage Users', 'Edit user roles, status and KYC authorizations'),
('wallet.view', 'View Wallets', 'View wallet accounts and snapshot balances'),
('wallet.manage', 'Manage Wallets', 'Perform manual credit, debit adjustments or holds'),
('transaction.view', 'View Transactions', 'Inspect real-time PPOB and payment transactions'),
('transaction.manage', 'Manage Transactions', 'Retry or re-route pending transactions'),
('transaction.refund', 'Refund Transactions', 'Approve and execute financial refunds'),
('provider.view', 'View Providers', 'Inspect B2B aggregators and routing priorities'),
('provider.manage', 'Manage Providers', 'Edit routes, timeout thresholds and failovers'),
('product.view', 'View Products', 'Browse catalog items and nominal variants'),
('product.manage', 'Manage Products', 'Configure SKUs, pricing and stock statuses'),
('pricing.view', 'View Pricing', 'Inspect tiered markups and commission matrix'),
('pricing.manage', 'Manage Pricing', 'Update percentage and fixed margin rules'),
('merchant.view', 'View Merchants', 'Inspect registered merchant organizations'),
('merchant.manage', 'Manage Merchants', 'Approve merchant accounts and API configurations'),
('reseller.view', 'View Resellers', 'Inspect reseller network hierarchy and tiers'),
('reseller.manage', 'Manage Resellers', 'Configure agency tiers and downline commissions'),
('report.view', 'View Reports', 'Generate daily settlement and financial reports'),
('audit.view', 'View Audit Logs', 'Inspect immutable audit trail and security logs')
ON CONFLICT (code) DO NOTHING;

-- 3. PRODUCT CATEGORIES
INSERT INTO public.product_categories (name, slug, description, sort_order) VALUES
('Pulsa Seluler', 'pulsa', 'Isi ulang pulsa reguler semua operator Indonesia', 1),
('Paket Data', 'paket-data', 'Paket kuota internet 4G/5G super cepat', 2),
('Token & Tagihan PLN', 'pln', 'Token listrik prabayar dan tagihan pascabayar PLN', 3),
('Voucher Game', 'voucher-game', 'Top up diamond Mobile Legends, FF, PUBG & Steam', 4),
('Uang Elektronik', 'e-money', 'Top up saldo GoPay, OVO, DANA, ShopeePay, Maxim', 5),
('PDAM Air Minum', 'pdam', 'Pembayaran tagihan air PDAM seluruh Indonesia', 6),
('BPJS Kesehatan', 'bpjs', 'Iuran bulanan BPJS Kesehatan keluarga dan badan usaha', 7),
('Internet & TV Kabel', 'internet-tv', 'Tagihan Indihome, FirstMedia, MyRepublic, MNC Play', 8),
('Tiket Pesawat', 'flight', 'Pemesanan tiket pesawat domestik dan internasional', 9),
('Tiket Kereta Api', 'train', 'Reservasi resmi tiket Kereta Api Indonesia (KAI)', 10)
ON CONFLICT (slug) DO NOTHING;

-- 4. PRICING LEVELS
INSERT INTO public.pricing_levels (code, name, description) VALUES
('RETAIL', 'Harga Retail Konsumen', 'Harga dasar publik untuk pengguna umum'),
('BRONZE', 'Reseller Bronze', 'Markup minimal dengan deposit saldo awal < 1jt'),
('SILVER', 'Reseller Silver', 'Harga grosir untuk deposit saldo 1jt - 5jt'),
('GOLD', 'Reseller Gold', 'Harga distributor untuk agen deposit > 5jt'),
('PLATINUM', 'Reseller Platinum VIP', 'Harga termurah khusus mitra H2H Host-to-Host')
ON CONFLICT (code) DO NOTHING;

-- 5. PAYMENT METHODS
INSERT INTO public.payment_methods (code, name, category, fee_fixed, fee_percentage, min_amount, max_amount, sort_order) VALUES
('QRIS', 'QRIS Dinamis (Semua E-Wallet & Bank)', 'QRIS', 0.0000, 0.0070, 1000.0000, 10000000.0000, 1),
('VA_BCA', 'BCA Virtual Account', 'VIRTUAL_ACCOUNT', 2500.0000, 0.0000, 10000.0000, 50000000.0000, 2),
('VA_MANDIRI', 'Mandiri Virtual Account', 'VIRTUAL_ACCOUNT', 2500.0000, 0.0000, 10000.0000, 50000000.0000, 3),
('VA_BRI', 'BRI BRIVA', 'VIRTUAL_ACCOUNT', 2000.0000, 0.0000, 10000.0000, 50000000.0000, 4),
('VA_BNI', 'BNI Virtual Account', 'VIRTUAL_ACCOUNT', 2000.0000, 0.0000, 10000.0000, 50000000.0000, 5),
('GOPAY', 'GoPay Instant Checkout', 'EWALLET', 1000.0000, 0.0150, 5000.0000, 5000000.0000, 6),
('OVO', 'OVO Direct Debit', 'EWALLET', 1000.0000, 0.0150, 5000.0000, 5000000.0000, 7),
('DANA', 'DANA Wallet', 'EWALLET', 1000.0000, 0.0150, 5000.0000, 5000000.0000, 8),
('SHOPEEPAY', 'ShopeePay', 'EWALLET', 1000.0000, 0.0150, 5000.0000, 5000000.0000, 9),
('INDOMARET', 'Gerai Indomaret / Ceriamart', 'RETAIL_OUTLET', 3500.0000, 0.0000, 10000.0000, 2500000.0000, 10),
('ALFAMART', 'Gerai Alfamart / Alfamidi', 'RETAIL_OUTLET', 3500.0000, 0.0000, 10000.0000, 2500000.0000, 11),
('WALLET_BALANCE', 'Saldo SmartPay Wallet', 'WALLET_BALANCE', 0.0000, 0.0000, 100.0000, 100000000.0000, 12)
ON CONFLICT (code) DO NOTHING;

-- 6. SYSTEM SETTINGS
INSERT INTO public.system_settings (key, value, value_type, category, description, is_public) VALUES
('app.name', '"SmartPay Enterprise Fintech"', 'string', 'GENERAL', 'Nama resmi platform fintech', true),
('app.currency', '"IDR"', 'string', 'GENERAL', 'Mata uang default transaksi', true),
('app.maintenance_mode', 'false', 'boolean', 'GENERAL', 'Status pemeliharaan platform', true),
('limits.deposit.min', '10000', 'number', 'TRANSACTION', 'Batas nominal minimum top-up deposit', true),
('limits.deposit.max', '50000000', 'number', 'TRANSACTION', 'Batas nominal maksimum top-up deposit', true),
('limits.withdrawal.min', '50000', 'number', 'SETTLEMENT', 'Batas minimum penarikan saldo ke rekening', true),
('security.otp_expiry_seconds', '300', 'number', 'SECURITY', 'Masa berlaku kode OTP verifikasi', false),
('ai.copilot_enabled', 'true', 'boolean', 'GENERAL', 'Fitur AI Copilot Finansial Gemini aktif', true)
ON CONFLICT (key) DO NOTHING;

-- 7. CMS FAQ
INSERT INTO public.cms_faq (question, answer, category, sort_order) VALUES
('Bagaimana cara melakukan deposit saldo?', 'Anda dapat melakukan deposit melalui menu Top Up Saldo, memilih nominal dan metode pembayaran seperti QRIS atau Virtual Account bank.', 'DEPOSIT', 1),
('Berapa lama transaksi PPOB diproses?', 'Transaksi PPOB diproses secara otomatis dan instan dalam rentang waktu 3-15 detik melalui multi-route aggregator cerdas.', 'TRANSAKSI', 2),
('Apakah saldo saya aman di SmartPay?', 'Seluruh transaksi dicatat dengan standar akuntansi double-entry ledger immutable, proteksi enkripsi bank-grade dan verifikasi 2FA.', 'KEAMANAN', 3);
