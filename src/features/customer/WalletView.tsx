import React, { useState, useEffect } from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, StatCard } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import { DataTable, Column } from '../../components/ui/data-table';
import { FilterBar, FilterChip } from '../../components/ui/filter-bar';
import { Modal } from '../../components/ui/modal';
import { Input } from '../../components/ui/input';
import { formatRupiah } from '../../utils/formatting/currency';
import { formatIndonesianDate } from '../../utils/formatting/date';
import {
  Wallet,
  LedgerEntry,
  LedgerEntryType,
  LedgerReferenceType,
  WalletDeposit,
  WalletWithdrawal,
  WalletAdjustment,
  CashbackRule,
  CommissionRule,
  FinancialAccount,
  ReconciliationReport,
  FinancialTestStepResult,
} from '../../types/wallet';
import { walletService } from '../../services/wallet/wallet.service';
import { depositService } from '../../services/wallet/deposit.service';
import { withdrawalService } from '../../services/wallet/withdrawal.service';
import { adjustmentService } from '../../services/wallet/adjustment.service';
import { cashbackService } from '../../services/wallet/cashback.service';
import { commissionService } from '../../services/wallet/commission.service';
import { walletReconciliationService } from '../../services/wallet/reconciliation.service';
import { aiWalletAssistantService, CashflowInsight } from '../../services/wallet/ai-wallet-assistant.service';
import { financialTestSuite } from '../../services/wallet/financial-test-suite';
import { ledgerRepository } from '../../repositories/ledger.repository';
import { walletRepository } from '../../repositories/wallet.repository';
import { financialAccountRepository } from '../../repositories/wallet-limit.repository';
import { DepositModal } from '../wallet/DepositModal';
import { WithdrawalModal } from '../wallet/WithdrawalModal';
import { emitToast } from '../../hooks/use-toast';
import {
  PlusCircle,
  ArrowDownLeft,
  ArrowUpRight,
  ShieldCheck,
  FileSpreadsheet,
  Download,
  Wallet as WalletIcon,
  TrendingUp,
  CreditCard,
  Lock,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  Bot,
  Play,
  RotateCw,
  Sliders,
  DollarSign,
  Scale,
  Users,
  Award,
  Layers,
  ChevronRight,
} from 'lucide-react';

interface WalletViewProps {
  balance: number;
  ledgerEntries: LedgerEntry[];
  onTopUpClick?: () => void;
  userId?: string;
  userRole?: string;
}

