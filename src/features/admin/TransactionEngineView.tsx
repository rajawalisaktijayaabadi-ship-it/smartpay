import React, { useState, useEffect } from 'react';
import {
  Activity,
  Search,
  Filter,
  RefreshCw,
  Eye,
  RotateCcw,
  CheckCircle2,
  XCircle,
  Clock,
  AlertTriangle,
  Play,
  FileText,
  ShieldCheck,
  Zap,
  ArrowRight,
  TrendingUp,
  Layers,
  Printer,
  ChevronRight,
  Check,
  Copy,
  Server,
  DollarSign,
  Send,
  PlusCircle,
} from 'lucide-react';
import {
  Transaction,
  TransactionStatus,
  TransactionType,
  ServiceType,
  TransactionReceipt,
  TransactionTimelineStep,
} from '../../types/transaction';
import { TRANSACTION_STATUS_LABELS } from '../../constants/transaction-status';
import { TestSuiteSummary } from '../../services/transaction/transaction-test-suite.service';

export const TransactionEngineView: React.FC = () => {
  const [activeMainTab, setActiveMainTab] = useState<'TRANSACTIONS' | 'TEST_SUITE' | 'METRICS'>('TRANSACTIONS');
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [metrics, setMetrics] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedTrxId, setSelectedTrxId] = useState<string | null>(null);
  const [trxDetail, setTrxDetail] = useState<{
    transaction: Transaction;
    attempts: any[];
    logs: any[];
    timeline: TransactionTimelineStep[];
    receipt: TransactionReceipt;
  } | null>(null);
  const [modalTab, setModalTab] = useState<'TIMELINE' | 'INFO' | 'ATTEMPTS' | 'LOGS' | 'RECEIPT'>('TIMELINE');

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [serviceFilter, setServiceFilter] = useState<string>('ALL');
  const [providerFilter, setProviderFilter] = useState<string>('ALL');

  // Action Modals
  const [refundModalOpen, setRefundModalOpen] = useState(false);
  const [refundAmount, setRefundAmount] = useState<number>(0);
  const [refundReason, setRefundReason] = useState('Permintaan refund customer service');
  const [actionLoading, setActionLoading] = useState(false);
  const [actionSuccessMessage, setActionSuccessMessage] = useState<string | null>(null);

  // New Transaction Simulator Modal
  const [newTrxModalOpen, setNewTrxModalOpen] = useState(false);
  const [newTrxForm, setNewTrxForm] = useState({
    serviceType: ServiceType.PULSA,
    transactionType: TransactionType.PPOB,
    amount: 50000,
    customerPhone: '081234567890',
    productCode: 'TSEL50',
    productName: 'Telkomsel 50.000',
    providerId: 'IAK',
    autoProcess: true,
  });

  // Test Suite State
  const [testReport, setTestReport] = useState<TestSuiteSummary | null>(null);
  const [isTesting, setIsTesting] = useState(false);

  // Load Transactions & Metrics
  const loadData = async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter !== 'ALL') params.append('status', statusFilter);
      if (serviceFilter !== 'ALL') params.append('serviceType', serviceFilter);
      if (providerFilter !== 'ALL') params.append('providerId', providerFilter);
      if (searchQuery.trim()) params.append('search', searchQuery.trim());

      const [resTrx, resMetrics] = await Promise.all([
        fetch(`/api/transactions?${params.toString()}`).then((r) => r.json()),
        fetch('/api/transactions/metrics/stats').then((r) => r.json()),
      ]);

      if (resTrx.success) {
        setTransactions(resTrx.data || []);
      }
      if (resMetrics.success) {
        setMetrics(resMetrics.data);
      }
    } catch (err) {
      console.error('Failed loading transaction data', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [statusFilter, serviceFilter, providerFilter]);

  // Load Detail Modal
  const openDetailModal = async (id: string) => {
    setSelectedTrxId(id);
    setModalTab('TIMELINE');
    try {
      const res = await fetch(`/api/transactions/${id}`).then((r) => r.json());
      if (res.success) {
        setTrxDetail(res.data);
      }
    } catch (err) {
      console.error('Failed loading transaction details', err);
    }
  };

  // Run Retry Action
  const handleRetry = async (trxId: string) => {
    setActionLoading(true);
    try {
      const res = await fetch(`/api/transactions/${trxId}/retry`, { method: 'POST' }).then((r) => r.json());
      if (res.success) {
        setActionSuccessMessage(`Transaksi ${trxId} berhasil di-retry! Status baru: ${res.data.status}`);
        loadData();
        if (selectedTrxId) openDetailModal(trxId);
      } else {
        alert(res.error?.message || 'Gagal melakukan retry');
      }
    } catch (err: any) {
      alert(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  // Run Inquiry Action
  const handleInquiry = async (trxId: string) => {
    setActionLoading(true);
    try {
      const res = await fetch(`/api/transactions/${trxId}/inquiry`, { method: 'POST' }).then((r) => r.json());
      if (res.success) {
        setActionSuccessMessage(`Inquiry upstream selesai. Status: ${res.data.status}`);
        loadData();
        if (selectedTrxId) openDetailModal(trxId);
      } else {
        alert(res.error?.message || 'Gagal inquiry');
      }
    } catch (err: any) {
      alert(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  // Run Cancel Action
  const handleCancel = async (trxId: string) => {
    if (!confirm('Apakah Anda yakin ingin membatalkan transaksi ini?')) return;
    setActionLoading(true);
    try {
      const res = await fetch(`/api/transactions/${trxId}/cancel`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: 'Dibatalkan dari Admin Panel' }),
      }).then((r) => r.json());

      if (res.success) {
        setActionSuccessMessage(`Transaksi ${trxId} berhasil dibatalkan.`);
        loadData();
        if (selectedTrxId) openDetailModal(trxId);
      } else {
        alert(res.error?.message || 'Gagal membatalkan');
      }
    } catch (err: any) {
      alert(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  // Submit Refund
  const handleRefundSubmit = async () => {
    if (!trxDetail) return;
    setActionLoading(true);
    try {
      const res = await fetch(`/api/transactions/${trxDetail.transaction.transactionId}/refund`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: refundAmount,
          reason: refundReason,
          requestedBy: 'ADMIN_SUPERVISOR',
        }),
      }).then((r) => r.json());

      if (res.success) {
        setRefundModalOpen(false);
        setActionSuccessMessage(`Refund Rp ${refundAmount.toLocaleString('id-ID')} berhasil! Status: ${res.data.newStatus}`);
        loadData();
        openDetailModal(trxDetail.transaction.transactionId);
      } else {
        alert(res.error?.message || 'Gagal proses refund');
      }
    } catch (err: any) {
      alert(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  // Run Background Recovery Sweep
  const handleRecoverySweep = async () => {
    setActionLoading(true);
    try {
      const res = await fetch('/api/transactions/recovery/sweep', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ thresholdMs: 30000 }),
      }).then((r) => r.json());

      if (res.success) {
        setActionSuccessMessage(
          `Recovery sweep selesai: Dipindai ${res.data.scannedCount} transaksi, ${res.data.recoveredSuccess} pulih ke SUCCESS.`
        );
        loadData();
      }
    } catch (err: any) {
      alert(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  // Create Simulated Transaction
  const handleCreateTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionLoading(true);
    try {
      const res = await fetch('/api/transactions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'idempotency-key': `idem_${Date.now()}_sim`,
        },
        body: JSON.stringify({
          userId: 'usr_cust_01',
          ...newTrxForm,
        }),
      }).then((r) => r.json());

      if (res.success) {
        setNewTrxModalOpen(false);
        setActionSuccessMessage(`Transaksi baru ${res.data.transactionId} berhasil dieksekusi (${res.data.status})`);
        loadData();
        openDetailModal(res.data.transactionId);
      } else {
        alert(res.error?.message || 'Gagal membuat transaksi');
      }
    } catch (err: any) {
      alert(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  // Run Automated Test Suite
  const handleRunTestSuite = async () => {
    setIsTesting(true);
    try {
      const res = await fetch('/api/transactions/test-suite/run', { method: 'POST' }).then((r) => r.json());
      if (res.success) {
        setTestReport(res.data);
      }
    } catch (err) {
      console.error('Failed executing test suite', err);
    } finally {
      setIsTesting(false);
    }
  };

  // Status Badge Helper
  const getStatusBadge = (status: TransactionStatus) => {
    switch (status) {
      case TransactionStatus.SUCCESS:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <CheckCircle2 className="w-3.5 h-3.5" />
            {TRANSACTION_STATUS_LABELS[status]}
          </span>
        );
      case TransactionStatus.PROCESSING:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-sky-50 text-sky-700 border border-sky-200 animate-pulse">
            <Zap className="w-3.5 h-3.5" />
            {TRANSACTION_STATUS_LABELS[status]}
          </span>
        );
      case TransactionStatus.PENDING:
      case TransactionStatus.INITIATED:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
            <Clock className="w-3.5 h-3.5" />
            {TRANSACTION_STATUS_LABELS[status]}
          </span>
        );
      case TransactionStatus.FAILED:
      case TransactionStatus.EXPIRED:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
            <XCircle className="w-3.5 h-3.5" />
            {TRANSACTION_STATUS_LABELS[status]}
          </span>
        );
      case TransactionStatus.PARTIALLY_REFUNDED:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
            <RotateCcw className="w-3.5 h-3.5" />
            {TRANSACTION_STATUS_LABELS[status]}
          </span>
        );
      case TransactionStatus.REFUNDED:
      case TransactionStatus.CANCELLED:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-300">
            <RotateCcw className="w-3.5 h-3.5" />
            {TRANSACTION_STATUS_LABELS[status]}
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-600">
            {status}
          </span>
        );
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Toast Alert */}
      {actionSuccessMessage && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-xl flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span className="text-sm font-medium">{actionSuccessMessage}</span>
          </div>
          <button
            onClick={() => setActionSuccessMessage(null)}
            className="text-emerald-600 hover:text-emerald-900 text-sm font-bold ml-4"
          >
            ✕
          </button>
        </div>
      )}

      {/* Header Banner */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-md">
              <Zap className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Transaction Engine Hub</h1>
              <p className="text-sm text-slate-500">
                Core Transaction Processing, Strict State Machine, Idempotency & Provider Gateway
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          <button
            onClick={handleRecoverySweep}
            disabled={actionLoading}
            className="flex-1 md:flex-none inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 transition"
          >
            <RefreshCw className={`w-4 h-4 ${actionLoading ? 'animate-spin' : ''}`} />
            Recovery Sweep
          </button>

          <button
            onClick={() => setNewTrxModalOpen(true)}
            className="flex-1 md:flex-none inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-blue-600 hover:bg-blue-700 text-white shadow-sm transition"
          >
            <PlusCircle className="w-4 h-4" />
            Inisiasi Transaksi Baru
          </button>
        </div>
      </div>

      {/* Main Tabs Navigation */}
      <div className="flex border-b border-slate-200 gap-6">
        <button
          onClick={() => setActiveMainTab('TRANSACTIONS')}
          className={`pb-3 font-semibold text-sm transition relative ${
            activeMainTab === 'TRANSACTIONS'
              ? 'text-blue-600 border-b-2 border-blue-600'
              : 'text-slate-500 hover:text-slate-900'
          }`}
        >
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4" />
            Daftar Transaksi Realtime
          </div>
        </button>

        <button
          onClick={() => {
            setActiveMainTab('TEST_SUITE');
            if (!testReport) handleRunTestSuite();
          }}
          className={`pb-3 font-semibold text-sm transition relative ${
            activeMainTab === 'TEST_SUITE'
              ? 'text-blue-600 border-b-2 border-blue-600'
              : 'text-slate-500 hover:text-slate-900'
          }`}
        >
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4" />
            Automated Engine Test Suite (16 Tests)
            {testReport && (
              <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                {testReport.passedCount}/{testReport.totalTests}
              </span>
            )}
          </div>
        </button>
      </div>

      {/* TAB 1: TRANSACTIONS LIST */}
      {activeMainTab === 'TRANSACTIONS' && (
        <div className="space-y-6">
          {/* Executive Metrics Overview */}
          {metrics && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                <div className="flex items-center justify-between text-slate-500 mb-2">
                  <span className="text-xs font-medium uppercase tracking-wider">Total Transaksi</span>
                  <Layers className="w-4 h-4 text-blue-500" />
                </div>
                <div className="text-2xl font-bold text-slate-900">{metrics.totalCount.toLocaleString('id-ID')}</div>
                <div className="text-xs text-slate-500 mt-1">
                  Rp {(metrics.totalVolume || 0).toLocaleString('id-ID')}
                </div>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                <div className="flex items-center justify-between text-slate-500 mb-2">
                  <span className="text-xs font-medium uppercase tracking-wider">Sukses</span>
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                </div>
                <div className="text-2xl font-bold text-emerald-600">
                  {metrics.successCount.toLocaleString('id-ID')}
                </div>
                <div className="text-xs text-emerald-700 mt-1">
                  Rate: {metrics.successRate.toFixed(1)}%
                </div>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                <div className="flex items-center justify-between text-slate-500 mb-2">
                  <span className="text-xs font-medium uppercase tracking-wider">Pending / Processing</span>
                  <Clock className="w-4 h-4 text-amber-500" />
                </div>
                <div className="text-2xl font-bold text-amber-600">
                  {(metrics.pendingCount + metrics.processingCount).toLocaleString('id-ID')}
                </div>
                <div className="text-xs text-slate-500 mt-1">
                  {metrics.processingCount} di provider gateway
                </div>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                <div className="flex items-center justify-between text-slate-500 mb-2">
                  <span className="text-xs font-medium uppercase tracking-wider">Gagal / Dibatalkan</span>
                  <XCircle className="w-4 h-4 text-rose-500" />
                </div>
                <div className="text-2xl font-bold text-rose-600">
                  {(metrics.failedCount + metrics.cancelledCount).toLocaleString('id-ID')}
                </div>
                <div className="text-xs text-slate-500 mt-1">
                  {metrics.expiredCount} kedaluwarsa
                </div>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                <div className="flex items-center justify-between text-slate-500 mb-2">
                  <span className="text-xs font-medium uppercase tracking-wider">Total Refund</span>
                  <RotateCcw className="w-4 h-4 text-indigo-500" />
                </div>
                <div className="text-2xl font-bold text-indigo-600">
                  {metrics.refundedCount.toLocaleString('id-ID')}
                </div>
                <div className="text-xs text-slate-500 mt-1">
                  Rp {(metrics.totalRefundedAmount || 0).toLocaleString('id-ID')}
                </div>
              </div>
            </div>
          )}

          {/* Search & Filter Bar */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row gap-3">
            <div className="flex-1 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
              <input
                type="text"
                placeholder="Cari TRX ID, Order ID, No Pelanggan, atau Produk..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && loadData()}
                className="w-full pl-10 pr-4 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 text-sm rounded-xl border border-slate-200 bg-white font-medium text-slate-700"
              >
                <option value="ALL">Semua Status</option>
                <option value="SUCCESS">SUCCESS (Sukses)</option>
                <option value="PROCESSING">PROCESSING (Diproses)</option>
                <option value="PENDING">PENDING (Menunggu)</option>
                <option value="FAILED">FAILED (Gagal)</option>
                <option value="PARTIALLY_REFUNDED">PARTIALLY REFUNDED</option>
                <option value="REFUNDED">REFUNDED (Penuh)</option>
                <option value="CANCELLED">CANCELLED (Batal)</option>
              </select>

              <select
                value={serviceFilter}
                onChange={(e) => setServiceFilter(e.target.value)}
                className="px-3 py-2 text-sm rounded-xl border border-slate-200 bg-white font-medium text-slate-700"
              >
                <option value="ALL">Semua Layanan</option>
                <option value="PULSA">PULSA</option>
                <option value="DATA">DATA</option>
                <option value="PLN">PLN Listrik</option>
                <option value="PDAM">PDAM Air</option>
                <option value="BPJS">BPJS Kesehatan</option>
                <option value="EWALLET">E-Wallet Topup</option>
                <option value="GAME">Voucher Game</option>
                <option value="TRAIN">Tiket Kereta</option>
                <option value="FLIGHT">Tiket Pesawat</option>
                <option value="PAYMENT">Payment Gateway</option>
                <option value="DEPOSIT">Deposit Saldo</option>
              </select>

              <select
                value={providerFilter}
                onChange={(e) => setProviderFilter(e.target.value)}
                className="px-3 py-2 text-sm rounded-xl border border-slate-200 bg-white font-medium text-slate-700"
              >
                <option value="ALL">Semua Provider</option>
                <option value="IAK">IAK (PPOB H2H)</option>
                <option value="TRIPAY">Tripay Payment</option>
                <option value="KAI_TRAVEL">KAI Official API</option>
              </select>

              <button
                onClick={loadData}
                className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-medium transition"
              >
                Terapkan
              </button>
            </div>
          </div>

          {/* Transactions Table */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    <th className="py-3 px-4">Transaksi & Order</th>
                    <th className="py-3 px-4">Layanan & Produk</th>
                    <th className="py-3 px-4">Tujuan / Akun</th>
                    <th className="py-3 px-4 text-right">Nominal (IDR)</th>
                    <th className="py-3 px-4 text-center">Provider / Attempt</th>
                    <th className="py-3 px-4 text-center">Status</th>
                    <th className="py-3 px-4 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {isLoading ? (
                    <tr>
                      <td colSpan={7} className="text-center py-12 text-slate-400">
                        <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-blue-500" />
                        Memuat data transaksi...
                      </td>
                    </tr>
                  ) : transactions.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="text-center py-12 text-slate-400">
                        Tidak ada transaksi yang cocok dengan kriteria filter.
                      </td>
                    </tr>
                  ) : (
                    transactions.map((trx) => (
                      <tr key={trx.id} className="hover:bg-slate-50/80 transition">
                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-slate-900">{trx.transactionId}</div>
                          <div className="text-xs text-slate-500">{trx.orderId}</div>
                          <div className="text-[11px] text-slate-400 mt-0.5">
                            {new Date(trx.createdAt).toLocaleString('id-ID')}
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="inline-block px-2 py-0.5 rounded text-xs font-medium bg-slate-100 text-slate-700 mb-1">
                            {trx.serviceType}
                          </div>
                          <div className="font-medium text-slate-900 text-xs truncate max-w-[180px]">
                            {trx.productName || trx.productCode || '-'}
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="font-medium text-slate-900 text-xs">
                            {trx.customerPhone || trx.customerAccountNo || trx.userId}
                          </div>
                          <div className="text-[11px] text-slate-400">User: {trx.userId}</div>
                        </td>

                        <td className="py-3.5 px-4 text-right">
                          <div className="font-bold text-slate-900">
                            Rp {trx.totalAmount.toLocaleString('id-ID')}
                          </div>
                          {trx.feeAmount > 0 && (
                            <div className="text-[11px] text-slate-400">
                              +Fee Rp {trx.feeAmount.toLocaleString('id-ID')}
                            </div>
                          )}
                          {trx.refundedAmount > 0 && (
                            <div className="text-[11px] text-rose-600 font-medium">
                              -Ref Rp {trx.refundedAmount.toLocaleString('id-ID')}
                            </div>
                          )}
                        </td>

                        <td className="py-3.5 px-4 text-center">
                          <span className="px-2 py-0.5 rounded text-xs font-semibold bg-slate-100 text-slate-700">
                            {trx.providerId || 'IAK'}
                          </span>
                          <div className="text-[11px] text-slate-400 mt-1">
                            {trx.attemptCount} / {trx.maxAttempts}x Attempt
                          </div>
                        </td>

                        <td className="py-3.5 px-4 text-center">
                          {getStatusBadge(trx.status)}
                        </td>

                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => openDetailModal(trx.transactionId)}
                              title="Lihat Detail & Timeline"
                              className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-blue-600 transition"
                            >
                              <Eye className="w-4 h-4" />
                            </button>

                            {(trx.status === TransactionStatus.PENDING || trx.status === TransactionStatus.FAILED) && (
                              <button
                                onClick={() => handleRetry(trx.transactionId)}
                                title="Retry Eksekusi"
                                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-emerald-600 transition"
                              >
                                <RotateCcw className="w-4 h-4" />
                              </button>
                            )}

                            {trx.status === TransactionStatus.PROCESSING && (
                              <button
                                onClick={() => handleInquiry(trx.transactionId)}
                                title="Inquiry Status Upstream"
                                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-sky-600 transition"
                              >
                                <RefreshCw className="w-4 h-4" />
                              </button>
                            )}

                            {(trx.status === TransactionStatus.SUCCESS || trx.status === TransactionStatus.PARTIALLY_REFUNDED) && (
                              <button
                                onClick={() => {
                                  openDetailModal(trx.transactionId);
                                  setRefundAmount(trx.amount - (trx.refundedAmount || 0));
                                  setRefundModalOpen(true);
                                }}
                                title="Refund Transaksi"
                                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-indigo-600 transition"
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
          </div>
        </div>
      )}

      {/* TAB 2: AUTOMATED ENGINE TEST SUITE */}
      {activeMainTab === 'TEST_SUITE' && (
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-slate-900">Transaction Engine Test Automation Matrix</h2>
              <p className="text-sm text-slate-500">
                16 skenario pengujian komprehensif: State machine, 10x idempotency, exponential backoff, fast-fail, timeout preservation, signature verification, row-level mutex, double-entry ledger posting, refund & recovery.
              </p>
            </div>

            <button
              onClick={handleRunTestSuite}
              disabled={isTesting}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-md transition"
            >
              <Play className={`w-4 h-4 ${isTesting ? 'animate-spin' : ''}`} />
              {isTesting ? 'Menjalankan Tes...' : 'Jalankan Semua 16 Tes'}
            </button>
          </div>

          {testReport && (
            <div className="space-y-6">
              {/* Test Stats Header */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                  <span className="text-xs font-semibold text-slate-500 uppercase">Total Skenario</span>
                  <div className="text-3xl font-black text-slate-900 mt-1">{testReport.totalTests}</div>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-emerald-200 bg-emerald-50/50 shadow-sm">
                  <span className="text-xs font-semibold text-emerald-700 uppercase">Passed (Lolos)</span>
                  <div className="text-3xl font-black text-emerald-600 mt-1">{testReport.passedCount}</div>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-rose-200 bg-rose-50/50 shadow-sm">
                  <span className="text-xs font-semibold text-rose-700 uppercase">Failed (Gagal)</span>
                  <div className="text-3xl font-black text-rose-600 mt-1">{testReport.failedCount}</div>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                  <span className="text-xs font-semibold text-slate-500 uppercase">Durasi Eksekusi</span>
                  <div className="text-3xl font-black text-blue-600 mt-1">{testReport.durationMs} ms</div>
                </div>
              </div>

              {/* Test Cases Table */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="divide-y divide-slate-100">
                  {testReport.results.map((test) => (
                    <div key={test.id} className="p-4 hover:bg-slate-50 transition flex items-start gap-4">
                      <div className="shrink-0 mt-0.5">
                        {test.passed ? (
                          <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center">
                            <Check className="w-5 h-5 font-bold" />
                          </div>
                        ) : (
                          <div className="w-8 h-8 rounded-full bg-rose-100 text-rose-700 flex items-center justify-center">
                            <XCircle className="w-5 h-5 font-bold" />
                          </div>
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                            {test.id}
                          </span>
                          <span className="text-xs font-semibold px-2 py-0.5 rounded bg-blue-50 text-blue-700">
                            {test.category}
                          </span>
                          <h4 className="text-sm font-bold text-slate-900">{test.scenario}</h4>
                        </div>
                        <p className="text-xs text-slate-600 mt-1">{test.description}</p>

                        <div className="mt-2 grid grid-cols-1 md:grid-cols-2 gap-2 text-xs bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                          <div>
                            <span className="font-semibold text-slate-500">Expected:</span>{' '}
                            <span className="text-slate-800 font-mono">{test.expected}</span>
                          </div>
                          <div>
                            <span className="font-semibold text-slate-500">Actual:</span>{' '}
                            <span className={`font-mono ${test.passed ? 'text-emerald-700 font-bold' : 'text-rose-700 font-bold'}`}>
                              {test.actual}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="text-right text-xs text-slate-400 font-mono shrink-0">
                        {test.durationMs}ms
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* DETAIL MODAL (Interactive 5 Tabs) */}
      {selectedTrxId && trxDetail && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-4xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-slate-200">
            {/* Modal Header */}
            <div className="p-6 border-b border-slate-200 flex items-center justify-between">
              <div>
                <div className="flex items-center gap-3">
                  <h3 className="text-xl font-bold text-slate-900">{trxDetail.transaction.transactionId}</h3>
                  {getStatusBadge(trxDetail.transaction.status)}
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Order ID: {trxDetail.transaction.orderId} • Dibuat: {new Date(trxDetail.transaction.createdAt).toLocaleString('id-ID')}
                </p>
              </div>

              <button
                onClick={() => setSelectedTrxId(null)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
              >
                ✕
              </button>
            </div>

            {/* Modal Navigation Tabs */}
            <div className="flex border-b border-slate-200 px-6 gap-6 bg-slate-50/50">
              <button
                onClick={() => setModalTab('TIMELINE')}
                className={`py-3 text-xs font-bold transition border-b-2 ${
                  modalTab === 'TIMELINE' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-900'
                }`}
              >
                Visual State Machine Timeline
              </button>
              <button
                onClick={() => setModalTab('INFO')}
                className={`py-3 text-xs font-bold transition border-b-2 ${
                  modalTab === 'INFO' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-900'
                }`}
              >
                Informasi & Idempotency
              </button>
              <button
                onClick={() => setModalTab('ATTEMPTS')}
                className={`py-3 text-xs font-bold transition border-b-2 ${
                  modalTab === 'ATTEMPTS' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-900'
                }`}
              >
                Provider Attempts ({trxDetail.attempts.length})
              </button>
              <button
                onClick={() => setModalTab('LOGS')}
                className={`py-3 text-xs font-bold transition border-b-2 ${
                  modalTab === 'LOGS' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-900'
                }`}
              >
                Immutable Logs ({trxDetail.logs.length})
              </button>
              <button
                onClick={() => setModalTab('RECEIPT')}
                className={`py-3 text-xs font-bold transition border-b-2 ${
                  modalTab === 'RECEIPT' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-900'
                }`}
              >
                Struk Pembayaran
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto flex-1 space-y-6">
              {/* TAB: TIMELINE */}
              {modalTab === 'TIMELINE' && (
                <div className="space-y-6">
                  <div className="relative pl-6 space-y-6 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
                    {trxDetail.timeline.map((step, idx) => (
                      <div key={step.id} className="relative flex items-start gap-4">
                        <div
                          className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 -ml-6 border-2 ${
                            step.status === 'COMPLETED'
                              ? 'bg-emerald-600 text-white border-white'
                              : step.status === 'IN_PROGRESS'
                              ? 'bg-sky-500 text-white border-white animate-pulse'
                              : step.status === 'FAILED'
                              ? 'bg-rose-600 text-white border-white'
                              : 'bg-slate-200 text-slate-500 border-white'
                          }`}
                        >
                          {step.status === 'COMPLETED' ? (
                            <Check className="w-3.5 h-3.5" />
                          ) : step.status === 'FAILED' ? (
                            <XCircle className="w-3.5 h-3.5" />
                          ) : (
                            <span className="text-[10px] font-bold">{idx + 1}</span>
                          )}
                        </div>

                        <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex-1">
                          <div className="flex items-center justify-between">
                            <h4 className="text-sm font-bold text-slate-900">{step.title}</h4>
                            {step.timestamp && (
                              <span className="text-xs text-slate-400 font-mono">
                                {new Date(step.timestamp).toLocaleTimeString('id-ID')}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-600 mt-1">{step.description}</p>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Actions Bar inside Modal */}
                  <div className="flex flex-wrap gap-2 pt-4 border-t border-slate-200">
                    {(trxDetail.transaction.status === TransactionStatus.PENDING ||
                      trxDetail.transaction.status === TransactionStatus.FAILED) && (
                      <button
                        onClick={() => handleRetry(trxDetail.transaction.transactionId)}
                        disabled={actionLoading}
                        className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white"
                      >
                        Retry Transaksi
                      </button>
                    )}

                    {trxDetail.transaction.status === TransactionStatus.PROCESSING && (
                      <button
                        onClick={() => handleInquiry(trxDetail.transaction.transactionId)}
                        disabled={actionLoading}
                        className="px-4 py-2 rounded-xl text-xs font-bold bg-sky-600 hover:bg-sky-700 text-white"
                      >
                        Inquiry Gateway Status
                      </button>
                    )}

                    {(trxDetail.transaction.status === TransactionStatus.SUCCESS ||
                      trxDetail.transaction.status === TransactionStatus.PARTIALLY_REFUNDED) && (
                      <button
                        onClick={() => {
                          setRefundAmount(
                            trxDetail.transaction.amount - (trxDetail.transaction.refundedAmount || 0)
                          );
                          setRefundModalOpen(true);
                        }}
                        className="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white"
                      >
                        Proses Refund
                      </button>
                    )}

                    {trxDetail.transaction.status !== TransactionStatus.SUCCESS &&
                      trxDetail.transaction.status !== TransactionStatus.CANCELLED &&
                      trxDetail.transaction.status !== TransactionStatus.REFUNDED && (
                        <button
                          onClick={() => handleCancel(trxDetail.transaction.transactionId)}
                          className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 hover:bg-rose-50 hover:text-rose-700 text-slate-700"
                        >
                          Batalkan Transaksi
                        </button>
                      )}
                  </div>
                </div>
              )}

              {/* TAB: INFO */}
              {modalTab === 'INFO' && (
                <div className="space-y-4 text-xs">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
                      <h5 className="font-bold text-slate-900 uppercase">Parameter Finansial</h5>
                      <div className="flex justify-between py-1 border-b border-slate-200">
                        <span className="text-slate-500">Nominal Pokok</span>
                        <span className="font-semibold">Rp {trxDetail.transaction.amount.toLocaleString('id-ID')}</span>
                      </div>
                      <div className="flex justify-between py-1 border-b border-slate-200">
                        <span className="text-slate-500">Fee Transaksi</span>
                        <span className="font-semibold">Rp {trxDetail.transaction.feeAmount.toLocaleString('id-ID')}</span>
                      </div>
                      <div className="flex justify-between py-1 border-b border-slate-200">
                        <span className="text-slate-500">Diskon</span>
                        <span className="font-semibold">Rp {trxDetail.transaction.discountAmount.toLocaleString('id-ID')}</span>
                      </div>
                      <div className="flex justify-between py-1 font-bold text-slate-900">
                        <span>Total Bayar</span>
                        <span className="text-blue-600">Rp {trxDetail.transaction.totalAmount.toLocaleString('id-ID')}</span>
                      </div>
                    </div>

                    <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
                      <h5 className="font-bold text-slate-900 uppercase">Idempotency & Keamanan</h5>
                      <div className="py-1">
                        <div className="text-slate-500">Idempotency Key:</div>
                        <div className="font-mono bg-white p-1 rounded border border-slate-200 text-[11px] truncate">
                          {trxDetail.transaction.idempotencyKey || 'N/A'}
                        </div>
                      </div>
                      <div className="py-1">
                        <div className="text-slate-500">Provider Reference:</div>
                        <div className="font-mono bg-white p-1 rounded border border-slate-200 text-[11px] truncate">
                          {trxDetail.transaction.providerReference || 'N/A'}
                        </div>
                      </div>
                      <div className="py-1">
                        <div className="text-slate-500">Ledger Journal Ref:</div>
                        <div className="font-mono bg-white p-1 rounded border border-slate-200 text-[11px] truncate text-emerald-700">
                          {(trxDetail.transaction.metadata?.journalId as string) || 'Posted in Immutable Ledger'}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB: ATTEMPTS */}
              {modalTab === 'ATTEMPTS' && (
                <div className="space-y-4">
                  {trxDetail.attempts.length === 0 ? (
                    <div className="text-center py-8 text-slate-400 text-xs">Belum ada catatan upstream attempt.</div>
                  ) : (
                    trxDetail.attempts.map((att) => (
                      <div key={att.id} className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-slate-900 text-xs">
                            Attempt #{att.attemptNumber} - Provider {att.providerId}
                          </span>
                          {getStatusBadge(att.status)}
                        </div>
                        <div className="text-xs text-slate-500">
                          Mulai: {new Date(att.startedAt).toLocaleTimeString('id-ID')} • Selesai:{' '}
                          {att.completedAt ? new Date(att.completedAt).toLocaleTimeString('id-ID') : 'In progress'}
                        </div>
                        {att.errorMessage && (
                          <div className="bg-rose-50 text-rose-700 p-2 rounded text-xs border border-rose-200 font-mono">
                            Error: {att.errorMessage}
                          </div>
                        )}
                        <details className="text-xs">
                          <summary className="cursor-pointer text-blue-600 font-semibold">Lihat Raw Request / Response</summary>
                          <pre className="mt-2 bg-slate-900 text-slate-100 p-3 rounded-lg overflow-x-auto text-[11px] font-mono">
                            {JSON.stringify(
                              { request: att.requestPayload, response: att.responsePayload },
                              null,
                              2
                            )}
                          </pre>
                        </details>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* TAB: LOGS */}
              {modalTab === 'LOGS' && (
                <div className="space-y-3">
                  {trxDetail.logs.map((log) => (
                    <div key={log.id} className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 flex items-start gap-3">
                      <div className="w-2 h-2 rounded-full bg-blue-600 mt-2 shrink-0" />
                      <div className="flex-1 min-w-0 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-slate-900">{log.eventType}</span>
                          <span className="text-slate-400 font-mono">{new Date(log.createdAt).toLocaleString('id-ID')}</span>
                        </div>
                        <p className="text-slate-600 mt-0.5">{log.message}</p>
                        <div className="text-[11px] text-slate-400 mt-1">
                          Source: {log.source} • Actor: {log.actorType} ({log.actorId || '-'})
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* TAB: RECEIPT */}
              {modalTab === 'RECEIPT' && (
                <div className="max-w-md mx-auto bg-white p-6 rounded-2xl border border-slate-300 shadow-md space-y-4 text-center">
                  <div className="text-xl font-bold text-slate-900">SMARTPAY INDONESIA</div>
                  <div className="text-xs text-slate-500">Struk Resmi Pembayaran Transaksi</div>
                  <div className="border-t border-b border-dashed border-slate-300 py-3 text-xs text-left space-y-1.5">
                    <div className="flex justify-between">
                      <span className="text-slate-500">No. Transaksi</span>
                      <span className="font-mono font-bold">{trxDetail.receipt.transactionId}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Layanan</span>
                      <span className="font-semibold">{trxDetail.receipt.productName}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Tujuan</span>
                      <span className="font-mono">{trxDetail.receipt.customerIdentifier}</span>
                    </div>
                    {trxDetail.receipt.snCode && (
                      <div className="flex justify-between">
                        <span className="text-slate-500">SN / Token</span>
                        <span className="font-mono font-bold text-emerald-700">{trxDetail.receipt.snCode}</span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span className="text-slate-500">Waktu Bayar</span>
                      <span>{new Date(trxDetail.receipt.paidAt).toLocaleString('id-ID')}</span>
                    </div>
                  </div>

                  <div className="text-left space-y-1 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Nominal</span>
                      <span>Rp {trxDetail.receipt.amount.toLocaleString('id-ID')}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Admin Fee</span>
                      <span>Rp {trxDetail.receipt.feeAmount.toLocaleString('id-ID')}</span>
                    </div>
                    <div className="flex justify-between font-bold text-slate-900 text-sm pt-2 border-t border-slate-200">
                      <span>Total Pembayaran</span>
                      <span className="text-blue-600">Rp {trxDetail.receipt.totalAmount.toLocaleString('id-ID')}</span>
                    </div>
                  </div>

                  <div className="pt-2">
                    <span className="inline-block px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                      LUNAS / {trxDetail.receipt.statusLabel}
                    </span>
                  </div>

                  <div className="text-[11px] text-slate-400 pt-2">
                    Simpan struk ini sebagai bukti pembayaran yang sah.
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* REFUND MODAL */}
      {refundModalOpen && trxDetail && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">Proses Refund Transaksi</h3>
              <button onClick={() => setRefundModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                ✕
              </button>
            </div>

            <p className="text-xs text-slate-500">
              Transaksi: <span className="font-mono font-bold">{trxDetail.transaction.transactionId}</span>
              <br />
              Total Pokok: Rp {trxDetail.transaction.amount.toLocaleString('id-ID')} (Sudah di-refund: Rp{' '}
              {(trxDetail.transaction.refundedAmount || 0).toLocaleString('id-ID')})
            </p>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-700 font-bold mb-1">Nominal Refund (IDR)</label>
                <input
                  type="number"
                  value={refundAmount}
                  onChange={(e) => setRefundAmount(Number(e.target.value))}
                  max={trxDetail.transaction.amount - (trxDetail.transaction.refundedAmount || 0)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm font-bold"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">Alasan Pengembalian</label>
                <input
                  type="text"
                  value={refundReason}
                  onChange={(e) => setRefundReason(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
                />
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setRefundModalOpen(false)}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleRefundSubmit}
                disabled={actionLoading}
                className="flex-1 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold"
              >
                {actionLoading ? 'Memproses...' : 'Konfirmasi Refund'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* NEW TRANSACTION SIMULATOR MODAL */}
      {newTrxModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateTransaction}
            className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">Inisiasi Transaksi Baru (Simulator)</h3>
              <button type="button" onClick={() => setNewTrxModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-700 font-bold mb-1">Jenis Layanan</label>
                <select
                  value={newTrxForm.serviceType}
                  onChange={(e) => {
                    const srv = e.target.value as ServiceType;
                    setNewTrxForm({
                      ...newTrxForm,
                      serviceType: srv,
                      productCode: srv === ServiceType.PLN ? 'PLN50' : srv === ServiceType.DATA ? 'DATA10GB' : 'TSEL50',
                      productName: `${srv} 50.000`,
                    });
                  }}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm font-medium"
                >
                  <option value={ServiceType.PULSA}>Pulsa Reguler</option>
                  <option value={ServiceType.DATA}>Paket Data Internet</option>
                  <option value={ServiceType.PLN}>Token Listrik PLN</option>
                  <option value={ServiceType.PDAM}>PDAM Tagihan Air</option>
                  <option value={ServiceType.BPJS}>BPJS Kesehatan</option>
                  <option value={ServiceType.EWALLET}>E-Wallet Topup (Dana/GoPay)</option>
                  <option value={ServiceType.TRAIN}>KAI Tiket Kereta</option>
                  <option value={ServiceType.PAYMENT}>Payment Gateway Charge</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">Nominal (IDR)</label>
                <input
                  type="number"
                  value={newTrxForm.amount}
                  onChange={(e) => setNewTrxForm({ ...newTrxForm, amount: Number(e.target.value) })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm font-bold"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">Nomor / Akun Tujuan</label>
                <input
                  type="text"
                  value={newTrxForm.customerPhone}
                  onChange={(e) => setNewTrxForm({ ...newTrxForm, customerPhone: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">Provider Upstream</label>
                <select
                  value={newTrxForm.providerId}
                  onChange={(e) => setNewTrxForm({ ...newTrxForm, providerId: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm font-medium"
                >
                  <option value="IAK">IAK (PPOB H2H)</option>
                  <option value="TRIPAY">Tripay Payment Gateway</option>
                  <option value="KAI_TRAVEL">KAI Official Ticketing</option>
                </select>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="autoProcess"
                  checked={newTrxForm.autoProcess}
                  onChange={(e) => setNewTrxForm({ ...newTrxForm, autoProcess: e.target.checked })}
                  className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <label htmlFor="autoProcess" className="text-slate-700 font-medium cursor-pointer">
                  Langsung eksekusi ke Provider (Auto-Process)
                </label>
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setNewTrxModalOpen(false)}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={actionLoading}
                className="flex-1 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold"
              >
                {actionLoading ? 'Memproses...' : 'Eksekusi Transaksi'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
