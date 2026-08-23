import React from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Badge, StatusBadge } from '../../components/ui/badge';
import { WalletCard } from '../../components/ui/card';
import { AIInsightCard } from '../../components/ui/ai-insight-card';
import { formatRupiah } from '../../utils/formatting/currency';
import { formatIndonesianDate } from '../../utils/formatting/date';
import {
  Wallet,
  Zap,
  Smartphone,
  Flame,
  Droplet,
  Shield,
  Plane,
  Train,
  ArrowUpRight,
  PlusCircle,
  History,
  CheckCircle2,
  AlertCircle,
  CreditCard,
  Building2,
  Gamepad2,
  Tv,
} from 'lucide-react';
import { Transaction } from '../../types/transaction';
import { PPOBProduct } from '../../types/product';

interface CustomerDashboardViewProps {
  walletBalance: number;
  recentTransactions: Transaction[];
  popularProducts: PPOBProduct[];
  onNavigate: (route: string) => void;
  onTopUpClick: () => void;
  onProductClick: (product: PPOBProduct) => void;
}

export function CustomerDashboardView({
  walletBalance,
  recentTransactions,
  popularProducts,
  onNavigate,
  onTopUpClick,
  onProductClick,
}: CustomerDashboardViewProps) {
  const ppobShortcuts = [
    { label: 'Pulsa & Data', icon: Smartphone, color: 'from-blue-500 to-indigo-600', category: 'PULSA' },
    { label: 'Token PLN', icon: Zap, color: 'from-amber-500 to-orange-600', category: 'PLN_TOKEN' },
    { label: 'PDAM Air', icon: Droplet, color: 'from-cyan-500 to-blue-600', category: 'PDAM' },
    { label: 'BPJS Sehat', icon: Shield, color: 'from-emerald-500 to-teal-600', category: 'BPJS' },
    { label: 'Tiket Kereta', icon: Train, color: 'from-purple-500 to-pink-600', category: 'TRAIN' },
    { label: 'Tiket Pesawat', icon: Plane, color: 'from-sky-500 to-indigo-600', category: 'FLIGHT' },
  ];

  return (
    <div className="space-y-6">
      {/* Top Banner / Financial Summary Card */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Main Luxury Wallet Card */}
        <div className="lg:col-span-2">
          <WalletCard
            balance={walletBalance}
            pendingBalance={0}
            walletNumber="WAL-CUST-883921"
            onTopUp={onTopUpClick}
            onWithdraw={() => onNavigate('/customer/wallet')}
            onTransfer={() => onNavigate('/customer/wallet')}
          />
        </div>

        {/* Smart AI Financial Assistant Card */}
        <div className="lg:col-span-1 flex flex-col">
          <AIInsightCard
            title="Optimasi Pengeluaran PPOB"
            insight="Paket data Telkomsel 50GB sedang promo diskon 15%. Pembayaran PLN bulanan Anda diperkirakan jatuh tempo dalam 3 hari."
            category="recommendation"
            actionLabel="Beli Sekarang"
            onAction={() => onNavigate('/customer/ppob')}
            confidenceScore={98}
            timestamp="Update 2 menit lalu"
          />
        </div>
      </div>

      {/* PPOB & Digital Services Grid */}
      <div>
        <div className="flex items-center justify-between mb-3.5 px-1">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 tracking-tight">
              Layanan Digital & PPOB
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">Pilih produk dan bayar instan tanpa antre</p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onNavigate('/customer/ppob')}
            className="text-indigo-600 dark:text-indigo-400 font-semibold"
            rightIcon={<ArrowUpRight className="w-3.5 h-3.5" />}
          >
            Lihat Semua
          </Button>
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-6 gap-3 sm:gap-4">
          {ppobShortcuts.map((item, idx) => {
            const Icon = item.icon;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  if (item.category === 'PULSA') {
                    onNavigate('/customer/mobile');
                  } else {
                    onNavigate('/customer/ppob');
                  }
                }}
                className="flex flex-col items-center p-4 bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl shadow-xs hover:shadow-sm hover:border-indigo-500/50 dark:hover:border-indigo-500/50 transition-all group cursor-pointer active:scale-95"
              >
                <div
                  className={`w-12 h-12 rounded-2xl bg-gradient-to-tr ${item.color} text-white flex items-center justify-center mb-2.5 shadow-sm group-hover:scale-105 transition-transform`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 text-center leading-tight">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Popular Products & Recent Transactions Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Popular Products */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="text-sm">Produk Terlaris</CardTitle>
            <CardDescription>Paling sering dibeli hari ini</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5 pt-0">
            {popularProducts.map((p) => (
              <div
                key={p.id}
                onClick={() => onProductClick(p)}
                className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 hover:bg-indigo-50/50 dark:hover:bg-indigo-950/30 border border-slate-100 dark:border-slate-800 transition-colors cursor-pointer"
              >
                <div>
                  <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">{p.name}</div>
                  <div className="text-[10px] text-slate-500 font-mono mt-0.5">{p.code}</div>
                </div>
                <div className="text-right">
                  <div className="text-xs font-bold text-indigo-600 dark:text-indigo-400 font-mono">
                    {formatRupiah(p.customerPrice)}
                  </div>
                  <span className="text-[10px] text-slate-400">Instan</span>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Recent Transactions Table */}
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-sm">Riwayat Transaksi Terakhir</CardTitle>
              <CardDescription>Status pemrosesan transaksi secara realtime</CardDescription>
            </div>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => onNavigate('/customer/transactions')}
            >
              Semua
            </Button>
          </CardHeader>
          <CardContent className="pt-0 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400 font-medium pb-2">
                  <th className="py-2.5 px-2">No. Transaksi</th>
                  <th className="py-2.5 px-2">Kategori</th>
                  <th className="py-2.5 px-2">Nominal</th>
                  <th className="py-2.5 px-2">Status</th>
                  <th className="py-2.5 px-2 text-right">Waktu</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {recentTransactions.map((trx) => (
                  <tr key={trx.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="py-3 px-2 font-mono font-medium text-slate-900 dark:text-slate-100">
                      {trx.transactionNo}
                    </td>
                    <td className="py-3 px-2 text-slate-600 dark:text-slate-300">
                      {trx.productName || trx.category}
                    </td>
                    <td className="py-3 px-2 font-mono font-bold text-slate-900 dark:text-slate-100">
                      {formatRupiah(trx.totalAmount)}
                    </td>
                    <td className="py-3 px-2">
                      <StatusBadge status={trx.status} size="sm" />
                    </td>
                    <td className="py-3 px-2 text-right text-slate-400 font-mono">
                      {formatIndonesianDate(trx.createdAt, false)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