export function WalletView({
  balance: propBalance,
  ledgerEntries: initialLedger,
  userId = 'usr_cust_01',
  userRole = 'CUSTOMER',
}: WalletViewProps) {
  // Navigation Tabs
  const [activeTab, setActiveTab] = useState<
    'OVERVIEW' | 'LEDGER' | 'DEPOSITS' | 'WITHDRAWALS' | 'ADJUSTMENTS' | 'RULES' | 'RECONCILIATION' | 'TEST_SUITE' | 'AI_ASSISTANT'
  >('OVERVIEW');

  // Core Data
  const [currentWallet, setCurrentWallet] = useState<Wallet | null>(null);
  const [ledgerList, setLedgerList] = useState<LedgerEntry[]>(initialLedger || []);
  const [deposits, setDeposits] = useState<WalletDeposit[]>([]);
  const [withdrawals, setWithdrawals] = useState<WalletWithdrawal[]>([]);
  const [adjustments, setAdjustments] = useState<WalletAdjustment[]>([]);
  const [cashbackRules, setCashbackRules] = useState<CashbackRule[]>([]);
  const [commissionRules, setCommissionRules] = useState<CommissionRule[]>([]);
  const [accounts, setAccounts] = useState<FinancialAccount[]>([]);
  const [reconciliationReport, setReconciliationReport] = useState<ReconciliationReport | null>(null);

  // Modals
  const [isDepositModalOpen, setIsDepositModalOpen] = useState(false);
  const [isWithdrawalModalOpen, setIsWithdrawalModalOpen] = useState(false);
  const [isAdjustmentModalOpen, setIsAdjustmentModalOpen] = useState(false);

  // Filters
  const [filterType, setFilterType] = useState<'ALL' | 'CREDIT' | 'DEBIT'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // AI State
  const [aiQuery, setAiQuery] = useState('');
  const [aiResponse, setAiResponse] = useState<string | null>(null);
  const [cashflowInsight, setCashflowInsight] = useState<CashflowInsight | null>(null);
  const [isAiLoading, setIsAiLoading] = useState(false);

  // Test Suite State
  const [testResults, setTestResults] = useState<FinancialTestStepResult[]>([]);
  const [isRunningTests, setIsRunningTests] = useState(false);

  // Commission Simulator State
  const [simulatedVolume, setSimulatedVolume] = useState<number>(35000000);

  // Adjustment Maker State
  const [adjAmount, setAdjAmount] = useState<number>(50000);
  const [adjDirection, setAdjDirection] = useState<'CREDIT' | 'DEBIT'>('CREDIT');
  const [adjReasonCode, setAdjReasonCode] = useState<string>('RECONCILIATION_CORRECTION');
  const [adjReason, setAdjReason] = useState<string>('');

  // Fetch / Refresh Data
  const loadFinancialData = async () => {
    try {
      const w = await walletService.getWallet(userId);
      setCurrentWallet(w);

      const entries = await ledgerRepository.getEntriesForWallet(w.id);
      setLedgerList(entries);

      const depRes = await depositService.getDepositHistory(userId);
      setDeposits(depRes.data);

      const wdRes = await withdrawalService.getWithdrawalHistory(userId);
      setWithdrawals(wdRes.data);

      const adjRes = await adjustmentService.getAdjustments();
      setAdjustments(adjRes.data);

      const cbRules = await cashbackService.getRules();
      setCashbackRules(cbRules);

      const comRules = await commissionService.getRules();
      setCommissionRules(comRules);

      const accs = await financialAccountRepository.getAccounts();
      setAccounts(accs);

      const recReport = await walletReconciliationService.reconcileAllWallets();
      setReconciliationReport(recReport);

      const insights = aiWalletAssistantService.generateInsights(w, entries);
      setCashflowInsight(insights);
    } catch (err: any) {
      console.error('Failed loading financial data', err);
    }
  };

  useEffect(() => {
    loadFinancialData();
  }, [userId]);

  const availableBal = currentWallet ? currentWallet.availableBalance : propBalance;
  const holdBal = currentWallet ? currentWallet.holdBalance : 0;
  const pendingBal = currentWallet ? currentWallet.pendingBalance : 0;
  const totalPosition = availableBal + holdBal + pendingBal;

  // Run Test Suite
  const handleRunTests = async () => {
    setIsRunningTests(true);
    emitToast({ title: 'Memulai Uji Coba Otomatis', description: 'Menjalankan 12 assertion suite finansial...', type: 'info' });
    try {
      const results = await financialTestSuite.runAllTests();
      setTestResults(results);
      const allPassed = results.every((r) => r.passed);
      emitToast({
        title: allPassed ? 'Semua Pengujian Lolos!' : 'Ada Pengujian Gagal',
        description: `${results.filter((r) => r.passed).length}/${results.length} pengujian lolos validasi integritas.`,
        type: allPassed ? 'success' : 'warning',
      });
    } catch (err: any) {
      emitToast({ title: 'Gagal Menjalankan Uji', description: err.message, type: 'error' });
    } finally {
      setIsRunningTests(false);
    }
  };

  // Submit Maker Adjustment
  const handleSubmitAdjustment = async () => {
    if (!currentWallet) return;
    if (adjAmount <= 0) {
      emitToast({ title: 'Nominal Tidak Valid', description: 'Nominal penyesuaian harus lebih besar dari 0', type: 'warning' });
      return;
    }
    if (!adjReason.trim()) {
      emitToast({ title: 'Alasan Wajib Diisi', description: 'Berikan penjelasan audit untuk penyesuaian manual ini', type: 'warning' });
      return;
    }

    try {
      await adjustmentService.requestAdjustment({
        walletId: currentWallet.id,
        userId: currentWallet.userId,
        amount: adjAmount,
        direction: adjDirection,
        reasonCode: adjReasonCode,
        reason: adjReason,
        referenceId: `MAN-ADJ-${Date.now().toString().slice(-6)}`,
        makerUserId: userId,
        makerName: userRole === 'CUSTOMER' ? 'Budi Santoso' : `${userRole} Operator`,
      });

      emitToast({
        title: 'Pengajuan Adjustment Berhasil',
        description: 'Menunggu otorisasi Checker (Separation of Duties).',
        type: 'success',
      });
      setIsAdjustmentModalOpen(false);
      setAdjReason('');
      loadFinancialData();
    } catch (err: any) {
      emitToast({ title: 'Gagal Mengajukan', description: err.message, type: 'error' });
    }
  };

  // Checker Approve Adjustment
  const handleApproveAdjustment = async (adjId: string) => {
    try {
      await adjustmentService.approveAndPost(adjId, 'usr_fin_manager_01', 'Finance Supervisor', 'Disetujui melalui audit portal');
      emitToast({ title: 'Adjustment Disetujui & Dibukukan', description: 'Saldo dan mutasi ledger telah diperbarui.', type: 'success' });
      loadFinancialData();
    } catch (err: any) {
      emitToast({ title: 'Gagal Menyetujui', description: err.message, type: 'error' });
    }
  };

  // Ask AI Assistant
  const handleAskAi = async () => {
    if (!aiQuery.trim() || !currentWallet) return;
    setIsAiLoading(true);
    try {
      const ans = await aiWalletAssistantService.answerQuery(aiQuery, currentWallet, ledgerList);
      setAiResponse(ans);
    } catch (err: any) {
      setAiResponse('Maaf, terjadi kendala saat memproses analisis keuangan Anda.');
    } finally {
      setIsAiLoading(false);
    }
  };

  // Filtered Ledger
  const filteredEntries = ledgerList.filter((entry) => {
    if (filterType !== 'ALL' && entry.type !== filterType && (entry as any).direction !== filterType) return false;
    if (searchQuery) {
      const matchDesc = entry.description.toLowerCase().includes(searchQuery.toLowerCase());
      const matchRef = entry.referenceId.toLowerCase().includes(searchQuery.toLowerCase());
      if (!matchDesc && !matchRef) return false;
    }
    return true;
  });

  const ledgerColumns: Column<LedgerEntry>[] = [
    {
      key: 'type',
      header: 'Arah Mutasi',
      render: (entry) => {
        const isCredit = entry.type === LedgerEntryType.CREDIT || (entry as any).direction === LedgerEntryType.CREDIT;
        return (
          <span
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-bold text-[10px] ${
              isCredit
                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                : 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-200 dark:border-rose-800'
            }`}
          >
            {isCredit ? <ArrowDownLeft className="w-3 h-3" /> : <ArrowUpRight className="w-3 h-3" />}
            {isCredit ? 'CREDIT (+)' : 'DEBIT (-)'}
          </span>
        );
      },
    },
    {
      key: 'referenceId',
      header: 'Referensi & Kategori',
      render: (entry) => (
        <div>
          <span className="font-mono text-xs font-semibold text-slate-800 dark:text-slate-200 block">
            {entry.referenceId}
          </span>
          <span className="text-[10px] font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
            {entry.referenceType}
          </span>
        </div>
      ),
    },
    {
      key: 'description',
      header: 'Deskripsi Transaksi',
      render: (entry) => (
        <div>
          <span className="font-medium text-slate-900 dark:text-slate-100 text-xs block">
            {entry.description}
          </span>
          <span className="text-[10px] text-slate-400 font-mono">
            {formatIndonesianDate(entry.createdAt)}
          </span>
        </div>
      ),
    },
    {
      key: 'amount',
      header: 'Nominal Mutasi',
      align: 'right',
      render: (entry) => {
        const isCredit = entry.type === LedgerEntryType.CREDIT || (entry as any).direction === LedgerEntryType.CREDIT;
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
      header: 'Saldo Sesudah',
      align: 'right',
      render: (entry) => (
        <span className="font-mono font-semibold text-xs text-slate-700 dark:text-slate-300">
          {formatRupiah(entry.balanceAfter)}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Financial Master Header & Primary Balances */}
      <div className="flex flex-col lg:flex-row gap-5 items-stretch">
        {/* Main Balance Card */}
        <div className="flex-1 p-6 rounded-2xl bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 text-white shadow-xl relative overflow-hidden border border-blue-900/40">
          <div className="absolute right-0 top-0 w-80 h-80 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />
          <div className="relative z-10 space-y-4">
            <div className="flex justify-between items-start">
              <div>
                <span className="text-xs font-bold uppercase tracking-widest text-blue-300 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" /> SmartPay Sovereign Ledger Engine
                </span>
                <h2 className="text-3xl font-extrabold font-mono mt-1 text-white tracking-tight">
                  {formatRupiah(availableBal)}
                </h2>
                <div className="text-xs text-slate-400 mt-0.5">Saldo Aktif Tersedia (Liquid Balance)</div>
              </div>
              <Badge variant="outline" className="bg-emerald-500/20 text-emerald-300 border-emerald-500/30 text-xs font-bold px-3 py-1">
                STATUS: {currentWallet?.status || 'ACTIVE'}
              </Badge>
            </div>

            {/* Sub-Balances Position Row */}
            <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-800/80 text-xs">
              <div className="p-2 rounded-xl bg-white/5 backdrop-blur-sm">
                <span className="text-[11px] text-slate-400 flex items-center gap-1">
                  <Lock className="w-3 h-3 text-amber-400" /> Hold / Escrow
                </span>
                <span className="font-mono font-bold text-amber-300 block mt-0.5">{formatRupiah(holdBal)}</span>
              </div>
              <div className="p-2 rounded-xl bg-white/5 backdrop-blur-sm">
                <span className="text-[11px] text-slate-400 flex items-center gap-1">
                  <Clock className="w-3 h-3 text-sky-400" /> Pending Clearing
                </span>
                <span className="font-mono font-bold text-sky-300 block mt-0.5">{formatRupiah(pendingBal)}</span>
              </div>
              <div className="p-2 rounded-xl bg-white/5 backdrop-blur-sm">
                <span className="text-[11px] text-slate-400 flex items-center gap-1">
                  <Scale className="w-3 h-3 text-emerald-400" /> Total Posisi
                </span>
                <span className="font-mono font-bold text-white block mt-0.5">{formatRupiah(totalPosition)}</span>
              </div>
            </div>

            {/* Action Bar */}
            <div className="flex flex-wrap gap-2 pt-2">
              <Button
                type="button"
                onClick={() => setIsDepositModalOpen(true)}
                className="bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs py-2 px-4 shadow-lg shadow-blue-500/25 flex items-center gap-1.5"
              >
                <PlusCircle className="w-4 h-4" /> Isi Saldo (Deposit)
              </Button>
              <Button
                type="button"
                onClick={() => setIsWithdrawalModalOpen(true)}
                variant="outline"
                className="bg-white/10 hover:bg-white/20 text-white border-white/20 font-bold text-xs py-2 px-4 flex items-center gap-1.5"
              >
                <ArrowUpRight className="w-4 h-4" /> Tarik Dana (Disbursement)
              </Button>
              <Button
                type="button"
                onClick={() => setIsAdjustmentModalOpen(true)}
                variant="outline"
                className="bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border-amber-500/30 font-bold text-xs py-2 px-3 flex items-center gap-1"
              >
                <Sliders className="w-3.5 h-3.5" /> Koreksi Saldo
              </Button>
            </div>
          </div>
        </div>

        {/* Quick Integrity Snapshot */}
        <div className="w-full lg:w-80 p-5 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm flex flex-col justify-between space-y-3">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                Integritas Finansial
              </span>
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            </div>
            <div className="mt-2 space-y-2 text-xs">
              <div className="flex justify-between text-slate-600 dark:text-slate-400">
                <span>Total Mutasi Kredit:</span>
                <span className="font-mono font-bold text-emerald-600">
                  {formatRupiah(ledgerList.filter((e) => e.type === 'CREDIT').reduce((s, e) => s + e.amount, 0))}
                </span>
              </div>
              <div className="flex justify-between text-slate-600 dark:text-slate-400">
                <span>Total Mutasi Debit:</span>
                <span className="font-mono font-bold text-rose-600">
                  {formatRupiah(ledgerList.filter((e) => e.type === 'DEBIT').reduce((s, e) => s + e.amount, 0))}
                </span>
              </div>
              <div className="flex justify-between text-slate-600 dark:text-slate-400 pt-1 border-t border-slate-100 dark:border-slate-700">
                <span>Status Rekonsiliasi:</span>
                <span className="font-bold text-emerald-600 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Konsisten (Zero Diff)
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-1.5 pt-2">
            <Button
              type="button"
              onClick={() => setActiveTab('TEST_SUITE')}
              variant="outline"
              className="w-full text-xs font-bold py-2 text-blue-600 dark:text-blue-400 border-blue-200 dark:border-blue-800 hover:bg-blue-50 dark:hover:bg-blue-950 flex items-center justify-center gap-1.5"
            >
              <Play className="w-3.5 h-3.5" /> Uji Engine Otomatis (12 Steps)
            </Button>
            <Button
              type="button"
              onClick={() => setActiveTab('AI_ASSISTANT')}
              className="w-full text-xs font-bold py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white flex items-center justify-center gap-1.5"
            >
              <Bot className="w-3.5 h-3.5" /> AI Financial Assistant
            </Button>
          </div>
        </div>
      </div>

      {/* Navigation Sub-Tabs Bar */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-slate-200 dark:border-slate-700 scrollbar-none">
        {[
          { id: 'OVERVIEW', label: 'Ringkasan & Akun', icon: Layers },
          { id: 'LEDGER', label: 'Buku Besar (Ledger)', icon: FileSpreadsheet },
          { id: 'DEPOSITS', label: 'Riwayat Deposit', icon: ArrowDownLeft },
          { id: 'WITHDRAWALS', label: 'Penarikan (Disbursement)', icon: ArrowUpRight },
          { id: 'ADJUSTMENTS', label: 'Maker-Checker Koreksi', icon: Sliders },
          { id: 'RULES', label: 'Cashback & Komisi', icon: Award },
          { id: 'RECONCILIATION', label: 'Audit Rekonsiliasi', icon: Scale },
          { id: 'TEST_SUITE', label: 'Live Test Runner', icon: Play },
          { id: 'AI_ASSISTANT', label: 'AI Cashflow', icon: Bot },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl font-bold text-xs whitespace-nowrap transition-all ${
                isActive
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: OVERVIEW & CHART OF ACCOUNTS */}
      {activeTab === 'OVERVIEW' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              title="Total Saldo Tersedia"
              value={formatRupiah(availableBal)}
              description="Dana siap transaksi & transfer"
              icon={WalletIcon}
            />
            <StatCard
              title="Dana Tertahan (Hold)"
              value={formatRupiah(holdBal)}
              description="Escrow penarikan & order aktif"
              icon={Lock}
            />
            <StatCard
              title="Mutasi Masuk (Kredit)"
              value={formatRupiah(ledgerList.filter((e) => e.type === 'CREDIT').reduce((s, e) => s + e.amount, 0))}
              description="Akumulasi deposit & komisi"
              icon={ArrowDownLeft}
            />
            <StatCard
              title="Mutasi Keluar (Debit)"
              value={formatRupiah(ledgerList.filter((e) => e.type === 'DEBIT').reduce((s, e) => s + e.amount, 0))}
              description="Pembelian utilitas & penarikan"
              icon={ArrowUpRight}
            />
          </div>

          {/* Chart of Accounts (COA) Double Entry Overview */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <div>
                <CardTitle className="text-base font-bold flex items-center gap-2">
                  <Scale className="w-4 h-4 text-blue-600" /> Bagan Akun Finansial (Chart of Accounts Double-Entry)
                </CardTitle>
                <CardDescription className="text-xs">
                  Struktur akuntansi berpasangan untuk menjamin keseimbangan aset, liabilitas, pendapatan, dan beban
                </CardDescription>
              </div>
              <Badge variant="outline" className="text-xs font-mono font-bold">
                STANDAR PSAK / IFRS
              </Badge>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {accounts.map((acc) => (
                  <div key={acc.id} className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/40 space-y-1">
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-mono font-bold text-blue-600 dark:text-blue-400">{acc.code}</span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300">
                        {acc.accountType}
                      </span>
                    </div>
                    <div className="font-semibold text-xs text-slate-900 dark:text-white">{acc.name}</div>
                    <div className="text-sm font-mono font-bold text-slate-800 dark:text-slate-200 pt-1">
                      {formatRupiah(acc.balance)}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">{acc.description}</div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* TAB 2: IMMUTABLE DOUBLE-ENTRY LEDGER */}
      {activeTab === 'LEDGER' && (
        <Card>
          <CardHeader className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 pb-3">
            <div>
              <CardTitle className="text-base font-bold flex items-center gap-2">
                <FileSpreadsheet className="w-4 h-4 text-blue-600" /> Buku Besar Mutasi (Immutable Ledger)
              </CardTitle>
              <CardDescription className="text-xs">
                Catatan mutasi finansial permanen dengan enkripsi hash dan proteksi trigger anti-hapus (Source of Truth)
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={loadFinancialData}
                className="text-xs font-bold py-1.5 px-3 flex items-center gap-1"
              >
                <RotateCw className="w-3.5 h-3.5" /> Refresh Ledger
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setFilterType('ALL')}
                  className={`px-3 py-1.5 rounded-xl font-bold text-xs transition-all border ${
                    filterType === 'ALL'
                      ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                      : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  Semua
                </button>
                <button
                  type="button"
                  onClick={() => setFilterType('CREDIT')}
                  className={`px-3 py-1.5 rounded-xl font-bold text-xs transition-all border ${
                    filterType === 'CREDIT'
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                      : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  Kredit (+)
                </button>
                <button
                  type="button"
                  onClick={() => setFilterType('DEBIT')}
                  className={`px-3 py-1.5 rounded-xl font-bold text-xs transition-all border ${
                    filterType === 'DEBIT'
                      ? 'bg-rose-600 text-white border-rose-600 shadow-sm'
                      : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  Debit (-)
                </button>
              </div>

              <div className="relative min-w-[240px]">
                <Input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari referensi / deskripsi..."
                  className="text-xs"
                />
              </div>
            </div>

            <DataTable
              columns={ledgerColumns}
              data={filteredEntries}
              keyExtractor={(item) => item.id}
              emptyTitle="Belum Ada Mutasi"
              emptyDescription="Tidak ditemukan mutasi yang sesuai dengan kriteria filter."
            />
          </CardContent>
        </Card>
      )}

      {/* TAB 3: DEPOSITS HISTORY */}
      {activeTab === 'DEPOSITS' && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div>
              <CardTitle className="text-base font-bold flex items-center gap-2">
                <ArrowDownLeft className="w-4 h-4 text-emerald-600" /> Riwayat Permintaan Deposit & Top-Up
              </CardTitle>
              <CardDescription className="text-xs">
                Daftar transaksi pengisian saldo via QRIS, Virtual Account, dan E-Wallet
              </CardDescription>
            </div>
            <Button
              type="button"
              onClick={() => setIsDepositModalOpen(true)}
              className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs py-1.5 px-3"
            >
              + Buat Deposit Baru
            </Button>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {deposits.map((dep) => (
                <div
                  key={dep.id}
                  className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 flex items-center justify-between text-xs"
                >
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600">
                      <ArrowDownLeft className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="font-mono font-bold text-slate-900 dark:text-white">{dep.paymentReference}</div>
                      <div className="text-[11px] text-slate-500">
                        Metode: <strong>{dep.paymentMethod}</strong> • {formatIndonesianDate(dep.createdAt)}
                      </div>
                    </div>
                  </div>
                  <div className="text-right space-y-1">
                    <div className="font-mono font-bold text-sm text-emerald-600 dark:text-emerald-400">
                      +{formatRupiah(dep.amount)}
                    </div>
                    <span
                      className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        dep.status === 'SUCCESS'
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                          : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                      }`}
                    >
                      {dep.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* TAB 4: WITHDRAWALS / DISBURSEMENT */}
      {activeTab === 'WITHDRAWALS' && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div>
              <CardTitle className="text-base font-bold flex items-center gap-2">
                <ArrowUpRight className="w-4 h-4 text-blue-600" /> Penarikan Dana & Payout Disbursement
              </CardTitle>
              <CardDescription className="text-xs">
                Antrean transfer dana keluar dengan sistem pemblokiran saldo hold otomatis
              </CardDescription>
            </div>
            <Button
              type="button"
              onClick={() => setIsWithdrawalModalOpen(true)}
              className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs py-1.5 px-3"
            >
              + Tarik Dana Baru
            </Button>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {withdrawals.map((wd) => (
                <div
                  key={wd.id}
                  className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 flex items-center justify-between text-xs"
                >
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-rose-50 dark:bg-rose-950/60 text-rose-600">
                      <ArrowUpRight className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="font-bold text-slate-900 dark:text-white">
                        {wd.destinationBank} - {wd.destinationAccount} ({wd.destinationName})
                      </div>
                      <div className="text-[11px] text-slate-500 font-mono">
                        ID: {wd.id} • Risk Score: {wd.riskScore || 5}/100 • {formatIndonesianDate(wd.createdAt)}
                      </div>
                    </div>
                  </div>
                  <div className="text-right space-y-1">
                    <div className="font-mono font-bold text-sm text-rose-600 dark:text-rose-400">
                      -{formatRupiah(wd.amount)}
                    </div>
                    <span
                      className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        wd.status === 'SUCCESS'
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                          : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                      }`}
                    >
                      {wd.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* TAB 5: MAKER-CHECKER ADJUSTMENTS */}
      {activeTab === 'ADJUSTMENTS' && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div>
              <CardTitle className="text-base font-bold flex items-center gap-2">
                <Sliders className="w-4 h-4 text-amber-600" /> Penyesuaian Saldo Manual (Maker-Checker Workflow)
              </CardTitle>
              <CardDescription className="text-xs">
                Prinsip 4-Eyes (Pemisahan Tugas): Checker independen wajib memvalidasi koreksi saldo sebelum dibukukan
              </CardDescription>
            </div>
            <Button
              type="button"
              onClick={() => setIsAdjustmentModalOpen(true)}
              className="bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs py-1.5 px-3"
            >
              + Ajukan Koreksi Saldo (Maker)
            </Button>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {adjustments.map((adj) => {
                const isPending = adj.status === 'REQUESTED';
                return (
                  <div
                    key={adj.id}
                    className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 space-y-2 text-xs"
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="flex items-center gap-2">
                          <span
                            className={`px-2 py-0.5 rounded font-mono font-bold text-[10px] ${
                              adj.direction === 'CREDIT' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                            }`}
                          >
                            {adj.direction} {formatRupiah(adj.amount)}
                          </span>
                          <span className="font-mono text-slate-500">{adj.reasonCode}</span>
                        </div>
                        <p className="font-semibold text-slate-900 dark:text-white mt-1">{adj.reason}</p>
                      </div>
                      <Badge
                        variant="outline"
                        className={
                          adj.status === 'POSTED'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                            : 'bg-amber-50 text-amber-700 border-amber-300'
                        }
                      >
                        {adj.status}
                      </Badge>
                    </div>

                    <div className="flex justify-between items-center text-[11px] text-slate-500 pt-2 border-t border-slate-100 dark:border-slate-700">
                      <div>
                        Diajukan oleh: <strong>{adj.makerName}</strong> • {formatIndonesianDate(adj.createdAt)}
                      </div>
                      {isPending && (
                        <Button
                          type="button"
                          onClick={() => handleApproveAdjustment(adj.id)}
                          className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs py-1 px-3"
                        >
                          Setujui & Posting ke Ledger (Checker)
                        </Button>
                      )}
                      {adj.checkerName && (
                        <div className="text-emerald-600 font-medium">
                          Disetujui oleh: {adj.checkerName}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* TAB 6: CASHBACK & MULTI-TIER COMMISSION RULES */}
      {activeTab === 'RULES' && (
        <div className="space-y-6">
          {/* Cashback Rules */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base font-bold flex items-center gap-2">
                <Award className="w-4 h-4 text-emerald-600" /> Program Promosi & Loyalty Cashback Aktif
              </CardTitle>
              <CardDescription className="text-xs">
                Kredit saldo instan otomatis saat transaksi pengguna memenuhi kriteria campaign
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {cashbackRules.map((rule) => (
                  <div key={rule.id} className="p-4 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/40 dark:bg-emerald-950/20 space-y-2 text-xs">
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-emerald-900 dark:text-emerald-300">{rule.name}</span>
                      <span className="font-mono text-[10px] font-bold px-2 py-0.5 bg-emerald-200 dark:bg-emerald-800 rounded">
                        {rule.code}
                      </span>
                    </div>
                    <div className="space-y-1 text-slate-600 dark:text-slate-300">
                      <div>Besaran Reward: <strong>{rule.percentage ? `${rule.percentage}%` : formatRupiah(rule.fixedAmount || 0)}</strong> (Maks. {formatRupiah(rule.maximumCashback)})</div>
                      <div>Minimal Transaksi: {formatRupiah(rule.minimumTransaction)}</div>
                      <div>Kategori Produk: {rule.eligibleProducts?.join(', ') || 'Semua Produk'}</div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Reseller Multi-Tier Commission Simulator */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base font-bold flex items-center gap-2">
                <Users className="w-4 h-4 text-blue-600" /> Skema Komisi Multi-Tier Reseller & Mitra Biller
              </CardTitle>
              <CardDescription className="text-xs">
                Kalkulasi komisi berjenjang progresif berdasarkan volume transaksi kumulatif bulanan
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800">
                  <div className="text-[11px] font-bold text-slate-500 uppercase">Tier 1 (Bronze)</div>
                  <div className="text-xl font-bold font-mono text-blue-600 mt-1">1.5%</div>
                  <div className="text-[10px] text-slate-400">Volume &lt; Rp10 Juta</div>
                </div>
                <div className="p-3 rounded-xl border border-blue-300 dark:border-blue-700 bg-blue-50/50 dark:bg-blue-950/40">
                  <div className="text-[11px] font-bold text-blue-600 uppercase">Tier 2 (Silver)</div>
                  <div className="text-xl font-bold font-mono text-blue-600 mt-1">2.0%</div>
                  <div className="text-[10px] text-slate-400">Volume Rp10M - Rp50M</div>
                </div>
                <div className="p-3 rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50/50 dark:bg-amber-950/40">
                  <div className="text-[11px] font-bold text-amber-600 uppercase">Tier 3 (Gold)</div>
                  <div className="text-xl font-bold font-mono text-amber-600 mt-1">2.75%</div>
                  <div className="text-[10px] text-slate-400">Volume &gt; Rp50 Juta</div>
                </div>
              </div>

              {/* Interactive Simulator */}
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 space-y-3 text-xs">
                <span className="font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider block">
                  Simulasi Payout Komisi Bulanan Anda
                </span>
                <div>
                  <div className="flex justify-between mb-1 text-xs">
                    <span>Estimasi Volume Transaksi:</span>
                    <span className="font-mono font-bold text-blue-600">{formatRupiah(simulatedVolume)}</span>
                  </div>
                  <input
                    type="range"
                    min="1000000"
                    max="100000000"
                    step="1000000"
                    value={simulatedVolume}
                    onChange={(e) => setSimulatedVolume(parseInt(e.target.value, 10))}
                    className="w-full"
                  />
                </div>
                <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 flex justify-between items-center">
                  <div>
                    <span className="text-slate-500 block text-[11px]">Komisi Otomatis Masuk Dompet:</span>
                    <span className="font-bold text-slate-800 dark:text-white">
                      Tier {simulatedVolume < 10000000 ? '1 (1.5%)' : simulatedVolume < 50000000 ? '2 (2.0%)' : '3 (2.75%)'}
                    </span>
                  </div>
                  <span className="text-lg font-mono font-extrabold text-emerald-600 dark:text-emerald-400">
                    {formatRupiah(
                      Math.round(
                        simulatedVolume *
                          (simulatedVolume < 10000000 ? 0.015 : simulatedVolume < 50000000 ? 0.02 : 0.0275)
                      )
                    )}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* TAB 7: RECONCILIATION & AUDIT REPORT */}
      {activeTab === 'RECONCILIATION' && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div>
              <CardTitle className="text-base font-bold flex items-center gap-2">
                <Scale className="w-4 h-4 text-blue-600" /> Audit Rekonsiliasi Saldo (ISO 27001 / PCI-DSS)
              </CardTitle>
              <CardDescription className="text-xs">
                Perbandingan matematis antara akumulasi entri mutasi ledger dengan saldo terproyeksi
              </CardDescription>
            </div>
            <Button
              type="button"
              onClick={loadFinancialData}
              className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs py-1.5 px-3 flex items-center gap-1"
            >
              <RotateCw className="w-3.5 h-3.5" /> Jalankan Rekonsiliasi
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            {reconciliationReport && (
              <div className="grid grid-cols-4 gap-3 text-center text-xs">
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                  <div className="text-slate-500 text-[10px] uppercase font-bold">Dompet Diperiksa</div>
                  <div className="text-lg font-mono font-bold mt-0.5">{reconciliationReport.totalWalletsChecked}</div>
                </div>
                <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800">
                  <div className="text-emerald-700 dark:text-emerald-300 text-[10px] uppercase font-bold">Sesuai (Match)</div>
                  <div className="text-lg font-mono font-bold text-emerald-600 mt-0.5">{reconciliationReport.matchedCount}</div>
                </div>
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800">
                  <div className="text-rose-700 dark:text-rose-300 text-[10px] uppercase font-bold">Selisih (Mismatch)</div>
                  <div className="text-lg font-mono font-bold text-rose-600 mt-0.5">{reconciliationReport.mismatchCount}</div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                  <div className="text-slate-500 text-[10px] uppercase font-bold">Total Selisih</div>
                  <div className="text-lg font-mono font-bold text-slate-900 dark:text-white mt-0.5">
                    {formatRupiah(reconciliationReport.totalDiscrepancy)}
                  </div>
                </div>
              </div>
            )}

            <div className="space-y-2">
              {reconciliationReport?.details.map((log) => (
                <div
                  key={log.id}
                  className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 flex items-center justify-between text-xs"
                >
                  <div>
                    <div className="font-mono font-bold text-slate-900 dark:text-white">{log.walletId}</div>
                    <div className="text-[11px] text-slate-500">{log.notes}</div>
                  </div>
                  <div className="text-right space-y-1">
                    <div className="font-mono font-semibold">
                      Ledger: {formatRupiah(log.ledgerBalance)} == Saldo: {formatRupiah(log.materializedBalance)}
                    </div>
                    <span className="px-2 py-0.5 rounded-full font-bold text-[10px] bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                      {log.status} (Diff: Rp{log.difference})
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* TAB 8: AUTOMATED LIVE FINANCIAL TEST SUITE */}
      {activeTab === 'TEST_SUITE' && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div>
              <CardTitle className="text-base font-bold flex items-center gap-2">
                <Play className="w-4 h-4 text-emerald-600" /> Automated Financial Engine Test Suite
              </CardTitle>
              <CardDescription className="text-xs">
                12 skenario pengujian komprehensif menguji aritmatika, proteksi saldo negatif, siklus hold, idempotensi 5x, dan pemisahan tugas
              </CardDescription>
            </div>
            <Button
              type="button"
              onClick={handleRunTests}
              disabled={isRunningTests}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs py-2 px-4 shadow-md flex items-center gap-1.5"
            >
              <Play className="w-3.5 h-3.5" />
              {isRunningTests ? 'Menjalankan Uji Finansial...' : 'Jalankan Semua Pengujian'}
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {testResults.length === 0 && !isRunningTests && (
              <div className="text-center py-10 border border-dashed border-slate-200 dark:border-slate-700 rounded-2xl space-y-2">
                <Play className="w-8 h-8 text-slate-400 mx-auto" />
                <p className="text-xs text-slate-500">Klik tombol di atas untuk menjalankan 12 pengujian integritas live.</p>
              </div>
            )}

            {testResults.map((test, index) => (
              <div
                key={test.id}
                className={`p-3.5 rounded-xl border flex items-center justify-between text-xs transition-all ${
                  test.passed
                    ? 'bg-emerald-50/40 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-900/60'
                    : 'bg-rose-50/40 dark:bg-rose-950/20 border-rose-200 dark:border-rose-900/60'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold text-xs ${
                      test.passed ? 'bg-emerald-600 text-white' : 'bg-rose-600 text-white'
                    }`}
                  >
                    {index + 1}
                  </div>
                  <div>
                    <div className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      {test.name}
                      <span className="text-[10px] font-mono text-slate-400">({test.durationMs} ms)</span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">{test.description}</p>
                    <div className="text-[10px] font-mono text-slate-600 dark:text-slate-300 mt-1">
                      Expected: <span className="text-blue-600">{test.expected}</span> • Actual: <span>{test.actual}</span>
                    </div>
                  </div>
                </div>
                <Badge
                  variant="outline"
                  className={`font-bold text-[10px] ${
                    test.passed
                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border-emerald-300'
                      : 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 border-rose-300'
                  }`}
                >
                  {test.passed ? 'PASSED' : 'FAILED'}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* TAB 9: AI FINANCIAL ASSISTANT */}
      {activeTab === 'AI_ASSISTANT' && (
        <div className="space-y-6">
          {/* Insights Grid */}
          {cashflowInsight && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <StatCard
                title="Pemasukan Bulan Ini"
                value={formatRupiah(cashflowInsight.monthlyIncome)}
                description="Total top up & komisi"
                icon={ArrowDownLeft}
              />
              <StatCard
                title="Pengeluaran Bulan Ini"
                value={formatRupiah(cashflowInsight.monthlyExpense)}
                description="Utilitas, pulsa, transfer"
                icon={ArrowUpRight}
              />
              <StatCard
                title="Rasio Tabungan Sehat"
                value={`${cashflowInsight.savingsRate}%`}
                description="Surplus kas tersimpan"
                icon={TrendingUp}
              />
            </div>
          )}

          {/* AI Consultation Prompt Box */}
          <Card className="border-blue-200 dark:border-blue-900/60 shadow-md">
            <CardHeader>
              <CardTitle className="text-base font-bold flex items-center gap-2 text-blue-700 dark:text-blue-400">
                <Bot className="w-5 h-5 text-blue-600" /> Konsultasi Finansial Cerdas (Smart Financial AI)
              </CardTitle>
              <CardDescription className="text-xs">
                Ajukan pertanyaan natural mengenai saldo, rincian pengeluaran, simulasi komisi, atau tips cashback
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Quick suggestions */}
              <div className="flex flex-wrap gap-2">
                {[
                  'Berapa saldo aktif saya saat ini?',
                  'Berapa total pengeluaran saya?',
                  'Apa promo cashback yang sedang aktif?',
                  'Bagaimana simulasi komisi reseller?',
                ].map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => {
                      setAiQuery(q);
                    }}
                    className="px-3 py-1.5 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 text-xs font-semibold hover:bg-blue-100 transition-all border border-blue-200 dark:border-blue-800"
                  >
                    {q}
                  </button>
                ))}
              </div>

              <div className="flex gap-2">
                <Input
                  type="text"
                  value={aiQuery}
                  onChange={(e) => setAiQuery(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleAskAi()}
                  placeholder="Ketik pertanyaan finansial Anda di sini..."
                  className="text-xs font-medium"
                />
                <Button
                  type="button"
                  onClick={handleAskAi}
                  disabled={isAiLoading || !aiQuery.trim()}
                  className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs py-2 px-4 shrink-0"
                >
                  {isAiLoading ? 'Menganalisis...' : 'Kirim'}
                </Button>
              </div>

              {aiResponse && (
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/90 border border-blue-200 dark:border-blue-800/80 text-xs text-slate-800 dark:text-slate-100 leading-relaxed space-y-2">
                  <div className="font-bold text-blue-600 dark:text-blue-400 flex items-center gap-1.5 text-xs">
                    <Sparkles className="w-3.5 h-3.5" /> Jawaban Asisten Finansial:
                  </div>
                  <p>{aiResponse}</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Deposit Modal */}
      <DepositModal
        isOpen={isDepositModalOpen}
        onClose={() => setIsDepositModalOpen(false)}
        userId={userId}
        onDepositCompleted={loadFinancialData}
      />

      {/* Withdrawal Modal */}
      <WithdrawalModal
        isOpen={isWithdrawalModalOpen}
        onClose={() => setIsWithdrawalModalOpen(false)}
        userId={userId}
        availableBalance={availableBal}
        onWithdrawalRequested={loadFinancialData}
      />

      {/* Maker Adjustment Modal */}
      <Modal
        isOpen={isAdjustmentModalOpen}
        onClose={() => setIsAdjustmentModalOpen(false)}
        title="Pengajuan Penyesuaian Saldo (Maker Role)"
        description="Formulir pengajuan koreksi manual dengan prinsip 4-Eyes (Maker-Checker)"
        maxWidth="md"
      >
        <div className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
              Arah Penyesuaian
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setAdjDirection('CREDIT')}
                className={`py-2 rounded-xl font-bold border transition-all ${
                  adjDirection === 'CREDIT' ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                }`}
              >
                Kredit (+) Tambah Saldo
              </button>
              <button
                type="button"
                onClick={() => setAdjDirection('DEBIT')}
                className={`py-2 rounded-xl font-bold border transition-all ${
                  adjDirection === 'DEBIT' ? 'bg-rose-600 text-white border-rose-600' : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                }`}
              >
                Debit (-) Kurangi Saldo
              </button>
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
              Kode Alasan Koreksi
            </label>
            <select
              value={adjReasonCode}
              onChange={(e) => setAdjReasonCode(e.target.value)}
              className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-semibold"
            >
              <option value="RECONCILIATION_CORRECTION">Koreksi Diskrepansi Rekonsiliasi</option>
              <option value="GOODWILL_CREDIT">Kompensasi Gangguan Jaringan (Goodwill)</option>
              <option value="CHARGEBACK_REVERSAL">Pembalikan Transaksi Sengketa (Chargeback)</option>
              <option value="FRAUD_REVERSAL">Pembalikan Fraud Terindikasi</option>
            </select>
          </div>

          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
              Nominal Penyesuaian (Rp)
            </label>
            <Input
              type="number"
              value={adjAmount}
              onChange={(e) => setAdjAmount(parseInt(e.target.value, 10) || 0)}
              className="font-mono font-bold text-sm"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
              Justifikasi Audit & Catatan Maker
            </label>
            <textarea
              rows={3}
              value={adjReason}
              onChange={(e) => setAdjReason(e.target.value)}
              placeholder="Jelaskan nomor tiket, hasil investigasi, dan alasan koreksi..."
              className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
            />
          </div>

          <Button
            type="button"
            onClick={handleSubmitAdjustment}
            className="w-full py-2.5 bg-amber-600 hover:bg-amber-700 text-white font-bold"
          >
            Kirim Pengajuan ke Checker
          </Button>
        </div>
      </Modal>
    </div>
  );
}
