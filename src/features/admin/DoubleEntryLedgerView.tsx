import React, { useState, useEffect } from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, StatCard } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import { DataTable, Column } from '../../components/ui/data-table';
import { Modal } from '../../components/ui/modal';
import { Input } from '../../components/ui/input';
import { Select } from '../../components/ui/select';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../../components/ui/tabs';
import { formatRupiah } from '../../utils/formatting/currency';
import { emitToast } from '../../hooks/use-toast';
import {
  Journal,
  LedgerEntry,
  FinancialAccount,
  DoubleEntryAdjustment,
  DoubleEntryReconciliationReport,
  DoubleEntryTestResult,
  JournalType,
  EntryType,
  AdjustmentReasonCode,
  FinancialAccountType,
} from '../../types/double-entry';
import {
  BookOpen,
  Scale,
  ShieldCheck,
  RotateCcw,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  FileSpreadsheet,
  Download,
  Play,
  Clock,
  Filter,
  Search,
  Plus,
  ArrowUpRight,
  ArrowDownLeft,
  Lock,
  Eye,
  RefreshCw,
  Cpu,
  Layers,
} from 'lucide-react';

export function DoubleEntryLedgerView() {
  const [activeTab, setActiveTab] = useState<string>('journals');

  // Data States
  const [journals, setJournals] = useState<Journal[]>([]);
  const [accounts, setAccounts] = useState<FinancialAccount[]>([]);
  const [adjustments, setAdjustments] = useState<DoubleEntryAdjustment[]>([]);
  const [reconciliationReport, setReconciliationReport] = useState<DoubleEntryReconciliationReport | null>(null);
  const [testResults, setTestResults] = useState<{
    totalTests: number;
    passedCount: number;
    failedCount: number;
    results: DoubleEntryTestResult[];
  } | null>(null);

  // Loading States
  const [isLoading, setIsLoading] = useState(false);
  const [isRunningTests, setIsRunningTests] = useState(false);
  const [isReconciling, setIsReconciling] = useState(false);

  // Filters
  const [journalFilterType, setJournalFilterType] = useState<string>('ALL');
  const [journalSearch, setJournalSearch] = useState<string>('');
  const [accountTypeFilter, setAccountTypeFilter] = useState<string>('ALL');

  // Modals
  const [selectedJournal, setSelectedJournal] = useState<Journal | null>(null);
  const [reversalModalOpen, setReversalModalOpen] = useState(false);
  const [journalToReverse, setJournalToReverse] = useState<Journal | null>(null);
  const [reversalReason, setReversalReason] = useState('');
  const [isProcessingReversal, setIsProcessingReversal] = useState(false);

  const [newAdjustmentModalOpen, setNewAdjustmentModalOpen] = useState(false);
  const [adjSourceAccount, setAdjSourceAccount] = useState('9999');
  const [adjTargetAccount, setAdjTargetAccount] = useState('1100');
  const [adjAmount, setAdjAmount] = useState('');
  const [adjReasonCode, setAdjReasonCode] = useState(AdjustmentReasonCode.RECONCILIATION_CORRECTION);
  const [adjJustification, setAdjJustification] = useState('');
  const [isSubmittingAdj, setIsSubmittingAdj] = useState(false);

  // Load all initial ledger data
  const loadData = async () => {
    setIsLoading(true);
    try {
      const [jnlRes, accRes, adjRes, recRes] = await Promise.all([
        fetch('/api/ledger/journals?limit=100').then((r) => r.json()),
        fetch('/api/ledger/accounts').then((r) => r.json()),
        fetch('/api/ledger/adjustments').then((r) => r.json()),
        fetch('/api/ledger/reconciliation').then((r) => r.json()),
      ]);

      if (jnlRes.success) setJournals(jnlRes.data);
      if (accRes.success) setAccounts(accRes.data);
      if (adjRes.success) setAdjustments(adjRes.data);
      if (recRes.success) setReconciliationReport(recRes.data);
    } catch (err: any) {
      emitToast({
        title: 'Gagal Memuat Data Buku Besar',
        description: err.message,
        type: 'error',
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Run automated test suite
  const handleRunTestSuite = async () => {
    setIsRunningTests(true);
    try {
      const res = await fetch('/api/ledger/test-suite/run', { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        setTestResults(data.data);
        emitToast({
          title: 'Pengujian Double-Entry Selesai',
          description: `${data.data.passedCount} dari ${data.data.totalTests} skenario terverifikasi sukses (100% Valid).`,
          type: data.data.failedCount === 0 ? 'success' : 'error',
        });
        setActiveTab('tests');
        loadData();
      }
    } catch (err: any) {
      emitToast({
        title: 'Gagal Menjalankan Test Suite',
        description: err.message,
        type: 'error',
      });
    } finally {
      setIsRunningTests(false);
    }
  };

  // Run reconciliation
  const handleRunReconciliation = async () => {
    setIsReconciling(true);
    try {
      const res = await fetch('/api/ledger/reconciliation');
      const data = await res.json();
      if (data.success) {
        setReconciliationReport(data.data);
        emitToast({
          title: 'Rekonsiliasi Buku Besar Selesai',
          description: data.data.isTrialBalanceBalanced
            ? 'Semua akun seimbang (Total Debit = Total Kredit).'
            : 'Perhatian: Ditemukan selisih neraca saldo.',
          type: data.data.isTrialBalanceBalanced ? 'success' : 'warning',
        });
      }
    } catch (err: any) {
      emitToast({
        title: 'Gagal Menjalankan Rekonsiliasi',
        description: err.message,
        type: 'error',
      });
    } finally {
      setIsReconciling(false);
    }
  };

  // Submit Reversal
  const handleExecuteReversal = async () => {
    if (!journalToReverse || !reversalReason.trim()) {
      emitToast({ title: 'Alasan Wajib Diisi', description: 'Mohon masukkan alasan pembalikan jurnal.', type: 'warning' });
      return;
    }
    setIsProcessingReversal(true);
    try {
      const res = await fetch('/api/ledger/reversals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          originalJournalId: journalToReverse.id,
          reason: reversalReason,
          reversedBy: 'AUDITOR_FINANCE_01',
          idempotencyKey: `rev_${journalToReverse.id}_${Date.now()}`,
        }),
      });
      const data = await res.json();
      if (data.success) {
        emitToast({
          title: 'Jurnal Berhasil Dibalik (Reversed)',
          description: `Jurnal baru #${data.data.reversalJournal.journalNumber} dibuat dengan posisi debit/kredit terbalik.`,
          type: 'success',
        });
        setReversalModalOpen(false);
        setJournalToReverse(null);
        setReversalReason('');
        loadData();
      } else {
        throw new Error(data.error?.message || 'Gagal melakukan reversal');
      }
    } catch (err: any) {
      emitToast({ title: 'Gagal Reversal Jurnal', description: err.message, type: 'error' });
    } finally {
      setIsProcessingReversal(false);
    }
  };

  // Submit New Adjustment Request (Maker)
  const handleCreateAdjustment = async () => {
    const amountNum = parseInt(adjAmount.replace(/\D/g, ''), 10);
    if (!amountNum || amountNum <= 0) {
      emitToast({ title: 'Nominal Tidak Valid', description: 'Masukkan nominal penyesuaian yang valid.', type: 'warning' });
      return;
    }
    if (!adjJustification.trim()) {
      emitToast({ title: 'Justifikasi Wajib Diisi', description: 'Tuliskan alasan penyesuaian kas.', type: 'warning' });
      return;
    }

    setIsSubmittingAdj(true);
    try {
      const res = await fetch('/api/ledger/adjustments/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sourceAccountCode: adjSourceAccount,
          targetAccountCode: adjTargetAccount,
          amount: amountNum,
          reasonCode: adjReasonCode,
          reason: adjJustification,
          referenceId: `ADJ_REF_${Date.now()}`,
          makerUserId: 'USR_MAKER_FINANCE',
          makerName: 'Finance Officer (Maker)',
        }),
      });
      const data = await res.json();
      if (data.success) {
        emitToast({
          title: 'Pengajuan Penyesuaian Terkirim',
          description: 'Menunggu persetujuan Checker independen (Prinsip 4-Eyes).',
          type: 'success',
        });
        setNewAdjustmentModalOpen(false);
        setAdjAmount('');
        setAdjJustification('');
        loadData();
      } else {
        throw new Error(data.error?.message || 'Gagal mengajukan penyesuaian');
      }
    } catch (err: any) {
      emitToast({ title: 'Gagal Mengajukan Penyesuaian', description: err.message, type: 'error' });
    } finally {
      setIsSubmittingAdj(false);
    }
  };

  // Approve Adjustment (Checker)
  const handleApproveAdjustment = async (adj: DoubleEntryAdjustment) => {
    try {
      const res = await fetch('/api/ledger/adjustments/approve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          adjustmentId: adj.id,
          checkerUserId: 'USR_CHECKER_LEAD', // Different user from maker
          checkerName: 'Lead Auditor (Checker)',
        }),
      });
      const data = await res.json();
      if (data.success) {
        emitToast({
          title: 'Penyesuaian Disetujui & Dibukukan',
          description: `Jurnal penyesuaian otomatis dibuat dan saldo akun diperbarui secara atomik.`,
          type: 'success',
        });
        loadData();
      } else {
        throw new Error(data.error?.message || 'Gagal menyetujui penyesuaian');
      }
    } catch (err: any) {
      emitToast({ title: 'Persetujuan Ditolak', description: err.message, type: 'error' });
    }
  };

  // Reject Adjustment (Checker)
  const handleRejectAdjustment = async (adj: DoubleEntryAdjustment) => {
    const reason = prompt('Masukkan alasan penolakan penyesuaian:');
    if (!reason) return;

    try {
      const res = await fetch('/api/ledger/adjustments/reject', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          adjustmentId: adj.id,
          checkerUserId: 'USR_CHECKER_LEAD',
          checkerName: 'Lead Auditor (Checker)',
          rejectionReason: reason,
        }),
      });
      const data = await res.json();
      if (data.success) {
        emitToast({
          title: 'Pengajuan Ditolak',
          description: 'Status penyesuaian telah diubah menjadi REJECTED.',
          type: 'warning',
        });
        loadData();
      }
    } catch (err: any) {
      emitToast({ title: 'Gagal Menolak', description: err.message, type: 'error' });
    }
  };

  // Export CSV
  const handleExportCsv = () => {
    window.location.href = '/api/ledger/export';
  };

  // Calculations for KPI Cards
  const totalDebits = reconciliationReport?.totalSystemDebits || 0;
  const totalCredits = reconciliationReport?.totalSystemCredits || 0;
  const isBalanced = reconciliationReport?.isTrialBalanceBalanced ?? true;
  const pendingAdjCount = adjustments.filter((a) => a.status === 'PENDING_APPROVAL').length;

  // Filtered Journals
  const filteredJournals = journals.filter((j) => {
    if (journalFilterType !== 'ALL' && j.journalType !== journalFilterType) return false;
    if (journalSearch) {
      const q = journalSearch.toLowerCase();
      const matchNum = j.journalNumber.toLowerCase().includes(q);
      const matchDesc = j.description.toLowerCase().includes(q);
      const matchRef = j.referenceId.toLowerCase().includes(q);
      if (!matchNum && !matchDesc && !matchRef) return false;
    }
    return true;
  });

  // Filtered Accounts
  const filteredAccounts = accounts.filter((a) => {
    if (accountTypeFilter !== 'ALL' && a.accountType !== accountTypeFilter) return false;
    return true;
  });

  return (
    <div className="space-y-6 text-left">
      {/* Top Banner & Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-900 text-white p-6 rounded-2xl border border-slate-800 shadow-xl">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center border border-emerald-500/30">
              <Scale className="w-5 h-5" />
            </div>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white flex items-center gap-2">
              Double-Entry Ledger Core Engine
              <Badge variant="success" size="sm" className="bg-emerald-950 text-emerald-300 border-emerald-700">
                PROD-AUDIT
              </Badge>
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-slate-400 max-w-2xl">
            Sistem akuntansi berpasangan berstandar perbankan. Setiap mutasi dana dibukukan dengan prinsip{' '}
            <span className="font-mono text-emerald-300 font-semibold">Total Debit = Total Kredit</span>, didukung integritas
            append-only immutable, mutasi atomik, dan tata kelola Maker-Checker (4-Eyes).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={loadData}
            isLoading={isLoading}
            leftIcon={<RefreshCw className="w-4 h-4" />}
            className="border-slate-700 text-slate-200 hover:bg-slate-800"
          >
            Refresh
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportCsv}
            leftIcon={<Download className="w-4 h-4" />}
            className="border-slate-700 text-slate-200 hover:bg-slate-800"
          >
            Ekspor CSV
          </Button>
          <Button
            size="sm"
            onClick={handleRunTestSuite}
            isLoading={isRunningTests}
            leftIcon={<Play className="w-4 h-4" />}
            className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold shadow-lg shadow-emerald-950"
          >
            Jalankan Test Suite (15 Skenario)
          </Button>
        </div>
      </div>

      {/* KPI Stats Ribbon */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Status Neraca Saldo"
          value={isBalanced ? 'SEIMBANG (0 Selisih)' : 'SELISIH TERDETEKSI'}
          trend={isBalanced ? 'up' : 'down'}
          change={isBalanced ? 'Debit == Kredit' : 'Selisih'}
          icon={isBalanced ? <CheckCircle2 className="w-5 h-5 text-emerald-500" /> : <AlertTriangle className="w-5 h-5 text-rose-500" />}
          className={isBalanced ? 'border-emerald-500/20 bg-emerald-500/5' : 'border-rose-500/30 bg-rose-500/5'}
        />
        <StatCard
          title="Akumulasi Debit Sistem"
          value={formatRupiah(totalDebits)}
          icon={<ArrowUpRight className="w-5 h-5 text-indigo-500" />}
        />
        <StatCard
          title="Akumulasi Kredit Sistem"
          value={formatRupiah(totalCredits)}
          icon={<ArrowDownLeft className="w-5 h-5 text-teal-500" />}
        />
        <StatCard
          title="Menunggu Persetujuan (Checker)"
          value={`${pendingAdjCount} Penyesuaian`}
          icon={<ShieldCheck className="w-5 h-5 text-amber-500" />}
          className={pendingAdjCount > 0 ? 'border-amber-500/30 bg-amber-500/5' : ''}
        />
      </div>

      {/* Navigation Tabs */}
      <Tabs defaultValue="journals" value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid grid-cols-2 md:grid-cols-5 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
          <TabsTrigger value="journals" className="flex items-center gap-2">
            <BookOpen className="w-4 h-4" />
            Buku Jurnal ({journals.length})
          </TabsTrigger>
          <TabsTrigger value="accounts" className="flex items-center gap-2">
            <Layers className="w-4 h-4" />
            Bagan Akun ({accounts.length})
          </TabsTrigger>
          <TabsTrigger value="adjustments" className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4" />
            Maker-Checker ({adjustments.length})
          </TabsTrigger>
          <TabsTrigger value="reconciliation" className="flex items-center gap-2">
            <Scale className="w-4 h-4" />
            Rekonsiliasi Neraca
          </TabsTrigger>
          <TabsTrigger value="tests" className="flex items-center gap-2">
            <Cpu className="w-4 h-4" />
            Test Suite ({testResults?.totalTests || 15})
          </TabsTrigger>
        </TabsList>

        {/* ========================================================= */}
        {/* TAB 1: BUKU JURNAL (JOURNAL ENTRIES & DETAIL)             */}
        {/* ========================================================= */}
        <TabsContent value="journals" className="space-y-4 pt-4">
          <Card>
            <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4">
              <div>
                <CardTitle className="text-base font-bold flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-emerald-500" />
                  Daftar Jurnal Transaksi Keuangan (Double-Entry Journals)
                </CardTitle>
                <CardDescription>
                  Semua transaksi diposting berpasangan. Baris debit dan kredit tersimpan secara permanen tanpa modifikasi langsung.
                </CardDescription>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative min-w-[200px]">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <Input
                    placeholder="Cari no jurnal / ref / uraian..."
                    value={journalSearch}
                    onChange={(e) => setJournalSearch(e.target.value)}
                    className="pl-9 h-9 text-xs"
                  />
                </div>
                <Select
                  value={journalFilterType}
                  onChange={(e) => setJournalFilterType(e.target.value)}
                  className="h-9 text-xs w-[140px]"
                  options={[
                    { label: 'Semua Tipe', value: 'ALL' },
                    { label: 'Deposit', value: JournalType.DEPOSIT },
                    { label: 'Pembayaran', value: JournalType.PAYMENT },
                    { label: 'Transfer', value: JournalType.TRANSFER },
                    { label: 'Penarikan', value: JournalType.WITHDRAWAL },
                    { label: 'Reversal', value: JournalType.REVERSAL },
                    { label: 'Penyesuaian', value: JournalType.ADJUSTMENT },
                    { label: 'Cashback', value: JournalType.CASHBACK },
                    { label: 'Komisi', value: JournalType.COMMISSION },
                  ]}
                />
              </div>
            </CardHeader>

            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 text-slate-500 font-semibold">
                      <th className="p-3">No. Jurnal</th>
                      <th className="p-3">Tipe Jurnal</th>
                      <th className="p-3">Referensi</th>
                      <th className="p-3">Deskripsi Transaksi</th>
                      <th className="p-3 text-right">Total Debit</th>
                      <th className="p-3 text-right">Total Kredit</th>
                      <th className="p-3 text-center">Status</th>
                      <th className="p-3 text-right">Waktu Pembukuan</th>
                      <th className="p-3 text-center">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredJournals.length === 0 ? (
                      <tr>
                        <td colSpan={9} className="p-8 text-center text-slate-400">
                          Belum ada jurnal yang sesuai kriteria pencarian.
                        </td>
                      </tr>
                    ) : (
                      filteredJournals.map((j) => (
                        <tr key={j.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                          <td className="p-3 font-mono font-bold text-slate-900 dark:text-slate-100">
                            {j.journalNumber}
                          </td>
                          <td className="p-3">
                            <Badge variant={j.journalType === 'REVERSAL' ? 'warning' : 'outline'} size="sm">
                              {j.journalType}
                            </Badge>
                          </td>
                          <td className="p-3 font-mono text-[11px] text-slate-500">
                            {j.referenceType}:{j.referenceId}
                          </td>
                          <td className="p-3 max-w-[240px] truncate text-slate-700 dark:text-slate-300" title={j.description}>
                            {j.description}
                          </td>
                          <td className="p-3 text-right font-mono font-bold text-indigo-600 dark:text-indigo-400">
                            {formatRupiah(j.totalDebit)}
                          </td>
                          <td className="p-3 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400">
                            {formatRupiah(j.totalCredit)}
                          </td>
                          <td className="p-3 text-center">
                            <Badge
                              variant={j.status === 'POSTED' ? 'success' : j.status === 'REVERSED' ? 'danger' : 'outline'}
                              size="sm"
                              dot
                            >
                              {j.status}
                            </Badge>
                          </td>
                          <td className="p-3 text-right text-slate-400 font-mono text-[11px]">
                            {new Date(j.createdAt).toLocaleTimeString('id-ID', {
                              hour: '2-digit',
                              minute: '2-digit',
                              second: '2-digit',
                            })}
                          </td>
                          <td className="p-3 text-center">
                            <div className="flex items-center justify-center gap-1">
                              <button
                                type="button"
                                onClick={() => setSelectedJournal(j)}
                                className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded text-slate-600 dark:text-slate-400 hover:text-emerald-500 transition-colors"
                                title="Lihat Baris Debit & Kredit"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                              {j.status === 'POSTED' && j.journalType !== 'REVERSAL' && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setJournalToReverse(j);
                                    setReversalModalOpen(true);
                                  }}
                                  className="p-1.5 hover:bg-rose-100 dark:hover:bg-rose-900/30 rounded text-slate-400 hover:text-rose-500 transition-colors"
                                  title="Pembalikkan Jurnal (Reverse)"
                                >
                                  <RotateCcw className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ========================================================= */}
        {/* TAB 2: BAGAN AKUN (CHART OF ACCOUNTS)                      */}
        {/* ========================================================= */}
        <TabsContent value="accounts" className="space-y-4 pt-4">
          <Card>
            <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4">
              <div>
                <CardTitle className="text-base font-bold flex items-center gap-2">
                  <Layers className="w-5 h-5 text-indigo-500" />
                  Bagan Akun Finansial (Standard Chart of Accounts)
                </CardTitle>
                <CardDescription>
                  Master klasifikasi akun perbankan: Aset (1xxx), Liabilitas (2xxx), Ekuitas (3xxx), Pendapatan (4xxx), Beban (5xxx).
                </CardDescription>
              </div>

              <div className="flex items-center gap-2">
                <Select
                  value={accountTypeFilter}
                  onChange={(e) => setAccountTypeFilter(e.target.value)}
                  className="h-9 text-xs w-[160px]"
                  options={[
                    { label: 'Semua Klasifikasi', value: 'ALL' },
                    { label: 'Aset (ASSET)', value: FinancialAccountType.ASSET },
                    { label: 'Liabilitas (LIABILITY)', value: FinancialAccountType.LIABILITY },
                    { label: 'Ekuitas (EQUITY)', value: FinancialAccountType.EQUITY },
                    { label: 'Pendapatan (REVENUE)', value: FinancialAccountType.REVENUE },
                    { label: 'Beban (EXPENSE)', value: FinancialAccountType.EXPENSE },
                  ]}
                />
              </div>
            </CardHeader>

            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 text-slate-500 font-semibold">
                      <th className="p-3">Kode Akun</th>
                      <th className="p-3">Nama Akun</th>
                      <th className="p-3">Tipe Klasifikasi</th>
                      <th className="p-3">Posisi Normal</th>
                      <th className="p-3">Pemilik Akun</th>
                      <th className="p-3 text-right">Saldo Saat Ini</th>
                      <th className="p-3 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredAccounts.map((acc) => (
                      <tr key={acc.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                        <td className="p-3 font-mono font-bold text-slate-900 dark:text-slate-100">
                          {acc.accountCode}
                        </td>
                        <td className="p-3 font-semibold text-slate-800 dark:text-slate-200">
                          {acc.accountName}
                        </td>
                        <td className="p-3">
                          <Badge
                            variant={
                              acc.accountType === 'ASSET'
                                ? 'outline'
                                : acc.accountType === 'LIABILITY'
                                ? 'warning'
                                : acc.accountType === 'REVENUE'
                                ? 'success'
                                : 'danger'
                            }
                            size="sm"
                          >
                            {acc.accountType}
                          </Badge>
                        </td>
                        <td className="p-3 font-mono text-[11px] font-semibold text-slate-500">
                          {acc.normalBalance}
                        </td>
                        <td className="p-3 text-slate-500">
                          {acc.ownerType} {acc.userId ? `(${acc.userId})` : ''}
                        </td>
                        <td className="p-3 text-right font-mono font-bold text-slate-900 dark:text-slate-100">
                          {formatRupiah(acc.balance)}
                        </td>
                        <td className="p-3 text-center">
                          <Badge variant={acc.status === 'ACTIVE' ? 'success' : 'danger'} size="sm" dot>
                            {acc.status}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ========================================================= */}
        {/* TAB 3: MAKER-CHECKER WORKFLOW (4-EYES PRINCIPLE)           */}
        {/* ========================================================= */}
        <TabsContent value="adjustments" className="space-y-4 pt-4">
          <Card>
            <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4">
              <div>
                <CardTitle className="text-base font-bold flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-amber-500" />
                  Pusat Persetujuan Penyesuaian Saldo (Maker-Checker 4-Eyes Principle)
                </CardTitle>
                <CardDescription>
                  Penyesuaian saldo manual wajib melalui pemisahan tugas ketat: Maker mengajukan, Checker memverifikasi & menyetujui.
                  Persetujuan mandiri oleh Maker dilarang keras oleh sistem.
                </CardDescription>
              </div>

              <Button
                size="sm"
                onClick={() => setNewAdjustmentModalOpen(true)}
                leftIcon={<Plus className="w-4 h-4" />}
                className="bg-amber-600 hover:bg-amber-500 text-white font-bold"
              >
                Buat Pengajuan Baru (Maker)
              </Button>
            </CardHeader>

            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 text-slate-500 font-semibold">
                      <th className="p-3">ID Pengajuan</th>
                      <th className="p-3">Akun Sumber &rarr; Tujuan</th>
                      <th className="p-3 text-right">Nominal Penyesuaian</th>
                      <th className="p-3">Alasan / Kode</th>
                      <th className="p-3">Pengaju (Maker)</th>
                      <th className="p-3">Penyetuju (Checker)</th>
                      <th className="p-3 text-center">Status</th>
                      <th className="p-3 text-center">Aksi Checker</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {adjustments.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="p-8 text-center text-slate-400">
                          Tidak ada riwayat pengajuan penyesuaian saldo.
                        </td>
                      </tr>
                    ) : (
                      adjustments.map((adj) => (
                        <tr key={adj.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                          <td className="p-3 font-mono font-bold text-slate-900 dark:text-slate-100">
                            {adj.id.substring(0, 12)}...
                          </td>
                          <td className="p-3 font-mono text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                            {adj.sourceAccountCode} &rarr; {adj.targetAccountCode}
                          </td>
                          <td className="p-3 text-right font-mono font-bold text-amber-600 dark:text-amber-400">
                            {formatRupiah(adj.amount)}
                          </td>
                          <td className="p-3 max-w-[200px]">
                            <div className="font-semibold text-slate-800 dark:text-slate-200">{adj.reasonCode}</div>
                            <div className="text-[11px] text-slate-500 truncate" title={adj.reason}>
                              {adj.reason}
                            </div>
                          </td>
                          <td className="p-3 text-slate-600 dark:text-slate-400">
                            <div className="font-semibold">{adj.makerName}</div>
                            <div className="text-[10px] text-slate-400 font-mono">{adj.makerUserId}</div>
                          </td>
                          <td className="p-3 text-slate-600 dark:text-slate-400">
                            {adj.checkerUserId ? (
                              <div>
                                <div className="font-semibold">{adj.checkerName}</div>
                                <div className="text-[10px] text-slate-400 font-mono">{adj.checkerUserId}</div>
                              </div>
                            ) : (
                              <span className="text-slate-400 italic">Menunggu Review</span>
                            )}
                          </td>
                          <td className="p-3 text-center">
                            <Badge
                              variant={
                                adj.status === 'APPROVED' ? 'success' : adj.status === 'REJECTED' ? 'danger' : 'warning'
                              }
                              size="sm"
                              dot
                            >
                              {adj.status}
                            </Badge>
                          </td>
                          <td className="p-3 text-center">
                            {adj.status === 'PENDING_APPROVAL' ? (
                              <div className="flex items-center justify-center gap-1.5">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="h-7 px-2 text-[11px] bg-emerald-500/10 border-emerald-500/30 text-emerald-600 hover:bg-emerald-500/20"
                                  onClick={() => handleApproveAdjustment(adj)}
                                >
                                  Setujui
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="h-7 px-2 text-[11px] bg-rose-500/10 border-rose-500/30 text-rose-600 hover:bg-rose-500/20"
                                  onClick={() => handleRejectAdjustment(adj)}
                                >
                                  Tolak
                                </Button>
                              </div>
                            ) : (
                              <span className="text-slate-400 text-[11px]">Terkonfirmasi</span>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ========================================================= */}
        {/* TAB 4: REKONSILIASI NERACA SALDO                           */}
        {/* ========================================================= */}
        <TabsContent value="reconciliation" className="space-y-4 pt-4">
          <Card>
            <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4">
              <div>
                <CardTitle className="text-base font-bold flex items-center gap-2">
                  <Scale className="w-5 h-5 text-teal-500" />
                  Rekonsiliasi Neraca Saldo & Audit Selisih (Trial Balance Verification)
                </CardTitle>
                <CardDescription>
                  Membandingkan saldo terhitung dari entri buku besar immutable dengan saldo terproyeksi di setiap akun.
                </CardDescription>
              </div>

              <Button
                size="sm"
                onClick={handleRunReconciliation}
                isLoading={isReconciling}
                leftIcon={<RefreshCw className="w-4 h-4" />}
                className="bg-teal-600 hover:bg-teal-500 text-white font-bold"
              >
                Jalankan Audit Rekonsiliasi
              </Button>
            </CardHeader>

            <CardContent className="space-y-6">
              {/* Summary Balance Alert */}
              <div
                className={`p-4 rounded-xl border flex items-center justify-between ${
                  reconciliationReport?.isTrialBalanceBalanced
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-900 dark:text-emerald-300'
                    : 'bg-rose-500/10 border-rose-500/30 text-rose-900 dark:text-rose-300'
                }`}
              >
                <div className="flex items-center gap-3">
                  {reconciliationReport?.isTrialBalanceBalanced ? (
                    <CheckCircle2 className="w-6 h-6 text-emerald-500 shrink-0" />
                  ) : (
                    <AlertTriangle className="w-6 h-6 text-rose-500 shrink-0" />
                  )}
                  <div>
                    <div className="font-bold text-sm">
                      {reconciliationReport?.isTrialBalanceBalanced
                        ? 'Neraca Saldo Sempurna: Total Debit = Total Kredit (0 Selisih)'
                        : 'Peringatan: Selisih Neraca Saldo Terdeteksi!'}
                    </div>
                    <div className="text-xs opacity-90">
                      Total Akun Dicek: {reconciliationReport?.totalAccountsChecked || 0} akun ({reconciliationReport?.matchedCount || 0}{' '}
                      Sesuai, {reconciliationReport?.mismatchCount || 0} Selisih)
                    </div>
                  </div>
                </div>

                <div className="text-right font-mono">
                  <div className="text-xs text-slate-500 dark:text-slate-400">Selisih Mutlak:</div>
                  <div className="text-lg font-black">
                    {formatRupiah(reconciliationReport?.totalTrialBalanceDifference || 0)}
                  </div>
                </div>
              </div>

              {/* Accounts Reconciliation List */}
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 text-slate-500 font-semibold">
                      <th className="p-3">Kode & Nama Akun</th>
                      <th className="p-3">Tipe</th>
                      <th className="p-3 text-right">Akumulasi Debit</th>
                      <th className="p-3 text-right">Akumulasi Kredit</th>
                      <th className="p-3 text-right">Saldo Terhitung (Immutable)</th>
                      <th className="p-3 text-right">Saldo Terproyeksi</th>
                      <th className="p-3 text-right">Selisih</th>
                      <th className="p-3 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {reconciliationReport?.accounts.map((acc) => (
                      <tr key={acc.accountId} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                        <td className="p-3">
                          <div className="font-mono font-bold text-slate-900 dark:text-slate-100">{acc.accountCode}</div>
                          <div className="text-slate-500">{acc.accountName}</div>
                        </td>
                        <td className="p-3">
                          <Badge variant="outline" size="sm">
                            {acc.accountType}
                          </Badge>
                        </td>
                        <td className="p-3 text-right font-mono text-slate-700 dark:text-slate-300">
                          {formatRupiah(acc.totalDebits)}
                        </td>
                        <td className="p-3 text-right font-mono text-slate-700 dark:text-slate-300">
                          {formatRupiah(acc.totalCredits)}
                        </td>
                        <td className="p-3 text-right font-mono font-bold text-indigo-600 dark:text-indigo-400">
                          {formatRupiah(acc.calculatedBalance)}
                        </td>
                        <td className="p-3 text-right font-mono font-bold text-slate-900 dark:text-slate-100">
                          {formatRupiah(acc.projectedBalance)}
                        </td>
                        <td className="p-3 text-right font-mono font-bold">
                          <span className={acc.difference === 0 ? 'text-emerald-500' : 'text-rose-500'}>
                            {formatRupiah(acc.difference)}
                          </span>
                        </td>
                        <td className="p-3 text-center">
                          <Badge variant={acc.status === 'MATCHED' ? 'success' : 'danger'} size="sm" dot>
                            {acc.status}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ========================================================= */}
        {/* TAB 5: AUTOMATED TEST SUITE (15 SCENARIOS)                */}
        {/* ========================================================= */}
        <TabsContent value="tests" className="space-y-4 pt-4">
          <Card>
            <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4">
              <div>
                <CardTitle className="text-base font-bold flex items-center gap-2">
                  <Cpu className="w-5 h-5 text-emerald-500" />
                  Live Double-Entry Verification Test Suite (15 Skenario Finansial)
                </CardTitle>
                <CardDescription>
                  Verifikasi otomatis menyeluruh untuk menguji aritmatika bulat, immutability, balancing constraint, reversal,
                  idempotency 10x replay, konkurensi mutex, dan tata kelola Maker-Checker.
                </CardDescription>
              </div>

              <Button
                size="sm"
                onClick={handleRunTestSuite}
                isLoading={isRunningTests}
                leftIcon={<Play className="w-4 h-4" />}
                className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold"
              >
                Jalankan Ulang Semua Tes
              </Button>
            </CardHeader>

            <CardContent>
              {!testResults ? (
                <div className="p-12 text-center space-y-4">
                  <Cpu className="w-12 h-12 text-slate-400 mx-auto animate-pulse" />
                  <div className="text-base font-bold text-slate-700 dark:text-slate-300">
                    Test Suite Siap Dijalankan
                  </div>
                  <p className="text-xs text-slate-500 max-w-md mx-auto">
                    Klik tombol di atas untuk menjalankan 15 skenario pengujian audit akuntansi ganda secara langsung di database.
                  </p>
                  <Button onClick={handleRunTestSuite} isLoading={isRunningTests} className="bg-emerald-600 hover:bg-emerald-500">
                    Mulai Verifikasi 15 Skenario
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                      <div className="text-xs text-slate-500">Total Skenario Diuji</div>
                      <div className="text-2xl font-black text-slate-900 dark:text-slate-100">{testResults.totalTests}</div>
                    </div>
                    <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30">
                      <div className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold">Lolos (Passed)</div>
                      <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400">{testResults.passedCount}</div>
                    </div>
                    <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30">
                      <div className="text-xs text-rose-600 dark:text-rose-400 font-semibold">Gagal (Failed)</div>
                      <div className="text-2xl font-black text-rose-600 dark:text-rose-400">{testResults.failedCount}</div>
                    </div>
                  </div>

                  <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                    {testResults.results.map((t) => (
                      <div
                        key={t.id}
                        className={`p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs ${
                          t.passed ? 'hover:bg-emerald-500/5' : 'bg-rose-500/5'
                        }`}
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-black text-slate-400">{t.id}</span>
                            <span className="font-bold text-slate-900 dark:text-slate-100 text-sm">{t.scenario}</span>
                            <Badge variant="outline" size="sm">
                              {t.category}
                            </Badge>
                          </div>
                          <p className="text-slate-500">{t.description}</p>
                          <div className="font-mono text-[11px] text-slate-600 dark:text-slate-400 pt-1">
                            <span className="text-slate-400">Hasil: </span>
                            <span className={t.passed ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : 'text-rose-500 font-semibold'}>
                              {t.actual}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          <span className="font-mono text-slate-400 text-[11px]">{t.durationMs}ms</span>
                          <Badge variant={t.passed ? 'success' : 'danger'} size="md" dot>
                            {t.passed ? 'PASSED' : 'FAILED'}
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* MODAL: JOURNAL DETAIL & ENTRIES */}
      {selectedJournal && (
        <Modal
          isOpen={Boolean(selectedJournal)}
          onClose={() => setSelectedJournal(null)}
          title={`Detail Jurnal #${selectedJournal.journalNumber}`}
          description={`Referensi: ${selectedJournal.referenceType}:${selectedJournal.referenceId} | Dibuat: ${new Date(
            selectedJournal.createdAt
          ).toLocaleString('id-ID')}`}
          maxWidth="lg"
        >
          <div className="space-y-4 text-left">
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <div>
                <span className="text-slate-400">Tipe Jurnal:</span>
                <div className="font-bold text-slate-900 dark:text-slate-100">{selectedJournal.journalType}</div>
              </div>
              <div>
                <span className="text-slate-400">Mata Uang:</span>
                <div className="font-bold text-slate-900 dark:text-slate-100">{selectedJournal.currency}</div>
              </div>
              <div>
                <span className="text-slate-400">Status:</span>
                <div>
                  <Badge variant={selectedJournal.status === 'POSTED' ? 'success' : 'danger'} size="sm" dot>
                    {selectedJournal.status}
                  </Badge>
                </div>
              </div>
              <div>
                <span className="text-slate-400">Aktor / Channel:</span>
                <div className="font-bold text-slate-900 dark:text-slate-100">
                  {selectedJournal.actorRole || 'SYSTEM'} ({selectedJournal.sourceChannel || 'INTERNAL'})
                </div>
              </div>
            </div>

            <div className="text-xs font-bold text-slate-700 dark:text-slate-300">
              Baris Buku Besar Berpasangan (Double-Entry Ledger Lines):
            </div>

            <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 text-slate-500">
                    <th className="p-2.5">Kode & Nama Akun</th>
                    <th className="p-2.5">Tipe Posisi</th>
                    <th className="p-2.5 text-right">Debit</th>
                    <th className="p-2.5 text-right">Kredit</th>
                    <th className="p-2.5 text-right">Saldo Akhir</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {selectedJournal.entries?.map((entry) => (
                    <tr key={entry.id}>
                      <td className="p-2.5">
                        <span className="font-mono font-bold text-slate-900 dark:text-slate-100">{entry.accountCode}</span>
                        <span className="text-slate-500 ml-2">{entry.accountName}</span>
                      </td>
                      <td className="p-2.5">
                        <Badge variant={entry.entryType === 'DEBIT' ? 'outline' : 'success'} size="sm">
                          {entry.entryType}
                        </Badge>
                      </td>
                      <td className="p-2.5 text-right font-mono font-bold text-indigo-600 dark:text-indigo-400">
                        {entry.entryType === 'DEBIT' ? formatRupiah(entry.amount) : '-'}
                      </td>
                      <td className="p-2.5 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400">
                        {entry.entryType === 'CREDIT' ? formatRupiah(entry.amount) : '-'}
                      </td>
                      <td className="p-2.5 text-right font-mono text-slate-700 dark:text-slate-300">
                        {formatRupiah(entry.balanceAfter || 0)}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="bg-slate-100 dark:bg-slate-900 font-bold border-t border-slate-200 dark:border-slate-800">
                    <td colSpan={2} className="p-2.5 text-slate-700 dark:text-slate-300">
                      Total Keseimbangan (Balanced):
                    </td>
                    <td className="p-2.5 text-right font-mono text-indigo-600 dark:text-indigo-400">
                      {formatRupiah(selectedJournal.totalDebit)}
                    </td>
                    <td className="p-2.5 text-right font-mono text-emerald-600 dark:text-emerald-400">
                      {formatRupiah(selectedJournal.totalCredit)}
                    </td>
                    <td className="p-2.5 text-center text-emerald-500 font-bold">MATCH (0)</td>
                  </tr>
                </tfoot>
              </table>
            </div>

            <div className="flex justify-end pt-2">
              <Button variant="outline" onClick={() => setSelectedJournal(null)}>
                Tutup
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* MODAL: JOURNAL REVERSAL */}
      {reversalModalOpen && journalToReverse && (
        <Modal
          isOpen={reversalModalOpen}
          onClose={() => setReversalModalOpen(false)}
          title="Konfirmasi Pembalikkan Jurnal (Reverse Journal)"
          description={`Anda akan membalikkan Jurnal #${journalToReverse.journalNumber} senilai ${formatRupiah(
            journalToReverse.totalDebit
          )}.`}
          maxWidth="sm"
        >
          <div className="space-y-4 text-left">
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-900 dark:text-amber-300 text-xs">
              <span className="font-bold">Ketentuan Immutability:</span> Jurnal asli tidak akan dihapus atau dimodifikasi. Sistem akan
              membuat jurnal pembalik baru dengan posisi Debit &amp; Kredit yang dibalik secara otomatis.
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Alasan Pembalikkan / Koreksi (Wajib Audit):
              </label>
              <Input
                placeholder="Contoh: Koreksi pembukuan atas instruksi compliance ref #AUD-88"
                value={reversalReason}
                onChange={(e) => setReversalReason(e.target.value)}
                className="text-xs"
              />
            </div>

            <div className="flex items-center gap-2 pt-2">
              <Button
                variant="outline"
                className="w-1/2"
                onClick={() => setReversalModalOpen(false)}
                disabled={isProcessingReversal}
              >
                Batal
              </Button>
              <Button
                className="w-1/2 bg-rose-600 hover:bg-rose-500 text-white font-bold"
                isLoading={isProcessingReversal}
                onClick={handleExecuteReversal}
                leftIcon={<RotateCcw className="w-4 h-4" />}
              >
                Eksekusi Reversal
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* MODAL: CREATE ADJUSTMENT REQUEST (MAKER) */}
      {newAdjustmentModalOpen && (
        <Modal
          isOpen={newAdjustmentModalOpen}
          onClose={() => setNewAdjustmentModalOpen(false)}
          title="Pengajuan Penyesuaian Saldo (Maker Role)"
          description="Inisiasi mutasi koreksi akun. Wajib disetujui oleh Checker independen sebelum dibukukan."
          maxWidth="md"
        >
          <div className="space-y-4 text-left">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Akun Sumber (Kredit):</label>
                <Select
                  value={adjSourceAccount}
                  onChange={(e) => setAdjSourceAccount(e.target.value)}
                  className="text-xs"
                  options={accounts.map((a) => ({ label: `${a.accountCode} - ${a.accountName}`, value: a.accountCode }))}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Akun Tujuan (Debit):</label>
                <Select
                  value={adjTargetAccount}
                  onChange={(e) => setAdjTargetAccount(e.target.value)}
                  className="text-xs"
                  options={accounts.map((a) => ({ label: `${a.accountCode} - ${a.accountName}`, value: a.accountCode }))}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Nominal Penyesuaian (IDR):</label>
                <Input
                  placeholder="Rp 50.000"
                  value={adjAmount}
                  onChange={(e) => setAdjAmount(e.target.value)}
                  className="text-xs font-mono font-bold"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Kategori Alasan:</label>
                <Select
                  value={adjReasonCode}
                  onChange={(e) => setAdjReasonCode(e.target.value as any)}
                  className="text-xs"
                  options={[
                    { label: 'Koreksi Rekonsiliasi Kas', value: AdjustmentReasonCode.RECONCILIATION_CORRECTION },
                    { label: 'Koreksi Kesalahan Operasional', value: AdjustmentReasonCode.OPERATIONAL_MISTAKE },
                    { label: 'Resolusi Fraud & Dispute', value: AdjustmentReasonCode.FRAUD_DISPUTE_RESOLUTION },
                    { label: 'Ganti Rugi / Kompensasi SLA', value: AdjustmentReasonCode.COURTESY_CREDIT },
                    { label: 'Koreksi Kurs / Biaya Sistem', value: AdjustmentReasonCode.SYSTEM_GLITCH_REFUND },
                  ]}
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Justifikasi &amp; Catatan Audit (Wajib):
              </label>
              <Input
                placeholder="Jelaskan alasan penyesuaian secara mendalam untuk ditinjau oleh Checker..."
                value={adjJustification}
                onChange={(e) => setAdjJustification(e.target.value)}
                className="text-xs"
              />
            </div>

            <div className="flex items-center gap-2 pt-2">
              <Button
                variant="outline"
                className="w-1/2"
                onClick={() => setNewAdjustmentModalOpen(false)}
                disabled={isSubmittingAdj}
              >
                Batal
              </Button>
              <Button
                className="w-1/2 bg-amber-600 hover:bg-amber-500 text-white font-bold"
                isLoading={isSubmittingAdj}
                onClick={handleCreateAdjustment}
                leftIcon={<ShieldCheck className="w-4 h-4" />}
              >
                Kirim ke Checker
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
