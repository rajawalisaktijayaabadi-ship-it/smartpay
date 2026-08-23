import {
  LayoutDashboard,
  Wallet,
  Zap,
  Plane,
  CreditCard,
  History,
  Bot,
  Users,
  ShieldAlert,
  ShieldCheck,
  Server,
  Layers,
  FileSpreadsheet,
  Settings,
  Store,
  KeyRound,
  Webhook,
  DollarSign,
  TrendingUp,
  Award,
  Key,
  BookOpen,
  Smartphone,
} from 'lucide-react';
import { UserRole } from '../../constants/roles';

export interface NavItem {
  title: string;
  href: string;
  icon: any;
  badge?: string;
  role?: UserRole[];
}

export interface NavSection {
  title: string;
  items: NavItem[];
}

export const CUSTOMER_NAVIGATION: NavSection[] = [
  {
    title: 'Utama',
    items: [
      { title: 'Dashboard', href: '/customer', icon: LayoutDashboard },
      { title: 'Pulsa & Paket Data', href: '/customer/mobile', icon: Smartphone, badge: 'PROMPT 16' },
      { title: 'Dompet & Saldo', href: '/customer/wallet', icon: Wallet },
      { title: 'Produk PPOB', href: '/customer/ppob', icon: Zap, badge: 'Promo' },
      { title: 'Tiket & Travel', href: '/customer/travel', icon: Plane },
      { title: 'Riwayat Transaksi', href: '/customer/transactions', icon: History },
      { title: 'Smart AI Assistant', href: '/customer/ai-assistant', icon: Bot, badge: 'AI' },
    ],
  },
];

export const MERCHANT_NAVIGATION: NavSection[] = [
  {
    title: 'Payment Gateway',
    items: [
      { title: 'Ringkasan Merchant', href: '/merchant', icon: Store },
      { title: 'Transaksi Masuk', href: '/merchant/payments', icon: CreditCard },
      { title: 'Payment Links', href: '/merchant/payment-links', icon: Zap },
      { title: 'Penarikan (Settlement)', href: '/merchant/settlements', icon: DollarSign },
    ],
  },
  {
    title: 'Integrasi & API',
    items: [
      { title: 'API Keys', href: '/merchant/api-keys', icon: KeyRound },
      { title: 'Webhook Endpoints', href: '/merchant/webhooks', icon: Webhook },
      { title: 'Analitik Penjualan', href: '/merchant/analytics', icon: TrendingUp },
    ],
  },
];

export const RESELLER_NAVIGATION: NavSection[] = [
  {
    title: 'Master Keagenan',
    items: [
      { title: 'Performa Reseller', href: '/reseller', icon: Award },
      { title: 'Daftar Agen Aktif', href: '/reseller/agents', icon: Users },
      { title: 'Komisi & Bagi Hasil', href: '/reseller/commissions', icon: DollarSign },
      { title: 'Setting Markup Harga', href: '/reseller/markup-rules', icon: Settings },
    ],
  },
];

export const ADMIN_NAVIGATION: NavSection[] = [
  {
    title: 'PPOB & Payment Engine',
    items: [
      { title: 'Pulsa & Data CMS', href: '/admin/mobile', icon: Smartphone, badge: 'PROMPT 16' },
      { title: 'PPOB Core Engine', href: '/admin/ppob', icon: Zap, badge: 'PROMPT 15' },
      { title: 'Payment Routing & Failover', href: '/admin/routing', icon: Layers, badge: 'PROMPT 14' },
      { title: 'Provider Gateway Hub', href: '/admin/providers', icon: Server, badge: '4 Aktif' },
      { title: 'Metode Pembayaran', href: '/admin/payment-methods', icon: CreditCard },
      { title: 'Transaction Engine', href: '/admin/transaction-engine', icon: Zap },
    ],
  },
  {
    title: 'Keamanan & Tata Kelola',
    items: [
      { title: 'Pusat Keamanan & RBAC', href: '/admin/security', icon: ShieldCheck, badge: 'RBAC' },
      { title: 'Admin Overview', href: '/admin', icon: LayoutDashboard },
      { title: 'Double-Entry Ledger', href: '/admin/ledger-audit', icon: BookOpen, badge: 'Audit' },
      { title: 'Deteksi Risiko & Fraud', href: '/admin/fraud-risk', icon: ShieldAlert },
    ],
  },
  {
    title: 'Pengguna & Akun',
    items: [
      { title: 'Semua Pengguna & KYC', href: '/admin/users', icon: Users },
      { title: 'Konfigurasi Sistem', href: '/admin/system-settings', icon: Settings },
    ],
  },
];
