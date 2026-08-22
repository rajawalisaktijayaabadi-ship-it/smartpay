import React, { useState } from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, StatCard, WalletCard } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import { DataTable, Column } from '../../components/ui/data-table';
import { FilterBar, FilterChip } from '../../components/ui/filter-bar';
import { formatRupiah } from '../../utils/formatting/currency';
import { formatIndonesianDate } from '../../utils/formatting/date';
import { LedgerEntry, LedgerEntryType } from '../../types/wallet';
import {
  PlusCircle,
  ArrowDownLeft,
  ArrowUpRight,
  ShieldCheck,
  FileSpreadsheet,
  Download,
  Wallet,
  TrendingUp,
  CreditCard,
} from 'lucide-react';
import { emitToast } from '../../hooks/use-toast';

interface WalletViewProps {
  balance: number;
  ledgerEntries: LedgerEntry[];
  onTopUpClick: () => void;
}

export function WalletView({ balance, ledgerEntries, onTopUpClick }: WalletViewProps) {
  const [filterType, setFilterType] = useState<'ALL' | 'CREDIT' | 'DEBIT'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const totalCredit = ledgerEntries
    .filter((e) => e.type === LedgerEntryType.CREDIT)
    .reduce((acc, curr) => acc + curr.amount, 0);

  const totalDebit = ledgerEntries
    .filter((e) => e.type === LedgerEntryType.DEBIT)
    .reduce((acc, curr) => acc + curr.amount, 0);

  const filteredEntries = ledgerEntries.filter((entry) => {
    if (filterType !== 'ALL' && entry.type !== filterType) return false;
    if (searchQuery) {
      const matchDesc = entry.description.toLowerCase().includes(searchQuery.toLowerCase());
      const matchRef = entry.referenceId.toLowerCase().includes(searchQuery.toLowerCase());
      if (!matchDesc && !matchRef) return false;
    }
    return true;
  });

  const columns: Column<LedgerEntry>[] = [
    {
      key: 'type',
      header: 'Tipe Mutasi',
      render: (entry) => {
        const isCredit = entry.type === LedgerEntryType.CREDIT;
        return (
          <span
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-bold text-[10px] ${
              isCredit
                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                : 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-200 dark:border-rose-800'
            }`}
          >
            {isCredit ? <ArrowDownLeft className="w-3 h-3" /> : <ArrowUpRight className="w-3 h-3" />}
            {entry.type}
          </span>
        );
      },
    },
    {
      key: 'referenceId',
      header: 'ID Referensi',
      render: (entry) => (
        <span className="font-mono text-xs font-semibold text-slate-800 dark:text-slate-200">
          {entry.referenceId}
        </span>
      ),
    },
    {
      key: 'description',
      header: 'Deskripsi Transaksi',
      render: (entry) => (
        <span className="font-medium text-slate-900 dark:text-slate-100 text-xs">
          {entry.description}
        </span>
      ),
    },
    {
      key: 'amount',
      header: 'Nominal',
      align: 'right',
      render: (entry) => {
        const isCredit = entry.type === LedgerEntryType.CREDIT;
        return (
          <span
            className={`font-mono font-bold text-xs ${
              isCredit ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {isCredit ? '+' : '-'}
            {formatRupiah(entry.amount)}
          </span>
        );
      },
    },
    {
      key: 'balanceAfter',
      header: 'Saldo Akhir',
      align: 'right',
      render: (entry) => (
        <span className="font-mono font-semibold text-xs text-slate-700 dark:text-slate-300">
          {formatRupiah(entry.balanceAfter)}
        </span>
      ),
    },
    {
      key: 'createdAt',
      header: 'Waktu Transaksi',
      align: 'right',
      render: (entry) => (
        <span className="text-slate-400 font-mono text-[11px]">
          {formatIndonesianDate(entry.createdAt)}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Wallet Balance Hero Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2">
          <WalletCard
            balance={balance}
            pendingBalance={0}
            walletNumber="WAL-CUST-883921"
            onTopUp={onTopUpClick}
            onWithdraw={() => {
              emitToast({
                title: 'Tarik Dana',
                description: 'Fitur penarikan saldo instan ke 140+ bank aktif.',
                type: 'info',
              });
            }}
            onTransfer={() => {
              emitToast({
                title: 'Transfer Saldo',
                description: 'Kirim saldo sesama pengguna SmartPay bebas biaya.',
                type: 'info',
              });
            }}
          />
        </div>

        <div className="flex flex-col gap-4 justify-between">
          <StatCard
            title="Total Dana Masuk (Credit)"
            value={formatRupiah(totalCredit)}
            trend="up"
            change="+12.4%"
            timeframe="Bulan ini"
            icon={<ArrowDownLeft className="w-5 h-5 text-emerald-600" />}
          />
          <StatCard
            title="Total Pengeluaran (Debit)"
            value={formatRupiah(totalDebit)}
            trend="neutral"
            timeframe="Bulan ini"
            icon={<ArrowUpRight className="w-5 h-5 text-rose-600" />}
          />
        </div>
      </div>

      {/* Filter Toolbar */}
      <FilterBar
        activeFiltersCount={filterType !== 'ALL' || searchQuery ? 1 : 0}
        onReset={() => {
          setFilterType('ALL');
          setSearchQuery('');
        }}
      >
        <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
          <button
            type="button"
            onClick={() => setFilterType('ALL')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              filterType === 'ALL'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            Semua Mutasi
          </button>
          <button
            type="button"
            onClick={() => setFilterType('CREDIT')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              filterType === 'CREDIT'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            Dana Masuk (Credit)
          </button>
          <button
            type="button"
            onClick={() => setFilterType('DEBIT')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              filterType === 'DEBIT'
                ? 'bg-rose-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            Pengeluaran (Debit)
          </button>
        </div>
      </FilterBar>

      {/* Ledger History Data Table */}
      <DataTable
        columns={columns}
        data={filteredEntries}
        keyExtractor={(row) => row.id}
        searchable
        searchPlaceholder="Cari referensi atau deskripsi transaksi..."
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              emitToast({
                title: 'Ekspor Rekening Koran',
                description: 'Laporan mutasi PDF & CSV siap diunduh.',
                type: 'success',
              });
            }}
            leftIcon={<Download className="w-3.5 h-3.5" />}
          >
            Ekspor Laporan
          </Button>
        }
      />
    </div>
  );
}
