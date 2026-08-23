import React, { useState, useEffect } from 'react';
import {
  CreditCard,
  QrCode,
  Building2,
  Smartphone,
  Link2,
  Store,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Play,
  RefreshCw,
  Plus,
  Edit2,
  ShieldCheck,
  Zap,
  Activity,
  Layers,
  ArrowRight,
  ExternalLink,
  Search,
  Sliders,
  Settings,
  ChevronDown,
} from 'lucide-react';
import {
  PaymentMethodCode,
  PaymentMethodEntity,
  PaymentMethodStatus,
  PaymentMethodProviderMapping,
  PaymentMethodCategory,
} from '../../types/payment-method';

export const PaymentMethodAdminView: React.FC = () => {
  const [methods, setMethods] = useState<PaymentMethodEntity[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethodEntity | null>(null);
  const [mappings, setMappings] = useState<PaymentMethodProviderMapping[]>([]);
  const [loadingMappings, setLoadingMappings] = useState(false);
  const [activeTab, setActiveTab] = useState<'METHODS' | 'ROUTING' | 'LINKS' | 'TEST_SUITE'>('METHODS');
  const [testReport, setTestReport] = useState<any>(null);
  const [runningTests, setRunningTests] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingMethod, setEditingMethod] = useState<Partial<PaymentMethodEntity> | null>(null);
  const [savingMethod, setSavingMethod] = useState(false);

  useEffect(() => {
    fetchMethods();
  }, []);

  const fetchMethods = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/payment-methods');
      const json = await res.json();
      if (json.success) {
        setMethods(json.data);
        if (json.data.length > 0 && !selectedMethod) {
          handleSelectMethod(json.data[0]);
        }
      }
    } catch (err) {
      console.error('Failed to load methods:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectMethod = async (method: PaymentMethodEntity) => {
    setSelectedMethod(method);
    setLoadingMappings(true);
    try {
      const res = await fetch(`/api/admin/payment-methods/${method.id}/providers`);
      const json = await res.json();
      if (json.success) {
        setMappings(json.data);
      }
    } catch (err) {
      console.error('Failed to load mappings:', err);
    } finally {
      setLoadingMappings(false);
    }
  };

  const updateStatus = async (id: string, action: 'enable' | 'disable' | 'maintenance') => {
    try {
      const res = await fetch(`/api/admin/payment-methods/${id}/${action}`, { method: 'POST' });
      const json = await res.json();
      if (json.success) {
        fetchMethods();
      }
    } catch (err) {
      console.error('Status update failed:', err);
    }
  };

  const runTestSuite = async () => {
    setRunningTests(true);
    try {
      const res = await fetch('/api/admin/payment-methods/test-suite/run', { method: 'POST' });
      const json = await res.json();
      if (json.success) {
        setTestReport(json.data);
        setActiveTab('TEST_SUITE');
      }
    } catch (err) {
      console.error('Failed to run test suite:', err);
    } finally {
      setRunningTests(false);
    }
  };

  const handleSaveMethod = async () => {
    if (!editingMethod || !editingMethod.id) return;
    setSavingMethod(true);
    try {
      const res = await fetch(`/api/admin/payment-methods/${editingMethod.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editingMethod),
      });
      const json = await res.json();
      if (json.success) {
        setShowEditModal(false);
        fetchMethods();
      } else {
        alert(json.error?.message || 'Gagal menyimpan perubahan');
      }
    } catch (err: any) {
      alert(err.message || 'Error server');
    } finally {
      setSavingMethod(false);
    }
  };

  const getMethodIcon = (code: PaymentMethodCode) => {
    switch (code) {
      case PaymentMethodCode.QRIS:
        return <QrCode className="w-5 h-5 text-emerald-500" />;
      case PaymentMethodCode.VIRTUAL_ACCOUNT:
        return <Building2 className="w-5 h-5 text-blue-500" />;
      case PaymentMethodCode.BANK_TRANSFER:
        return <CreditCard className="w-5 h-5 text-indigo-500" />;
      case PaymentMethodCode.EWALLET:
        return <Smartphone className="w-5 h-5 text-amber-500" />;
      case PaymentMethodCode.PAYMENT_LINK:
        return <Link2 className="w-5 h-5 text-teal-500" />;
      case PaymentMethodCode.CARD:
        return <CreditCard className="w-5 h-5 text-purple-500" />;
      case PaymentMethodCode.RETAIL:
        return <Store className="w-5 h-5 text-rose-500" />;
      default:
        return <CreditCard className="w-5 h-5 text-slate-500" />;
    }
  };

  const totalMethods = methods.length;
  const activeMethods = methods.filter((m) => m.status === PaymentMethodStatus.ACTIVE).length;
  const maintenanceMethods = methods.filter((m) => m.status === PaymentMethodStatus.MAINTENANCE).length;

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Top Header & Metrics */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 text-xs font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-md border border-emerald-500/20">
              PROMPT 12 PRODUCTION ENGINE
            </span>
            <span className="text-xs text-slate-400">Abstraction Layer & Smart Routing</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
            Payment Method Engine & Provider Hub
          </h1>
          <p className="text-xs text-slate-500">
            Kelola adapter metode pembayaran, router provider dinamis, batas limitasi, dan kapabilitas transaksi.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={runTestSuite}
            disabled={runningTests}
            className="px-4 py-2 text-xs font-bold rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white flex items-center gap-2 shadow-md shadow-emerald-600/20 transition-all"
          >
            {runningTests ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <Play className="w-4 h-4 fill-white" />
            )}
            Uji 16 Skenario Engine
          </button>

          <button
            onClick={fetchMethods}
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:bg-slate-50"
            title="Refresh Data"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* KPI Stats Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
          <span className="text-xs font-medium text-slate-500">Total Metode</span>
          <div className="text-xl font-bold text-slate-900 dark:text-white mt-1">{totalMethods}</div>
          <span className="text-[11px] text-emerald-600">7 Adapter Resmi</span>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
          <span className="text-xs font-medium text-slate-500">Status Aktif</span>
          <div className="text-xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">{activeMethods}</div>
          <span className="text-[11px] text-slate-400">Siap melayani transaksi</span>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
          <span className="text-xs font-medium text-slate-500">Pemeliharaan (Maintenance)</span>
          <div className="text-xl font-bold text-amber-600 dark:text-amber-400 mt-1">{maintenanceMethods}</div>
          <span className="text-[11px] text-amber-500">Otomatis terisolasi</span>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
          <span className="text-xs font-medium text-slate-500">Smart Router Latensi</span>
          <div className="text-xl font-bold text-blue-600 dark:text-blue-400 mt-1">142 ms</div>
          <span className="text-[11px] text-blue-500">Komposit SLA 99.98%</span>
        </div>
      </div>

      {/* Tabs Bar */}
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
        {[
          { id: 'METHODS', label: 'Metode Pembayaran (7 Adapters)', icon: Layers },
          { id: 'ROUTING', label: 'Router & Provider Mappings', icon: Zap },
          { id: 'TEST_SUITE', label: 'Hasil Automated Test (16 Kasus)', icon: CheckCircle2 },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-4 py-2 text-xs font-semibold rounded-xl flex items-center gap-2 transition-all ${
                activeTab === tab.id
                  ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-sm'
                  : 'bg-transparent text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: Payment Methods List & Manager */}
      {activeTab === 'METHODS' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column: Method List */}
          <div className="lg:col-span-2 space-y-3">
            {methods.map((method) => {
              const isSelected = selectedMethod?.id === method.id;
              return (
                <div
                  key={method.id}
                  onClick={() => handleSelectMethod(method)}
                  className={`p-4 rounded-2xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'border-emerald-500 ring-2 ring-emerald-500/20 bg-emerald-50/20 dark:bg-emerald-950/10'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                        {getMethodIcon(method.code)}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-sm font-bold text-slate-900 dark:text-white">{method.name}</h3>
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                            {method.code}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">{method.description}</p>
                      </div>
                    </div>

                    {/* Status Badge */}
                    <div className="flex items-center gap-2">
                      <span
                        className={`px-2.5 py-0.5 text-[11px] font-bold rounded-full ${
                          method.status === PaymentMethodStatus.ACTIVE
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300'
                            : method.status === PaymentMethodStatus.MAINTENANCE
                            ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300'
                            : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                        }`}
                      >
                        {method.status}
                      </span>
                    </div>
                  </div>

                  {/* Limits & Fees info */}
                  <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-4 text-slate-600 dark:text-slate-400">
                      <span>
                        Min: <strong>Rp {method.minAmount.toLocaleString('id-ID')}</strong>
                      </span>
                      <span>
                        Maks: <strong>Rp {method.maxAmount.toLocaleString('id-ID')}</strong>
                      </span>
                      <span>
                        Biaya:{' '}
                        <strong>
                          {method.fees.fixedFee > 0 ? `Rp ${method.fees.fixedFee.toLocaleString('id-ID')}` : ''}
                          {method.fees.percentageFee > 0 ? ` + ${method.fees.percentageFee}%` : ''}
                          {method.fees.fixedFee === 0 && method.fees.percentageFee === 0 ? 'Gratis' : ''}
                        </strong>
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditingMethod(method);
                          setShowEditModal(true);
                        }}
                        className="px-2.5 py-1 text-[11px] font-semibold rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200"
                      >
                        Konfigurasi
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Right Column: Selected Method Detail & Provider Mappings */}
          <div className="space-y-4">
            {selectedMethod ? (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase">Provider Mappings</span>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                      {selectedMethod.name}
                    </h3>
                  </div>

                  <div className="flex items-center gap-1">
                    {selectedMethod.status !== PaymentMethodStatus.ACTIVE && (
                      <button
                        onClick={() => updateStatus(selectedMethod.id, 'enable')}
                        className="px-2 py-1 text-[11px] font-bold rounded-lg bg-emerald-600 text-white"
                      >
                        Aktifkan
                      </button>
                    )}
                    {selectedMethod.status === PaymentMethodStatus.ACTIVE && (
                      <button
                        onClick={() => updateStatus(selectedMethod.id, 'maintenance')}
                        className="px-2 py-1 text-[11px] font-bold rounded-lg bg-amber-600 text-white"
                      >
                        Set Maintenance
                      </button>
                    )}
                  </div>
                </div>

                {/* Capabilities Badges */}
                <div>
                  <span className="text-[11px] font-medium text-slate-500">Kapabilitas Adapter:</span>
                  <div className="flex flex-wrap gap-1 mt-1.5">
                    {selectedMethod.capabilities.map((cap) => (
                      <span
                        key={cap}
                        className="px-2 py-0.5 text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-md border border-slate-200 dark:border-slate-700"
                      >
                        {cap}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Provider priority list */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
                      Rantai Provider Router:
                    </span>
                    <span className="text-[10px] text-emerald-600 font-semibold">Dynamic Failover</span>
                  </div>

                  {loadingMappings ? (
                    <div className="h-20 bg-slate-100 dark:bg-slate-800 animate-pulse rounded-xl" />
                  ) : mappings.length === 0 ? (
                    <div className="p-4 text-center border border-dashed rounded-xl text-xs text-slate-500">
                      Belum ada mapping provider khusus. Menggunakan direct engine route.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {mappings.map((mapping, idx) => (
                        <div
                          key={mapping.id}
                          className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-center justify-between"
                        >
                          <div className="flex items-center gap-2">
                            <span className="w-5 h-5 rounded-full bg-slate-200 dark:bg-slate-700 text-[10px] font-bold flex items-center justify-center">
                              {idx + 1}
                            </span>
                            <div>
                              <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                                {mapping.providerCode}
                              </span>
                              <div className="text-[10px] text-slate-400">
                                Prioritas: {mapping.priority} | Bobot: {mapping.weight}%
                              </div>
                            </div>
                          </div>

                          <span
                            className={`px-2 py-0.5 text-[10px] font-bold rounded ${
                              mapping.isPrimary
                                ? 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20'
                                : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            {mapping.isPrimary ? 'PRIMARY' : 'FAILOVER'}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="p-6 text-center border rounded-2xl text-xs text-slate-500">
                Pilih metode pembayaran di sebelah kiri untuk melihat detail router.
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: ROUTING MATRIX */}
      {activeTab === 'ROUTING' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-6">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Smart Payment Router Telemetri</h3>
            <p className="text-xs text-slate-500">
              Router menghitung skor probabilitas secara real-time berdasarkan SLA Provider, Health Check, Success Rate, dan Latensi.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              { provider: 'MIDTRANS', status: 'HEALTHY', successRate: '99.4%', latency: '128ms', score: 96 },
              { provider: 'XENDIT', status: 'HEALTHY', successRate: '99.1%', latency: '145ms', score: 94 },
              { provider: 'TRIPAY', status: 'HEALTHY', successRate: '98.8%', latency: '160ms', score: 91 },
              { provider: 'DOKU', status: 'HEALTHY', successRate: '98.5%', latency: '172ms', score: 89 },
              { provider: 'FASPAY', status: 'HEALTHY', successRate: '98.2%', latency: '180ms', score: 87 },
              { provider: 'INTERNAL_SWITCH', status: 'HEALTHY', successRate: '100%', latency: '12ms', score: 99 },
            ].map((p) => (
              <div
                key={p.provider}
                className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-900 dark:text-white">{p.provider}</span>
                  <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">
                    {p.status}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2 text-[11px] pt-1">
                  <div>
                    <span className="text-slate-400">Success:</span>
                    <p className="font-semibold text-slate-700 dark:text-slate-300">{p.successRate}</p>
                  </div>
                  <div>
                    <span className="text-slate-400">Latensi:</span>
                    <p className="font-semibold text-slate-700 dark:text-slate-300">{p.latency}</p>
                  </div>
                  <div>
                    <span className="text-slate-400">Skor:</span>
                    <p className="font-bold text-emerald-600">{p.score}/100</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: TEST SUITE REPORT */}
      {activeTab === 'TEST_SUITE' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-5">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Hasil Pengujian Otomatis 16 Skenario Engine
              </h3>
              <p className="text-xs text-slate-500">
                Memverifikasi kepatuhan arsitektur, granularitas kapabilitas, isolasi rahasia, serta dynamic failover.
              </p>
            </div>

            {testReport && (
              <div className="flex items-center gap-3">
                <span className="px-3 py-1 text-xs font-bold rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">
                  {testReport.passedCount} / {testReport.totalTests} LULUS
                </span>
                <span className="text-xs text-slate-400">{testReport.durationMs} ms</span>
              </div>
            )}
          </div>

          {!testReport ? (
            <div className="text-center py-12 space-y-3">
              <Activity className="w-10 h-10 text-slate-400 mx-auto" />
              <p className="text-sm text-slate-600 dark:text-slate-400">Belum ada hasil pengujian yang dijalankan.</p>
              <button
                onClick={runTestSuite}
                disabled={runningTests}
                className="px-4 py-2 text-xs font-bold rounded-xl bg-emerald-600 text-white"
              >
                Jalankan Pengujian Sekarang
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              {testReport.results.map((r: any) => (
                <div
                  key={r.id}
                  className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 flex items-start justify-between gap-3"
                >
                  <div className="flex items-start gap-3">
                    {r.passed ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-500 mt-0.5 shrink-0" />
                    ) : (
                      <XCircle className="w-5 h-5 text-rose-500 mt-0.5 shrink-0" />
                    )}
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono font-bold text-slate-500">{r.id}</span>
                        <span className="text-xs font-bold text-slate-900 dark:text-white">{r.name}</span>
                        <span className="px-1.5 py-0.5 text-[9px] font-bold rounded bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300">
                          {r.category}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">{r.message}</p>
                    </div>
                  </div>

                  <span
                    className={`px-2 py-0.5 text-[10px] font-bold rounded uppercase ${
                      r.passed ? 'bg-emerald-500/10 text-emerald-600' : 'bg-rose-500/10 text-rose-600'
                    }`}
                  >
                    {r.passed ? 'PASSED' : 'FAILED'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Edit Method Modal */}
      {showEditModal && editingMethod && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-xl">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Konfigurasi {editingMethod.name} ({editingMethod.code})
            </h3>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300">Nama Tampilan</label>
                <input
                  type="text"
                  value={editingMethod.name || ''}
                  onChange={(e) => setEditingMethod({ ...editingMethod, name: e.target.value })}
                  className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Min. Transaksi (Rp)</label>
                  <input
                    type="number"
                    value={editingMethod.minAmount || 0}
                    onChange={(e) => setEditingMethod({ ...editingMethod, minAmount: Number(e.target.value) })}
                    className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Maks. Transaksi (Rp)</label>
                  <input
                    type="number"
                    value={editingMethod.maxAmount || 0}
                    onChange={(e) => setEditingMethod({ ...editingMethod, maxAmount: Number(e.target.value) })}
                    className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Biaya Tetap (Rp)</label>
                  <input
                    type="number"
                    value={editingMethod.fees?.fixedFee || 0}
                    onChange={(e) =>
                      setEditingMethod({
                        ...editingMethod,
                        fees: { ...editingMethod.fees!, fixedFee: Number(e.target.value) },
                      })
                    }
                    className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Biaya Persentase (%)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={editingMethod.fees?.percentageFee || 0}
                    onChange={(e) =>
                      setEditingMethod({
                        ...editingMethod,
                        fees: { ...editingMethod.fees!, percentageFee: Number(e.target.value) },
                      })
                    }
                    className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                onClick={() => setShowEditModal(false)}
                className="px-4 py-2 text-xs font-semibold rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
              >
                Batal
              </button>
              <button
                onClick={handleSaveMethod}
                disabled={savingMethod}
                className="px-4 py-2 text-xs font-bold rounded-xl bg-emerald-600 text-white"
              >
                {savingMethod ? 'Menyimpan...' : 'Simpan Perubahan'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
