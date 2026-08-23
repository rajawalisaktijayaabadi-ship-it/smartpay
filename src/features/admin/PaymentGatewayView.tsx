import React, { useState, useEffect } from 'react';
import {
  PaymentIntent,
  PaymentRefund,
  PaymentProvider,
  PaymentWebhookEvent,
  PaymentReconciliation,
  ReconciliationBatch,
  PaymentGatewayMetrics,
  PaymentIntentStatus,
  PaymentMethodCategory,
  ProviderHealthStatus,
  ReconciliationMatchStatus,
} from '../../types/payment-gateway';
import { PaymentGatewayApiService } from '../../services/payment-gateway-api.service';
import { PaymentTestSuiteReport } from '../../services/payment-gateway/payment-gateway-test-suite.service';
import { emitToast } from '../../hooks/use-toast';
import { formatRupiah } from '../../utils/formatting/currency';
import {
  CreditCard,
  QrCode,
  Building2,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Clock,
  RotateCcw,
  ShieldCheck,
  Zap,
  Activity,
  Play,
  FileCheck2,
  Search,
  Copy,
  ExternalLink,
  Info,
  Layers,
  ArrowUpRight,
  TrendingUp,
  AlertTriangle,
  Server,
  Terminal,
} from 'lucide-react';

export function PaymentGatewayView() {
  const [activeTab, setActiveTab] = useState<
    'intents' | 'simulator' | 'refunds' | 'providers' | 'webhooks' | 'reconciliation' | 'test-suite'
  >('intents');

  // Core Data States
  const [metrics, setMetrics] = useState<PaymentGatewayMetrics | null>(null);
  const [intents, setIntents] = useState<PaymentIntent[]>([]);
  const [refunds, setRefunds] = useState<PaymentRefund[]>([]);
  const [providers, setProviders] = useState<PaymentProvider[]>([]);
  const [webhookLogs, setWebhookLogs] = useState<PaymentWebhookEvent[]>([]);
  const [reconciliationBatches, setReconciliationBatches] = useState<ReconciliationBatch[]>([]);
  const [reconciliationRecords, setReconciliationRecords] = useState<PaymentReconciliation[]>([]);
  const [testReport, setTestReport] = useState<PaymentTestSuiteReport | null>(null);

  const [isLoading, setIsLoading] = useState(false);
  const [isRunningTests, setIsRunningTests] = useState(false);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [methodFilter, setMethodFilter] = useState<string>('ALL');
  const [providerFilter, setProviderFilter] = useState<string>('ALL');

  // Selected Detail Modal
  const [selectedIntentDetail, setSelectedIntentDetail] = useState<any | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

  // Refund Modal
  const [refundModalIntent, setRefundModalIntent] = useState<PaymentIntent | null>(null);
  const [refundAmount, setRefundAmount] = useState<number>(0);
  const [refundReason, setRefundReason] = useState<string>('');
  const [isProcessingRefund, setIsProcessingRefund] = useState(false);

  // Simulator Form State
  const [simUserId, setSimUserId] = useState('usr_cust_01');
  const [simAmount, setSimAmount] = useState<number>(150000);
  const [simMethod, setSimMethod] = useState<PaymentMethodCategory>(PaymentMethodCategory.QRIS);
  const [simProviderId, setSimProviderId] = useState<string>('AUTO');
  const [simCustomerName, setSimCustomerName] = useState('Budi Santoso');
  const [simDescription, setSimDescription] = useState('Pembayaran Tagihan Listrik PLN 150.000');
  const [simIdempotencyKey, setSimIdempotencyKey] = useState<string>('');
  const [simulatedResult, setSimulatedResult] = useState<any | null>(null);
  const [isSimulating, setIsSimulating] = useState(false);

  // Discrepancy Modal
  const [selectedDiscrepancy, setSelectedDiscrepancy] = useState<PaymentReconciliation | null>(null);
  const [resolveAction, setResolveAction] = useState<'ACCEPT_PROVIDER' | 'ADJUST_INTERNAL' | 'WRITE_OFF'>('ACCEPT_PROVIDER');
  const [resolveNote, setResolveNote] = useState('');

  // Webhook Simulator Modal
  const [isWebhookModalOpen, setIsWebhookModalOpen] = useState(false);
  const [webhookProvider, setWebhookProvider] = useState('PRV-TRIPAY');
  const [webhookIntentId, setWebhookIntentId] = useState('');
  const [webhookStatus, setWebhookStatus] = useState('PAID');

  useEffect(() => {
    loadAllData();
  }, []);

  async function loadAllData() {
    setIsLoading(true);
    try {
      const [mRes, iRes, rRes, pRes, wRes, bRes, recRes] = await Promise.all([
        PaymentGatewayApiService.getMetrics(),
        PaymentGatewayApiService.getIntents({ limit: 50 }),
        PaymentGatewayApiService.getRefunds(),
        PaymentGatewayApiService.getProviders(),
        PaymentGatewayApiService.getWebhookLogs(),
        PaymentGatewayApiService.getReconciliationBatches(),
        PaymentGatewayApiService.getReconciliationRecords(),
      ]);
      setMetrics(mRes);
      setIntents(iRes.data);
      setRefunds(rRes.data);
      setProviders(pRes);
      setWebhookLogs(wRes.data);
      setReconciliationBatches(bRes.data);
      setReconciliationRecords(recRes.data);
    } catch (err: any) {
      emitToast({
        title: 'Gagal Memuat Data Payment Gateway',
        description: err.message,
        type: 'error',
      });
    } finally {
      setIsLoading(false);
    }
  }

  async function handleViewDetail(intentId: string) {
    try {
      const details = await PaymentGatewayApiService.getIntentDetails(intentId);
      setSelectedIntentDetail(details);
      setIsDetailModalOpen(true);
    } catch (err: any) {
      emitToast({ title: 'Gagal Membuka Detail', description: err.message, type: 'error' });
    }
  }

  async function handleConfirmPayment(intentId: string) {
    try {
      await PaymentGatewayApiService.confirmPayment(intentId);
      emitToast({
        title: 'Pembayaran Berhasil Dikonfirmasi',
        description: `Intent ${intentId} telah diselesaikan dan dibukukan ke Ledger.`,
        type: 'success',
      });
      loadAllData();
      if (isDetailModalOpen) {
        handleViewDetail(intentId);
      }
    } catch (err: any) {
      emitToast({ title: 'Gagal Konfirmasi', description: err.message, type: 'error' });
    }
  }

  async function handleCancelIntent(intentId: string) {
    try {
      await PaymentGatewayApiService.cancelIntent(intentId, 'Dibatalkan oleh operator');
      emitToast({
        title: 'Payment Intent Dibatalkan',
        description: `Status intent ${intentId} telah diubah menjadi CANCELLED.`,
        type: 'info',
      });
      loadAllData();
      if (isDetailModalOpen) {
        handleViewDetail(intentId);
      }
    } catch (err: any) {
      emitToast({ title: 'Gagal Membatalkan', description: err.message, type: 'error' });
    }
  }

  async function handleRefreshPayment(intentId: string) {
    try {
      await PaymentGatewayApiService.refreshPayment(intentId);
      emitToast({
        title: 'Sinkronisasi Status Berhasil',
        description: `Status intent ${intentId} telah disinkronkan dengan provider upstream.`,
        type: 'success',
      });
      loadAllData();
      if (isDetailModalOpen) {
        handleViewDetail(intentId);
      }
    } catch (err: any) {
      emitToast({ title: 'Gagal Refresh', description: err.message, type: 'error' });
    }
  }

  async function handleSweepExpired() {
    try {
      const res = await PaymentGatewayApiService.sweepExpired();
      emitToast({
        title: 'Pembersihan Expired Selesai',
        description: `${res.expiredCount} intent kedaluwarsa telah diperbarui.`,
        type: 'info',
      });
      loadAllData();
    } catch (err: any) {
      emitToast({ title: 'Gagal Sweep', description: err.message, type: 'error' });
    }
  }

  async function handleCreateSimulatedIntent() {
    setIsSimulating(true);
    try {
      const res = await PaymentGatewayApiService.createIntent(
        {
          userId: simUserId,
          amount: Number(simAmount),
          paymentMethod: simMethod,
          providerId: simProviderId === 'AUTO' ? undefined : simProviderId,
          customerName: simCustomerName,
          description: simDescription,
        },
        simIdempotencyKey || undefined
      );

      setSimulatedResult(res);
      emitToast({
        title: 'Payment Intent Berhasil Dibuat',
        description: `Instruksi pembayaran ${res.intent.intentId} telah aktif.`,
        type: 'success',
      });
      loadAllData();
    } catch (err: any) {
      emitToast({
        title: 'Gagal Membuat Intent',
        description: err.message,
        type: 'error',
      });
    } finally {
      setIsSimulating(false);
    }
  }

  async function handleSubmitRefund() {
    if (!refundModalIntent) return;
    setIsProcessingRefund(true);
    try {
      await PaymentGatewayApiService.processRefund({
        intentId: refundModalIntent.intentId,
        amount: Number(refundAmount),
        reason: refundReason || 'Pengembalian dana diproses admin',
      });

      emitToast({
        title: 'Refund Berhasil Diproses',
        description: `Pengembalian dana sebesar ${formatRupiah(refundAmount)} sukses dibukukan ke Ledger.`,
        type: 'success',
      });
      setRefundModalIntent(null);
      loadAllData();
    } catch (err: any) {
      emitToast({
        title: 'Refund Gagal',
        description: err.message,
        type: 'error',
      });
    } finally {
      setIsProcessingRefund(false);
    }
  }

  async function handleSimulateWebhook() {
    try {
      const payload: Record<string, unknown> = {
        intent_id: webhookIntentId,
        status: webhookStatus,
        event_id: `evt_sim_${Date.now()}`,
        amount: 150000,
      };

      await PaymentGatewayApiService.simulateInboundWebhook(webhookProvider, payload, 'valid_sig_mock');
      emitToast({
        title: 'Simulasi Webhook Terkirim',
        description: `Event webhook untuk intent ${webhookIntentId} berhasil diproses.`,
        type: 'success',
      });
      setIsWebhookModalOpen(false);
      loadAllData();
    } catch (err: any) {
      emitToast({
        title: 'Gagal Mengirim Webhook',
        description: err.message,
        type: 'error',
      });
    }
  }

  async function handleRunTestSuite() {
    setIsRunningTests(true);
    setActiveTab('test-suite');
    try {
      const res = await PaymentGatewayApiService.runTestSuite();
      setTestReport(res);
      emitToast({
        title: 'Test Suite Selesai',
        description: `${res.passedScenarios}/${res.totalScenarios} skenario pengujian passed (${res.durationMs}ms)`,
        type: res.failedScenarios === 0 ? 'success' : 'warning',
      });
    } catch (err: any) {
      emitToast({
        title: 'Test Suite Error',
        description: err.message,
        type: 'error',
      });
    } finally {
      setIsRunningTests(false);
    }
  }

  async function handleResolveDiscrepancy() {
    if (!selectedDiscrepancy) return;
    try {
      await PaymentGatewayApiService.resolveDiscrepancy({
        reconciliationId: selectedDiscrepancy.reconciliationId,
        resolvedBy: 'ADMIN_SUPERVISOR',
        resolutionNote: resolveNote || 'Manual audit discrepancy resolved',
        actionTaken: resolveAction,
      });

      emitToast({
        title: 'Diskrepansi Rekonsiliasi Diselesaikan',
        description: `Status rekonsiliasi ${selectedDiscrepancy.reconciliationId} ditandai terselesaikan.`,
        type: 'success',
      });
      setSelectedDiscrepancy(null);
      loadAllData();
    } catch (err: any) {
      emitToast({ title: 'Gagal Resolusi', description: err.message, type: 'error' });
    }
  }

  const filteredIntents = intents.filter((i) => {
    if (statusFilter !== 'ALL' && i.status !== statusFilter) return false;
    if (methodFilter !== 'ALL' && i.selectedPaymentMethod !== methodFilter) return false;
    if (providerFilter !== 'ALL' && i.selectedProviderId !== providerFilter) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return (
        i.intentId.toLowerCase().includes(q) ||
        i.orderId.toLowerCase().includes(q) ||
        (i.customerName && i.customerName.toLowerCase().includes(q)) ||
        (i.description && i.description.toLowerCase().includes(q))
      );
    }
    return true;
  });

  return (
    <div className="space-y-6 pb-16">
      {/* Header & Controls */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
              Payment Gateway & Multi-Provider Hub
            </h1>
            <span className="px-2.5 py-0.5 text-xs font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 rounded-full border border-emerald-200 dark:border-emerald-800">
              Multi-Provider FSM Active
            </span>
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Orkestrasi QRIS dinamis, Virtual Account, Provider failover routing, webhook replay deduplication, & rekonsiliasi.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={handleSweepExpired}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 rounded-xl transition"
            title="Periksa dan tandai intent yang telah lewat masa berlaku"
          >
            <Clock className="w-3.5 h-3.5 text-slate-500" />
            Sweep Expired
          </button>

          <button
            onClick={() => setIsWebhookModalOpen(true)}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 rounded-xl border border-indigo-200 dark:border-indigo-800 transition"
          >
            <Zap className="w-3.5 h-3.5 text-indigo-600" />
            Simulasi Webhook
          </button>

          <button
            onClick={handleRunTestSuite}
            disabled={isRunningTests}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-sm transition disabled:opacity-50"
          >
            <Play className={`w-3.5 h-3.5 ${isRunningTests ? 'animate-spin' : ''}`} />
            {isRunningTests ? 'Menjalankan Test (18)...' : 'Run 18-Scenario Tests'}
          </button>

          <button
            onClick={loadAllData}
            disabled={isLoading}
            className="p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition"
            title="Muat ulang data"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Metrics Banner */}
      {metrics && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <span className="text-xs font-medium text-slate-500">Total Volume</span>
            <div className="text-lg font-bold text-slate-900 dark:text-white mt-1">
              {formatRupiah(metrics.totalVolume)}
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">{metrics.totalIntents} Total Intents</div>
          </div>

          <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <span className="text-xs font-medium text-emerald-600">Succeeded Volume</span>
            <div className="text-lg font-bold text-emerald-600 dark:text-emerald-400 mt-1">
              {formatRupiah(metrics.succeededVolume)}
            </div>
            <div className="text-[11px] text-emerald-600/80 mt-0.5">{metrics.succeededCount} Berhasil</div>
          </div>

          <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <span className="text-xs font-medium text-blue-600">Success Rate</span>
            <div className="text-lg font-bold text-blue-600 dark:text-blue-400 mt-1">
              {metrics.successRate.toFixed(1)}%
            </div>
            <div className="text-[11px] text-blue-500 mt-0.5">Tingkat Keberhasilan</div>
          </div>

          <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <span className="text-xs font-medium text-amber-600">Pending & Processing</span>
            <div className="text-lg font-bold text-amber-600 dark:text-amber-400 mt-1">
              {metrics.requiresPaymentCount + metrics.processingCount}
            </div>
            <div className="text-[11px] text-amber-500 mt-0.5">Menunggu Bayar</div>
          </div>

          <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <span className="text-xs font-medium text-rose-600">Total Refunded</span>
            <div className="text-lg font-bold text-rose-600 dark:text-rose-400 mt-1">
              {formatRupiah(metrics.refundedVolume)}
            </div>
            <div className="text-[11px] text-rose-500 mt-0.5">{metrics.refundedCount + metrics.partiallyRefundedCount} Refunds</div>
          </div>

          <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <span className="text-xs font-medium text-slate-500">Provider Health</span>
            <div className="text-lg font-bold text-slate-900 dark:text-white mt-1">
              {providers.filter((p) => p.healthStatus === ProviderHealthStatus.HEALTHY).length}/{providers.length}
            </div>
            <div className="text-[11px] text-emerald-600 mt-0.5">All Gateways Online</div>
          </div>
        </div>
      )}

      {/* Tabs Navigation */}
      <div className="border-b border-slate-200 dark:border-slate-800">
        <nav className="flex space-x-6 overflow-x-auto" aria-label="Tabs">
          {[
            { id: 'intents', label: 'Payment Intents', icon: CreditCard, count: intents.length },
            { id: 'simulator', label: 'Checkout Simulator', icon: QrCode },
            { id: 'refunds', label: 'Refunds Management', icon: RotateCcw, count: refunds.length },
            { id: 'providers', label: 'Providers & Routing', icon: Server, count: providers.length },
            { id: 'webhooks', label: 'Webhook Logs', icon: Terminal, count: webhookLogs.length },
            { id: 'reconciliation', label: 'Rekonsiliasi & Settlement', icon: FileCheck2, count: reconciliationRecords.length },
            { id: 'test-suite', label: 'Automated Test Suite', icon: ShieldCheck, badge: '18 Tests' },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`py-3.5 px-1 border-b-2 font-medium text-sm flex items-center gap-2 whitespace-nowrap transition-colors ${
                  isActive
                    ? 'border-indigo-600 text-indigo-600 dark:border-indigo-400 dark:text-indigo-400'
                    : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
                {tab.count !== undefined && (
                  <span className="px-2 py-0.5 text-xs rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                    {tab.count}
                  </span>
                )}
                {tab.badge && (
                  <span className="px-2 py-0.5 text-xs rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 font-semibold">
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* TAB 1: PAYMENT INTENTS TABLE */}
      {activeTab === 'intents' && (
        <div className="space-y-4">
          {/* Filters Bar */}
          <div className="flex flex-col sm:flex-row gap-3 bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Cari intent ID, customer, order ID..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-200"
              >
                <option value="ALL">Semua Status</option>
                <option value={PaymentIntentStatus.REQUIRES_PAYMENT}>Requires Payment</option>
                <option value={PaymentIntentStatus.PROCESSING}>Processing</option>
                <option value={PaymentIntentStatus.SUCCEEDED}>Succeeded</option>
                <option value={PaymentIntentStatus.PARTIALLY_REFUNDED}>Partially Refunded</option>
                <option value={PaymentIntentStatus.REFUNDED}>Refunded</option>
                <option value={PaymentIntentStatus.EXPIRED}>Expired</option>
                <option value={PaymentIntentStatus.CANCELLED}>Cancelled</option>
                <option value={PaymentIntentStatus.FAILED}>Failed</option>
              </select>

              <select
                value={methodFilter}
                onChange={(e) => setMethodFilter(e.target.value)}
                className="px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-200"
              >
                <option value="ALL">Semua Metode</option>
                <option value={PaymentMethodCategory.QRIS}>QRIS</option>
                <option value={PaymentMethodCategory.VIRTUAL_ACCOUNT}>Virtual Account</option>
                <option value={PaymentMethodCategory.EWALLET}>E-Wallet</option>
                <option value={PaymentMethodCategory.CARD}>Kartu Kredit/Debit</option>
                <option value={PaymentMethodCategory.RETAIL}>Gerai Retail</option>
              </select>

              <select
                value={providerFilter}
                onChange={(e) => setProviderFilter(e.target.value)}
                className="px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-200"
              >
                <option value="ALL">Semua Provider</option>
                <option value="PRV-TRIPAY">TriPay</option>
                <option value="PRV-MIDTRANS">Midtrans</option>
                <option value="PRV-XENDIT">Xendit</option>
              </select>
            </div>
          </div>

          {/* Table */}
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 font-semibold border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="px-4 py-3">Intent ID</th>
                    <th className="px-4 py-3">Customer & Order</th>
                    <th className="px-4 py-3">Metode & Provider</th>
                    <th className="px-4 py-3">Nominal</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Masa Berlaku</th>
                    <th className="px-4 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {filteredIntents.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="text-center py-12 text-slate-400">
                        Tidak ada transaksi Payment Intent yang cocok dengan kriteria filter.
                      </td>
                    </tr>
                  ) : (
                    filteredIntents.map((intent) => {
                      const isPending =
                        intent.status === PaymentIntentStatus.REQUIRES_PAYMENT ||
                        intent.status === PaymentIntentStatus.REQUIRES_ACTION ||
                        intent.status === PaymentIntentStatus.PROCESSING;
                      const isSucceeded = intent.status === PaymentIntentStatus.SUCCEEDED;

                      return (
                        <tr key={intent.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition">
                          <td className="px-4 py-3.5 font-mono text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                            {intent.intentId}
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="font-medium text-slate-900 dark:text-white">
                              {intent.customerName || 'Customer SmartPay'}
                            </div>
                            <div className="text-xs text-slate-400">{intent.orderId}</div>
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-200">
                              {intent.selectedPaymentMethod === PaymentMethodCategory.QRIS && <QrCode className="w-3.5 h-3.5 text-rose-500" />}
                              {intent.selectedPaymentMethod === PaymentMethodCategory.VIRTUAL_ACCOUNT && <Building2 className="w-3.5 h-3.5 text-blue-500" />}
                              {intent.selectedPaymentMethod}
                            </div>
                            <div className="text-xs text-slate-400">{intent.selectedProviderId || 'TRIPAY'}</div>
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="font-semibold text-slate-900 dark:text-white">
                              {formatRupiah(intent.amount)}
                            </div>
                            {intent.refundedAmount && intent.refundedAmount > 0 ? (
                              <div className="text-xs text-rose-500">Refunded: {formatRupiah(intent.refundedAmount)}</div>
                            ) : null}
                          </td>
                          <td className="px-4 py-3.5">
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-full ${
                                intent.status === PaymentIntentStatus.SUCCEEDED
                                  ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                                  : intent.status === PaymentIntentStatus.REQUIRES_PAYMENT ||
                                    intent.status === PaymentIntentStatus.PROCESSING
                                  ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                                  : intent.status === PaymentIntentStatus.PARTIALLY_REFUNDED ||
                                    intent.status === PaymentIntentStatus.REFUNDED
                                  ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                                  : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                              }`}
                            >
                              {intent.status === PaymentIntentStatus.SUCCEEDED && <CheckCircle2 className="w-3 h-3" />}
                              {intent.status === PaymentIntentStatus.REQUIRES_PAYMENT && <Clock className="w-3 h-3" />}
                              {intent.status}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 text-xs text-slate-500">
                            {new Date(intent.expiresAt).toLocaleTimeString('id-ID', {
                              hour: '2-digit',
                              minute: '2-digit',
                              day: 'numeric',
                              month: 'short',
                            })}
                          </td>
                          <td className="px-4 py-3.5 text-right space-x-1.5">
                            <button
                              onClick={() => handleViewDetail(intent.intentId)}
                              className="px-2.5 py-1 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 rounded-md transition"
                            >
                              Detail
                            </button>

                            {isPending && (
                              <button
                                onClick={() => handleConfirmPayment(intent.intentId)}
                                className="px-2.5 py-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 rounded-md transition"
                                title="Simulasikan pembayaran nasabah berhasil"
                              >
                                Bayar
                              </button>
                            )}

                            {isSucceeded && (
                              <button
                                onClick={() => {
                                  setRefundModalIntent(intent);
                                  setRefundAmount(intent.amount - (intent.refundedAmount || 0));
                                }}
                                className="px-2.5 py-1 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/60 rounded-md transition"
                              >
                                Refund
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: CHECKOUT SIMULATOR */}
      {activeTab === 'simulator' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Simulator Form */}
          <div className="lg:col-span-5 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Buat Payment Intent Baru</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Simulasikan checkout pelanggan dengan auto-routing gateway dan idempotency key.
              </p>
            </div>

            <div className="space-y-3 text-sm">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Nominal Pembayaran (IDR)
                </label>
                <input
                  type="number"
                  value={simAmount}
                  onChange={(e) => setSimAmount(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Metode Pembayaran
                </label>
                <select
                  value={simMethod}
                  onChange={(e) => setSimMethod(e.target.value as any)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-200"
                >
                  <option value={PaymentMethodCategory.QRIS}>QRIS Dinamis (Semua Bank & E-Wallet)</option>
                  <option value={PaymentMethodCategory.VIRTUAL_ACCOUNT}>Virtual Account (BCA/BRI/BNI/Mandiri)</option>
                  <option value={PaymentMethodCategory.CARD}>Kartu Kredit / Debit (3D Secure)</option>
                  <option value={PaymentMethodCategory.RETAIL}>Gerai Retail (Indomaret / Alfamart)</option>
                  <option value={PaymentMethodCategory.EWALLET}>E-Wallet Langsung</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Pilihan Provider Gateway
                </label>
                <select
                  value={simProviderId}
                  onChange={(e) => setSimProviderId(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-200"
                >
                  <option value="AUTO">Otomatis (Smart Routing Prioritas & Latensi)</option>
                  <option value="PRV-TRIPAY">TriPay Indonesia</option>
                  <option value="PRV-MIDTRANS">Midtrans Gateway</option>
                  <option value="PRV-XENDIT">Xendit Gateway</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Nama Pelanggan
                </label>
                <input
                  type="text"
                  value={simCustomerName}
                  onChange={(e) => setSimCustomerName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Deskripsi / Keterangan Tagihan
                </label>
                <input
                  type="text"
                  value={simDescription}
                  onChange={(e) => setSimDescription(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Idempotency Key (Opsional)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Contoh: idem-req-99120"
                    value={simIdempotencyKey}
                    onChange={(e) => setSimIdempotencyKey(e.target.value)}
                    className="flex-1 px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => setSimIdempotencyKey(`idem-${Date.now()}`)}
                    className="px-2.5 py-1.5 text-xs bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 rounded-lg transition"
                  >
                    Gen
                  </button>
                </div>
              </div>
            </div>

            <button
              onClick={handleCreateSimulatedIntent}
              disabled={isSimulating || simAmount <= 0}
              className="w-full py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl transition shadow-sm disabled:opacity-50 flex items-center justify-center gap-2"
            >
              <Zap className={`w-4 h-4 ${isSimulating ? 'animate-spin' : ''}`} />
              {isSimulating ? 'Membuat Intent & Instruksi...' : 'Buat Payment Intent Sekarang'}
            </button>
          </div>

          {/* Generated Result & Instruction Preview */}
          <div className="lg:col-span-7 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
            {simulatedResult ? (
              <div className="space-y-6">
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
                  <div>
                    <span className="text-xs font-semibold text-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-0.5 rounded-full border border-emerald-200">
                      Payment Intent Aktif
                    </span>
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white mt-1">
                      {simulatedResult.intent.intentId}
                    </h3>
                  </div>
                  <div className="text-right">
                    <span className="text-xs text-slate-400">Total Tagihan</span>
                    <div className="text-xl font-black text-indigo-600 dark:text-indigo-400">
                      {formatRupiah(simulatedResult.intent.amount)}
                    </div>
                  </div>
                </div>

                {/* Method Specific Display */}
                {simulatedResult.intent.selectedPaymentMethod === PaymentMethodCategory.QRIS && (
                  <div className="flex flex-col items-center justify-center p-6 bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-slate-200 dark:border-slate-800 text-center space-y-3">
                    <div className="p-3 bg-white rounded-xl shadow-sm border border-slate-200">
                      <img
                        src={
                          simulatedResult.instruction.qrImage ||
                          `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(
                            simulatedResult.instruction.qrString || 'SMARTPAY_QRIS'
                          )}`
                        }
                        alt="QRIS Code"
                        className="w-48 h-48 rounded-lg"
                      />
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                        Pindai QRIS Menggunakan Aplikasi Perbankan / E-Wallet
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        BCA Mobile, Livin, BRImo, GoPay, OVO, DANA, ShopeePay
                      </div>
                    </div>
                  </div>
                )}

                {simulatedResult.intent.selectedPaymentMethod === PaymentMethodCategory.VIRTUAL_ACCOUNT && (
                  <div className="p-5 bg-blue-50 dark:bg-blue-950/30 rounded-2xl border border-blue-200 dark:border-blue-800 space-y-3">
                    <div className="text-xs font-semibold text-blue-700 dark:text-blue-300">
                      Nomor Virtual Account ({simulatedResult.instruction.bankName || 'BCA'})
                    </div>
                    <div className="flex items-center justify-between bg-white dark:bg-slate-900 p-3 rounded-xl border border-blue-200 dark:border-blue-900">
                      <span className="font-mono text-lg font-bold text-slate-900 dark:text-white">
                        {simulatedResult.instruction.virtualAccountNumber || '880011223344'}
                      </span>
                      <button
                        onClick={() => {
                          navigator.clipboard.writeText(simulatedResult.instruction.virtualAccountNumber || '');
                          emitToast({ type: 'info', title: 'Tersalin', description: 'Nomor VA berhasil disalin ke clipboard.' });
                        }}
                        className="p-1.5 text-slate-500 hover:text-slate-800 dark:hover:text-white"
                      >
                        <Copy className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="text-xs text-blue-600 dark:text-blue-400">
                      Nama Akun: {simulatedResult.instruction.accountName || 'SMARTPAY'}
                    </div>
                  </div>
                )}

                {/* Steps */}
                {simulatedResult.instruction.steps && (
                  <div className="space-y-2">
                    <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Petunjuk Pembayaran:
                    </span>
                    <ol className="text-xs text-slate-600 dark:text-slate-400 list-decimal list-inside space-y-1">
                      {simulatedResult.instruction.steps.map((step: string, idx: number) => (
                        <li key={idx}>{step}</li>
                      ))}
                    </ol>
                  </div>
                )}

                <div className="flex gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                  <button
                    onClick={() => handleConfirmPayment(simulatedResult.intent.intentId)}
                    className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs rounded-xl shadow-sm transition"
                  >
                    Simulasikan Pelanggan Selesai Bayar
                  </button>
                  <button
                    onClick={() => handleCancelIntent(simulatedResult.intent.intentId)}
                    className="px-4 py-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 font-medium text-xs rounded-xl transition"
                  >
                    Batalkan Tagihan
                  </button>
                </div>
              </div>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center p-12 text-slate-400">
                <QrCode className="w-16 h-16 text-slate-300 dark:text-slate-700 mb-3 stroke-[1.5]" />
                <h3 className="font-semibold text-slate-700 dark:text-slate-200">Belum Ada Intent yang Dibuat</h3>
                <p className="text-xs max-w-sm mt-1">
                  Isi formulir di sebelah kiri untuk membuat dynamic QRIS atau nomor Virtual Account secara instan.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: REFUNDS MANAGEMENT */}
      {activeTab === 'refunds' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 font-semibold border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="px-4 py-3">Refund ID</th>
                    <th className="px-4 py-3">Payment Intent ID</th>
                    <th className="px-4 py-3">Nominal Refund</th>
                    <th className="px-4 py-3">Alasan</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Diproses Oleh</th>
                    <th className="px-4 py-3">Waktu Selesai</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {refunds.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="text-center py-12 text-slate-400">
                        Belum ada riwayat transaksi refund.
                      </td>
                    </tr>
                  ) : (
                    refunds.map((ref) => (
                      <tr key={ref.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="px-4 py-3.5 font-mono text-xs font-semibold text-rose-600 dark:text-rose-400">
                          {ref.refundId}
                        </td>
                        <td className="px-4 py-3.5 font-mono text-xs text-slate-700 dark:text-slate-300">
                          {ref.paymentIntentId}
                        </td>
                        <td className="px-4 py-3.5 font-semibold text-slate-900 dark:text-white">
                          {formatRupiah(ref.amount)}
                        </td>
                        <td className="px-4 py-3.5 text-slate-600 dark:text-slate-300 text-xs">
                          {ref.reason}
                        </td>
                        <td className="px-4 py-3.5">
                          <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                            {ref.status}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-xs text-slate-500">{ref.requestedBy}</td>
                        <td className="px-4 py-3.5 text-xs text-slate-400">
                          {new Date(ref.completedAt || ref.createdAt).toLocaleString('id-ID')}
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

      {/* TAB 4: PROVIDERS & ROUTING */}
      {activeTab === 'providers' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {providers.map((p) => (
            <div
              key={p.id}
              className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4"
            >
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-base">{p.name}</h3>
                  <div className="text-xs text-slate-400 font-mono mt-0.5">{p.providerId}</div>
                </div>
                <span
                  className={`px-2.5 py-1 text-xs font-semibold rounded-full ${
                    p.healthStatus === ProviderHealthStatus.HEALTHY
                      ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                      : 'bg-amber-50 text-amber-700'
                  }`}
                >
                  {p.healthStatus}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 py-3 border-y border-slate-100 dark:border-slate-800 text-xs">
                <div>
                  <span className="text-slate-400">Latensi Respon</span>
                  <div className="font-bold text-slate-900 dark:text-white mt-0.5">{p.latencyMs} ms</div>
                </div>
                <div>
                  <span className="text-slate-400">Success Rate</span>
                  <div className="font-bold text-emerald-600 mt-0.5">{p.successRate}%</div>
                </div>
                <div>
                  <span className="text-slate-400">Prioritas Routing</span>
                  <div className="font-bold text-indigo-600 mt-0.5">Tier {p.priority}</div>
                </div>
                <div>
                  <span className="text-slate-400">Environment</span>
                  <div className="font-semibold text-slate-600 dark:text-slate-300 mt-0.5">{p.environment}</div>
                </div>
              </div>

              <div className="space-y-2">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Metode Didukung:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {p.supportedMethods.map((m) => (
                    <span
                      key={m}
                      className="px-2 py-0.5 text-[11px] bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-md font-medium"
                    >
                      {m}
                    </span>
                  ))}
                </div>
              </div>

              <div className="text-[11px] text-slate-400 pt-2">
                Limit: Rp {p.limits.minAmount.toLocaleString('id-ID')} s/d Rp{' '}
                {p.limits.maxAmount.toLocaleString('id-ID')}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 5: WEBHOOK INSPECTOR */}
      {activeTab === 'webhooks' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 font-semibold border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="px-4 py-3">Event ID</th>
                    <th className="px-4 py-3">Provider</th>
                    <th className="px-4 py-3">Intent ID Terkait</th>
                    <th className="px-4 py-3">Tanda Tangan (Signature)</th>
                    <th className="px-4 py-3">Status Ingest</th>
                    <th className="px-4 py-3">Waktu Masuk</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {webhookLogs.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="text-center py-12 text-slate-400">
                        Belum ada riwayat webhook masuk.
                      </td>
                    </tr>
                  ) : (
                    webhookLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="px-4 py-3.5 font-mono text-xs font-semibold text-slate-800 dark:text-slate-200">
                          {log.eventId}
                        </td>
                        <td className="px-4 py-3.5 text-xs font-semibold text-indigo-600">{log.providerId}</td>
                        <td className="px-4 py-3.5 font-mono text-xs text-slate-700 dark:text-slate-300">
                          {log.paymentIntentId || '-'}
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold rounded-full ${
                              log.signatureValid
                                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                                : 'bg-rose-50 text-rose-700'
                            }`}
                          >
                            {log.signatureValid ? <CheckCircle2 className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
                            {log.signatureValid ? 'Valid Signature' : 'Invalid Signature'}
                          </span>
                        </td>
                        <td className="px-4 py-3.5">
                          <span className="px-2.5 py-0.5 text-xs font-semibold rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                            {log.processingStatus}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-xs text-slate-400">
                          {new Date(log.receivedAt).toLocaleTimeString('id-ID')}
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

      {/* TAB 6: RECONCILIATION & SETTLEMENT */}
      {activeTab === 'reconciliation' && (
        <div className="space-y-6">
          {/* Batches Header */}
          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Batch Rekonsiliasi Terakhir</h2>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-4">
              {reconciliationBatches.map((b) => (
                <div key={b.id} className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-800">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-indigo-600">{b.batchId}</span>
                    <span className="px-2 py-0.5 text-[11px] font-semibold bg-emerald-100 text-emerald-700 rounded-full">
                      {b.status}
                    </span>
                  </div>
                  <div className="mt-2 text-xs text-slate-500">Provider: {b.providerId}</div>
                  <div className="mt-1 text-sm font-semibold text-slate-800 dark:text-slate-200">
                    {b.matchedRecords}/{b.totalRecords} Matched (100%)
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Records & Discrepancies */}
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800">
              <h3 className="font-bold text-slate-900 dark:text-white text-base">Jurnal Rekonsiliasi Transaksi</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 font-semibold border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="px-4 py-3">Recon ID</th>
                    <th className="px-4 py-3">Provider Ref</th>
                    <th className="px-4 py-3">Nominal Internal</th>
                    <th className="px-4 py-3">Nominal Provider</th>
                    <th className="px-4 py-3">Status Pencocokan</th>
                    <th className="px-4 py-3">Resolusi</th>
                    <th className="px-4 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {reconciliationRecords.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="text-center py-12 text-slate-400">
                        Belum ada data rekonsiliasi.
                      </td>
                    </tr>
                  ) : (
                    reconciliationRecords.map((rec) => (
                      <tr key={rec.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="px-4 py-3.5 font-mono text-xs font-semibold text-indigo-600">
                          {rec.reconciliationId}
                        </td>
                        <td className="px-4 py-3.5 font-mono text-xs text-slate-700 dark:text-slate-300">
                          {rec.providerReference}
                        </td>
                        <td className="px-4 py-3.5 font-medium text-slate-900 dark:text-white">
                          {formatRupiah(rec.internalAmount)}
                        </td>
                        <td className="px-4 py-3.5 font-medium text-slate-900 dark:text-white">
                          {formatRupiah(rec.providerAmount)}
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`px-2.5 py-1 text-xs font-semibold rounded-full ${
                              rec.matchStatus === ReconciliationMatchStatus.MATCHED
                                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                                : 'bg-rose-50 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                            }`}
                          >
                            {rec.matchStatus}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-xs text-slate-500">
                          {rec.resolved ? (
                            <span className="text-emerald-600 font-medium">Terselesaikan</span>
                          ) : (
                            <span className="text-amber-600 font-semibold">Perlu Ditinjau</span>
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          {!rec.resolved && (
                            <button
                              onClick={() => setSelectedDiscrepancy(rec)}
                              className="px-2.5 py-1 text-xs font-semibold text-indigo-600 hover:bg-indigo-50 rounded-md"
                            >
                              Selesaikan
                            </button>
                          )}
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

      {/* TAB 7: AUTOMATED TEST SUITE (18 SCENARIOS) */}
      {activeTab === 'test-suite' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Automated Test Suite (18 Critical Scenarios)
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Pengujian ketat FSM, Idempotensi SHA-256, Replay Protection, HMAC Tamper Check, Refund Boundary & Rekonsiliasi.
              </p>
            </div>
            <button
              onClick={handleRunTestSuite}
              disabled={isRunningTests}
              className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs rounded-xl shadow-sm transition flex items-center gap-2"
            >
              <Play className={`w-4 h-4 ${isRunningTests ? 'animate-spin' : ''}`} />
              {isRunningTests ? 'Menjalankan Semua Skenario...' : 'Jalankan 18 Skenario Sekarang'}
            </button>
          </div>

          {testReport && (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-4">
                <div className="p-4 bg-emerald-50 dark:bg-emerald-950/40 rounded-xl border border-emerald-200 dark:border-emerald-900">
                  <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">Passed Scenarios</span>
                  <div className="text-2xl font-black text-emerald-700 dark:text-emerald-300 mt-1">
                    {testReport.passedScenarios} / {testReport.totalScenarios}
                  </div>
                </div>
                <div className="p-4 bg-rose-50 dark:bg-rose-950/40 rounded-xl border border-rose-200 dark:border-rose-900">
                  <span className="text-xs font-semibold text-rose-700 dark:text-rose-300">Failed Scenarios</span>
                  <div className="text-2xl font-black text-rose-700 dark:text-rose-300 mt-1">
                    {testReport.failedScenarios}
                  </div>
                </div>
                <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">Total Execution Time</span>
                  <div className="text-2xl font-black text-slate-800 dark:text-slate-100 mt-1">
                    {testReport.durationMs} ms
                  </div>
                </div>
              </div>

              {/* Individual Scenarios List */}
              <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm divide-y divide-slate-100 dark:divide-slate-800">
                {testReport.results.map((r, idx) => (
                  <div key={idx} className="p-4 flex items-start justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-slate-500">{r.id}</span>
                        <span className="font-bold text-sm text-slate-900 dark:text-white">{r.name}</span>
                        <span className="px-2 py-0.5 text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 rounded text-slate-600 dark:text-slate-300">
                          {r.category}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500">{r.description}</p>
                      {r.error && <p className="text-xs text-rose-600 font-mono mt-1">{r.error}</p>}
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="text-xs font-mono text-slate-400">{r.durationMs}ms</span>
                      <span
                        className={`inline-flex items-center gap-1 px-3 py-1 text-xs font-bold rounded-full ${
                          r.passed
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                            : 'bg-rose-50 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                        }`}
                      >
                        {r.passed ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                        {r.passed ? 'PASSED' : 'FAILED'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* MODAL: DETAIL INTENT */}
      {isDetailModalOpen && selectedIntentDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 w-full max-w-2xl rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl p-6 space-y-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
              <div>
                <span className="font-mono text-xs font-bold text-indigo-600">
                  {selectedIntentDetail.intent.intentId}
                </span>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                  Rincian Transaksi Gateway
                </h3>
              </div>
              <button
                onClick={() => setIsDetailModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-white rounded-lg"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4 text-xs">
              <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl">
                <span className="text-slate-400">Customer</span>
                <div className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">
                  {selectedIntentDetail.intent.customerName}
                </div>
              </div>
              <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl">
                <span className="text-slate-400">Total Nominal</span>
                <div className="font-bold text-indigo-600 text-sm mt-0.5">
                  {formatRupiah(selectedIntentDetail.intent.amount)}
                </div>
              </div>
              <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl">
                <span className="text-slate-400">Metode & Provider</span>
                <div className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">
                  {selectedIntentDetail.intent.selectedPaymentMethod} ({selectedIntentDetail.intent.selectedProviderId})
                </div>
              </div>
              <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl">
                <span className="text-slate-400">Status Saat Ini</span>
                <div className="font-bold text-emerald-600 mt-0.5">
                  {selectedIntentDetail.intent.status}
                </div>
              </div>
            </div>

            {/* Instruction View */}
            {selectedIntentDetail.instruction?.qrString && (
              <div className="flex flex-col items-center p-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl">
                <img
                  src={`https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(
                    selectedIntentDetail.instruction.qrString
                  )}`}
                  alt="QRIS"
                  className="w-40 h-40 rounded"
                />
                <span className="text-xs text-slate-500 mt-2">Pindai QRIS untuk Bayar</span>
              </div>
            )}

            {selectedIntentDetail.instruction?.virtualAccountNumber && (
              <div className="p-3 bg-blue-50 dark:bg-blue-950/40 rounded-xl text-center space-y-1">
                <div className="text-xs text-blue-600">Nomor Virtual Account:</div>
                <div className="font-mono text-lg font-bold text-blue-900 dark:text-blue-200">
                  {selectedIntentDetail.instruction.virtualAccountNumber}
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-4 border-t border-slate-100 dark:border-slate-800">
              <button
                onClick={() => handleRefreshPayment(selectedIntentDetail.intent.intentId)}
                className="px-3 py-2 text-xs bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 rounded-xl font-medium"
              >
                Sinkronkan Upstream
              </button>
              <button
                onClick={() => setIsDetailModalOpen(false)}
                className="px-4 py-2 text-xs bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: PROSES REFUND */}
      {refundModalIntent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl p-6 space-y-4">
            <h3 className="font-bold text-slate-900 dark:text-white text-base">Proses Refund Transaksi</h3>
            <p className="text-xs text-slate-500">
              Intent ID: <span className="font-mono font-bold text-indigo-600">{refundModalIntent.intentId}</span>
            </p>

            <div className="space-y-3 text-sm">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Nominal Refund (Maks: {formatRupiah(refundModalIntent.amount - (refundModalIntent.refundedAmount || 0))})
                </label>
                <input
                  type="number"
                  value={refundAmount}
                  max={refundModalIntent.amount - (refundModalIntent.refundedAmount || 0)}
                  onChange={(e) => setRefundAmount(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Alasan Pengembalian Dana
                </label>
                <textarea
                  value={refundReason}
                  onChange={(e) => setRefundReason(e.target.value)}
                  rows={3}
                  placeholder="Misal: Pembatalan pesanan tiket / produk tidak tersedia"
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3">
              <button
                onClick={() => setRefundModalIntent(null)}
                className="px-3 py-2 text-xs bg-slate-100 dark:bg-slate-800 rounded-xl"
              >
                Batal
              </button>
              <button
                onClick={handleSubmitRefund}
                disabled={isProcessingRefund || refundAmount <= 0}
                className="px-4 py-2 text-xs bg-rose-600 hover:bg-rose-700 text-white font-semibold rounded-xl disabled:opacity-50"
              >
                {isProcessingRefund ? 'Memproses...' : 'Konfirmasi Refund'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: SIMULASI INBOUND WEBHOOK */}
      {isWebhookModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl p-6 space-y-4">
            <h3 className="font-bold text-slate-900 dark:text-white text-base">Simulasikan Inbound Webhook</h3>

            <div className="space-y-3 text-sm">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Provider Pengirim
                </label>
                <select
                  value={webhookProvider}
                  onChange={(e) => setWebhookProvider(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                >
                  <option value="PRV-TRIPAY">TriPay Indonesia</option>
                  <option value="PRV-MIDTRANS">Midtrans Gateway</option>
                  <option value="PRV-XENDIT">Xendit Gateway</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Payment Intent ID Target
                </label>
                <input
                  type="text"
                  placeholder="Contoh: PI-20260823-88903"
                  value={webhookIntentId}
                  onChange={(e) => setWebhookIntentId(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Status Pembayaran yang Diterima
                </label>
                <select
                  value={webhookStatus}
                  onChange={(e) => setWebhookStatus(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                >
                  <option value="PAID">PAID (TriPay)</option>
                  <option value="SETTLEMENT">SETTLEMENT (Midtrans)</option>
                  <option value="EXPIRED">EXPIRED</option>
                  <option value="FAILED">FAILED</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3">
              <button
                onClick={() => setIsWebhookModalOpen(false)}
                className="px-3 py-2 text-xs bg-slate-100 dark:bg-slate-800 rounded-xl"
              >
                Batal
              </button>
              <button
                onClick={handleSimulateWebhook}
                disabled={!webhookIntentId}
                className="px-4 py-2 text-xs bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl disabled:opacity-50"
              >
                Kirim Webhook
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: RESOLVE RECONCILIATION */}
      {selectedDiscrepancy && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl p-6 space-y-4">
            <h3 className="font-bold text-slate-900 dark:text-white text-base">Resolusi Diskrepansi Rekonsiliasi</h3>
            <p className="text-xs text-slate-500">
              Reconciliation ID:{' '}
              <span className="font-mono font-bold text-indigo-600">{selectedDiscrepancy.reconciliationId}</span>
            </p>

            <div className="space-y-3 text-sm">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Tindakan Penyesuaian
                </label>
                <select
                  value={resolveAction}
                  onChange={(e) => setResolveAction(e.target.value as any)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                >
                  <option value="ACCEPT_PROVIDER">Terima Nominal & Status Provider</option>
                  <option value="ADJUST_INTERNAL">Buat Jurnal Penyesuaian Internal</option>
                  <option value="WRITE_OFF">Hapus Buku (Write-Off Variance)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Catatan Rekonsiliasi Auditor
                </label>
                <textarea
                  value={resolveNote}
                  onChange={(e) => setResolveNote(e.target.value)}
                  rows={3}
                  placeholder="Catatan hasil investigasi atau verifikasi mutasi bank..."
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3">
              <button
                onClick={() => setSelectedDiscrepancy(null)}
                className="px-3 py-2 text-xs bg-slate-100 dark:bg-slate-800 rounded-xl"
              >
                Batal
              </button>
              <button
                onClick={handleResolveDiscrepancy}
                className="px-4 py-2 text-xs bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl"
              >
                Terapkan Resolusi
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
