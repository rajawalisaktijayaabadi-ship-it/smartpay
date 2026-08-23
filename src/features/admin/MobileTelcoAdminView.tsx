import React, { useState, useEffect } from 'react';
import {
  Smartphone,
  Wifi,
  Tag,
  Gift,
  ShieldCheck,
  Play,
  CheckCircle2,
  XCircle,
  Clock,
  Plus,
  Edit2,
  Trash2,
  RefreshCw,
  Search,
  Filter,
  BarChart3,
  Layers,
  Database,
  Sliders,
  AlertTriangle,
  ArrowUpRight,
  TrendingUp,
} from 'lucide-react';
import {
  MobileOperatorEntity,
  MobileOperatorStatus,
  MobilePrefixEntity,
  MobilePromotionEntity,
  MobilePromotionType,
  CashbackCampaignEntity,
  MobileProductType,
} from '../../types/mobile';
import { MobileOperatorService } from '../../services/ppob/mobile-operator.service';
import {
  MobileCatalogService,
  EnrichedMobileProduct,
} from '../../services/ppob/mobile-catalog.service';
import { MobilePromoEngine } from '../../services/ppob/mobile-promo.service';
import { CashbackEngine } from '../../services/ppob/cashback.engine';
import {
  MobileTestSuiteRunner,
  MobileTestSuiteSummary,
} from '../../services/ppob/mobile-test-suite.service';
import { useAuth } from '../../context/AuthContext';

export const MobileTelcoAdminView: React.FC = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'METRICS' | 'OPERATORS' | 'CATALOG' | 'PROMO' | 'CASHBACK' | 'TEST_SUITE'>('METRICS');

  // Operators & Prefixes State
  const [operators, setOperators] = useState<MobileOperatorEntity[]>([]);
  const [prefixes, setPrefixes] = useState<MobilePrefixEntity[]>([]);
  const [selectedOperatorForPrefix, setSelectedOperatorForPrefix] = useState<string>('all');
  const [newPrefixInput, setNewPrefixInput] = useState({ prefix: '', operator_id: '', notes: '' });

  // Catalog State
  const [products, setProducts] = useState<EnrichedMobileProduct[]>([]);
  const [catalogFilterOperator, setCatalogFilterOperator] = useState<string>('all');
  const [catalogFilterType, setCatalogFilterType] = useState<string>('all');

  // Promo State
  const [promotions, setPromotions] = useState<MobilePromotionEntity[]>([]);
  const [isNewPromoModalOpen, setIsNewPromoModalOpen] = useState(false);
  const [newPromoData, setNewPromoData] = useState({
    code: '',
    name: '',
    description: '',
    type: MobilePromotionType.PERCENTAGE_DISCOUNT,
    discount_value: 20,
    max_discount_amount: 10000,
    min_purchase_amount: 25000,
    quota_total: 500,
    user_limit: 3,
    start_date: new Date().toISOString().split('T')[0],
    end_date: new Date(Date.now() + 86400000 * 30).toISOString().split('T')[0],
  });

  // Cashback Campaigns State
  const [campaigns, setCampaigns] = useState<CashbackCampaignEntity[]>([]);

  // Test Suite Runner State
  const [isRunningTests, setIsRunningTests] = useState(false);
  const [testSummary, setTestSummary] = useState<MobileTestSuiteSummary | null>(null);

  // Load All Data
  const loadAdminData = () => {
    setOperators(MobileOperatorService.getAllOperators());
    setPrefixes(MobileOperatorService.getAllPrefixes());
    setProducts(MobileCatalogService.getProducts());
    setPromotions(MobilePromoEngine.getAllPromotions());
    setCampaigns(CashbackEngine.getAllCampaigns());
  };

  useEffect(() => {
    loadAdminData();
  }, []);

  // Run Test Suite
  const handleRunTests = async () => {
    setIsRunningTests(true);
    try {
      const res = await MobileTestSuiteRunner.runAllTests();
      setTestSummary(res);
    } catch (err) {
      console.error('Error running test suite:', err);
    } finally {
      setIsRunningTests(false);
    }
  };

  // Add Prefix
  const handleAddPrefix = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPrefixInput.prefix || !newPrefixInput.operator_id) return;
    try {
      MobileOperatorService.addPrefix(
        newPrefixInput.operator_id,
        newPrefixInput.prefix.trim(),
        undefined,
        newPrefixInput.notes
      );
      setPrefixes(MobileOperatorService.getAllPrefixes());
      setNewPrefixInput({ prefix: '', operator_id: '', notes: '' });
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Toggle Operator Status
  const handleToggleOperatorStatus = (operatorId: string, currentStatus: MobileOperatorStatus) => {
    const nextStatus =
      currentStatus === MobileOperatorStatus.ACTIVE
        ? MobileOperatorStatus.MAINTENANCE
        : currentStatus === MobileOperatorStatus.MAINTENANCE
        ? MobileOperatorStatus.INACTIVE
        : MobileOperatorStatus.ACTIVE;

    MobileOperatorService.updateOperator(operatorId, { status: nextStatus });
    setOperators(MobileOperatorService.getAllOperators());
  };

  // Create Promo Submit
  const handleCreatePromo = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      MobilePromoEngine.createPromotion({
        code: newPromoData.code.trim().toUpperCase(),
        name: newPromoData.name,
        description: newPromoData.description,
        type: newPromoData.type,
        discount_value: Number(newPromoData.discount_value),
        max_discount_amount: Number(newPromoData.max_discount_amount),
        min_purchase_amount: Number(newPromoData.min_purchase_amount),
        eligible_operators: ['*'],
        eligible_product_types: [MobileProductType.DATA, MobileProductType.PULSA, MobileProductType.COMBO],
        start_date: new Date(newPromoData.start_date).toISOString(),
        end_date: new Date(newPromoData.end_date).toISOString(),
        quota_total: Number(newPromoData.quota_total),
        user_limit: Number(newPromoData.user_limit),
        allow_stacking: false,
        priority: 5,
        is_active: true,
        status: 'ACTIVE',
      });
      setPromotions(MobilePromoEngine.getAllPromotions());
      setIsNewPromoModalOpen(false);
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Filtered Prefixes
  const filteredPrefixes = prefixes.filter((p) => {
    if (selectedOperatorForPrefix === 'all') return true;
    return p.operator_id === selectedOperatorForPrefix;
  });

  // Filtered Products
  const filteredProducts = products.filter((p) => {
    if (catalogFilterOperator !== 'all' && p.operator !== catalogFilterOperator) return false;
    if (catalogFilterType !== 'all' && p.mobile_type !== catalogFilterType) return false;
    return true;
  });

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-20">
      {/* Top Header */}
      <div className="bg-white border-b border-slate-200 sticky top-0 z-20 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-slate-900 text-white flex items-center justify-center shadow-xs">
              <Sliders className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900 leading-tight">Pulsa & Paket Data CMS</h1>
              <p className="text-xs text-slate-500">Operator, Prefix, Katalog SKU, Promo & Cashback Management</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleRunTests}
              disabled={isRunningTests}
              className="flex items-center gap-2 px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-xs font-bold rounded-xl shadow-xs transition-colors"
            >
              <Play className={`w-3.5 h-3.5 ${isRunningTests ? 'animate-spin' : ''}`} />
              <span>{isRunningTests ? 'Menjalankan...' : 'Jalankan Test Suite'}</span>
            </button>
            <button
              onClick={loadAdminData}
              title="Refresh Data"
              className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="max-w-7xl mx-auto px-4 flex gap-1 overflow-x-auto border-t border-slate-100 pt-1">
          {[
            { id: 'METRICS', label: 'Ringkasan & Metrik', icon: BarChart3 },
            { id: 'OPERATORS', label: 'Operator & Prefix (HLR)', icon: Smartphone },
            { id: 'CATALOG', label: 'Katalog Produk & SKU', icon: Layers },
            { id: 'PROMO', label: 'Promo & Diskon Engine', icon: Tag },
            { id: 'CASHBACK', label: 'Cashback Engine', icon: Gift },
            { id: 'TEST_SUITE', label: 'Automated Test Suite', icon: ShieldCheck },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 transition-all whitespace-nowrap ${
                  isActive
                    ? 'border-rose-600 text-rose-600 bg-rose-50/40'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
        {/* TAB 1: METRICS */}
        {activeTab === 'METRICS' && (
          <div className="space-y-6">
            {/* Top Stat Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-2">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Operator Aktif</span>
                <div className="flex items-baseline justify-between">
                  <span className="text-2xl font-extrabold text-slate-900">
                    {operators.filter((o) => o.status === MobileOperatorStatus.ACTIVE).length}
                  </span>
                  <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-md">
                    {operators.length} Terdaftar
                  </span>
                </div>
                <p className="text-[11px] text-slate-400">Telkomsel, Indosat, XL, Tri, Smartfren, by.U</p>
              </div>

              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-2">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Database Prefix (HLR)</span>
                <div className="flex items-baseline justify-between">
                  <span className="text-2xl font-extrabold text-slate-900">{prefixes.length}</span>
                  <span className="text-xs font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md">
                    100% Normalized
                  </span>
                </div>
                <p className="text-[11px] text-slate-400">Resolusi otomatis tanpa hardcode</p>
              </div>

              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-2">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Katalog SKU Telco</span>
                <div className="flex items-baseline justify-between">
                  <span className="text-2xl font-extrabold text-slate-900">{products.length}</span>
                  <span className="text-xs font-bold text-purple-600 bg-purple-50 px-2 py-0.5 rounded-md">
                    Pulsa & Data
                  </span>
                </div>
                <p className="text-[11px] text-slate-400">Prepaid, Combo, Voice & Roaming</p>
              </div>

              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-2">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Promo & Cashback</span>
                <div className="flex items-baseline justify-between">
                  <span className="text-2xl font-extrabold text-slate-900">
                    {promotions.filter((p) => p.is_active).length + campaigns.filter((c) => c.is_active).length}
                  </span>
                  <span className="text-xs font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-md">
                    Active Rules
                  </span>
                </div>
                <p className="text-[11px] text-slate-400">Double-Entry Ledger Settled</p>
              </div>
            </div>

            {/* Operator Status Matrix */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
              <h3 className="text-sm font-bold text-slate-900">Status Gateway & Health Operator Seluler</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {operators.map((op) => (
                  <div
                    key={op.id}
                    className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 flex items-center justify-between"
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className="w-4 h-4 rounded-full shrink-0 shadow-2xs"
                        style={{ backgroundColor: op.brand_color }}
                      />
                      <div>
                        <h4 className="text-xs font-bold text-slate-900">{op.name}</h4>
                        <span className="text-[10px] font-mono text-slate-400">Code: {op.code}</span>
                      </div>
                    </div>
                    <button
                      onClick={() => handleToggleOperatorStatus(op.id, op.status)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer transition-all ${
                        op.status === MobileOperatorStatus.ACTIVE
                          ? 'bg-emerald-100 text-emerald-800'
                          : op.status === MobileOperatorStatus.MAINTENANCE
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {op.status}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: OPERATORS & PREFIXES */}
        {activeTab === 'OPERATORS' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left: Operators List */}
            <div className="lg:col-span-5 space-y-4">
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
                <h3 className="text-sm font-bold text-slate-900">Daftar Operator Terdaftar</h3>
                <div className="space-y-3">
                  {operators.map((op) => (
                    <div
                      key={op.id}
                      className="p-3.5 rounded-xl border border-slate-200 bg-white flex items-center justify-between shadow-2xs"
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className="w-8 h-8 rounded-lg flex items-center justify-center font-bold text-white text-xs shadow-2xs"
                          style={{ backgroundColor: op.brand_color }}
                        >
                          {op.code.slice(0, 2)}
                        </div>
                        <div>
                          <h4 className="text-xs font-bold text-slate-900">{op.name}</h4>
                          <span className="text-[10px] text-slate-400">
                            Prefix Terdaftar: {prefixes.filter((p) => p.operator_id === op.id).length}
                          </span>
                        </div>
                      </div>
                      <span className="text-xs font-mono font-bold text-slate-600 bg-slate-100 px-2 py-1 rounded-md">
                        {op.ussd_check_balance || '*888#'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Right: Prefix Database & Adder */}
            <div className="lg:col-span-7 space-y-4">
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900">Database Prefix Handphone (HLR)</h3>
                  <select
                    value={selectedOperatorForPrefix}
                    onChange={(e) => setSelectedOperatorForPrefix(e.target.value)}
                    className="text-xs bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 font-semibold text-slate-700"
                  >
                    <option value="all">Semua Operator</option>
                    {operators.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Add Prefix Form */}
                <form onSubmit={handleAddPrefix} className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
                  <span className="text-xs font-bold text-slate-700">Tambah Prefix Baru</span>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                    <input
                      type="text"
                      placeholder="Prefix (misal: 0812)"
                      value={newPrefixInput.prefix}
                      onChange={(e) => setNewPrefixInput({ ...newPrefixInput, prefix: e.target.value })}
                      className="px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-mono"
                      required
                    />
                    <select
                      value={newPrefixInput.operator_id}
                      onChange={(e) => setNewPrefixInput({ ...newPrefixInput, operator_id: e.target.value })}
                      className="px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs"
                      required
                    >
                      <option value="">Pilih Operator...</option>
                      {operators.map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.name}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      placeholder="Catatan / Seri"
                      value={newPrefixInput.notes}
                      onChange={(e) => setNewPrefixInput({ ...newPrefixInput, notes: e.target.value })}
                      className="px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-bold transition-colors"
                  >
                    + Simpan Prefix
                  </button>
                </form>

                {/* Prefix List Table */}
                <div className="max-h-96 overflow-y-auto border border-slate-200 rounded-xl">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-100 text-slate-600 font-bold sticky top-0">
                      <tr>
                        <th className="p-2.5">Prefix</th>
                        <th className="p-2.5">Operator</th>
                        <th className="p-2.5">Catatan</th>
                        <th className="p-2.5 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredPrefixes.map((p) => {
                        const op = operators.find((o) => o.id === p.operator_id);
                        return (
                          <tr key={p.id} className="hover:bg-slate-50">
                            <td className="p-2.5 font-mono font-bold text-rose-600">{p.prefix}</td>
                            <td className="p-2.5 font-medium">{op?.name || p.operator_id}</td>
                            <td className="p-2.5 text-slate-500">{p.notes || '-'}</td>
                            <td className="p-2.5 text-right">
                              <button
                                onClick={() => {
                                  if (confirm(`Hapus prefix ${p.prefix}?`)) {
                                    MobileOperatorService.deletePrefix(p.id);
                                    setPrefixes(MobileOperatorService.getAllPrefixes());
                                  }
                                }}
                                className="text-slate-400 hover:text-red-600"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: CATALOG & SKU */}
        {activeTab === 'CATALOG' && (
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-sm font-bold text-slate-900">Katalog Produk Seluler & SKU</h3>
              <div className="flex gap-2">
                <select
                  value={catalogFilterOperator}
                  onChange={(e) => setCatalogFilterOperator(e.target.value)}
                  className="text-xs bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 font-semibold text-slate-700"
                >
                  <option value="all">Semua Operator</option>
                  <option value="TSEL">Telkomsel</option>
                  <option value="ISAT">Indosat</option>
                  <option value="XL">XL Axiata</option>
                  <option value="TRI">Tri</option>
                  <option value="SMART">Smartfren</option>
                </select>
                <select
                  value={catalogFilterType}
                  onChange={(e) => setCatalogFilterType(e.target.value)}
                  className="text-xs bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 font-semibold text-slate-700"
                >
                  <option value="all">Semua Tipe</option>
                  <option value={MobileProductType.PULSA}>Pulsa</option>
                  <option value={MobileProductType.DATA}>Paket Data</option>
                  <option value={MobileProductType.COMBO}>Paket Combo</option>
                  <option value={MobileProductType.ROAMING}>Roaming</option>
                </select>
              </div>
            </div>

            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-100 text-slate-600 font-bold">
                  <tr>
                    <th className="p-3">SKU & Kode</th>
                    <th className="p-3">Nama Produk</th>
                    <th className="p-3">Operator</th>
                    <th className="p-3">Tipe</th>
                    <th className="p-3">Estimasi Jual</th>
                    <th className="p-3">Masa Aktif</th>
                    <th className="p-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredProducts.map((prod) => (
                    <tr key={prod.sku} className="hover:bg-slate-50">
                      <td className="p-3 font-mono font-bold text-slate-900">{prod.sku}</td>
                      <td className="p-3 font-semibold text-slate-800">{prod.name}</td>
                      <td className="p-3">
                        <span className="font-bold text-slate-700">{prod.brand}</span>
                      </td>
                      <td className="p-3">
                        <span className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded-md font-semibold text-[10px]">
                          {prod.mobile_type}
                        </span>
                      </td>
                      <td className="p-3 font-extrabold text-slate-900">
                        Rp {prod.selling_price_estimate.toLocaleString('id-ID')}
                      </td>
                      <td className="p-3 text-slate-500">{prod.mobile_metadata?.validity_days || 30} Hari</td>
                      <td className="p-3">
                        <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded-md font-bold text-[10px]">
                          {prod.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 4: PROMO ENGINE CMS */}
        {activeTab === 'PROMO' && (
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-sm font-bold text-slate-900">Kelola Promo & Diskon Seluler</h3>
              <button
                onClick={() => setIsNewPromoModalOpen(true)}
                className="flex items-center gap-1.5 px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Promo Baru</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {promotions.map((p) => (
                <div key={p.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3">
                  <div className="flex justify-between items-start">
                    <span className="font-mono font-bold text-sm bg-rose-100 text-rose-800 px-2.5 py-1 rounded-lg">
                      {p.code}
                    </span>
                    <span className="text-[10px] font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
                      {p.status}
                    </span>
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-900">{p.name}</h4>
                    <p className="text-[11px] text-slate-500 line-clamp-2 mt-0.5">{p.description}</p>
                  </div>
                  <div className="text-xs text-slate-600 space-y-1 border-t border-slate-200/60 pt-2 font-mono">
                    <div className="flex justify-between">
                      <span>Tipe:</span>
                      <span className="font-bold">{p.type}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Nilai Diskon:</span>
                      <span className="font-bold">{p.discount_value}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Kuota Terpakai:</span>
                      <span className="font-bold">
                        {p.quota_used} / {p.quota_total}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 5: CASHBACK ENGINE CMS */}
        {activeTab === 'CASHBACK' && (
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900">Campaign Cashback Saldo Dompet</h3>
            <p className="text-xs text-slate-500">
              Cashback otomatis dikreditkan ke saldo dompet pelanggan dengan referensi Double-Entry Ledger
              setelah transaksi sukses.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {campaigns.map((cmp) => (
                <div key={cmp.id} className="p-4 rounded-xl border border-slate-200 bg-amber-50/30 space-y-3">
                  <div className="flex justify-between items-start">
                    <h4 className="text-xs font-bold text-slate-900">{cmp.name}</h4>
                    <span className="text-[10px] font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
                      ACTIVE
                    </span>
                  </div>
                  <div className="text-xs text-slate-700 space-y-1.5 border-t border-slate-200/60 pt-2 font-mono">
                    <div className="flex justify-between">
                      <span>Cashback:</span>
                      <span className="font-bold text-amber-700">{cmp.percentage}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Maksimal Cashback:</span>
                      <span className="font-bold">Rp {cmp.max_cashback.toLocaleString('id-ID')}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Minimal Transaksi:</span>
                      <span className="font-bold">Rp {cmp.min_purchase.toLocaleString('id-ID')}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Masa Berlaku Saldo:</span>
                      <span className="font-bold">{cmp.validity_days} Hari</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 6: TEST SUITE RUNNER */}
        {activeTab === 'TEST_SUITE' && (
          <div className="space-y-6">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Automated Telco Engine Test Suite</h3>
                <p className="text-xs text-slate-500">
                  Memverifikasi deteksi operator, normalisasi nomor, RLS favorit/recent, promo, cashback ledger, failover, dan struk digital.
                </p>
              </div>
              <button
                onClick={handleRunTests}
                disabled={isRunningTests}
                className="flex items-center gap-2 px-5 py-2.5 bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-xs font-bold rounded-xl shadow-xs transition-colors"
              >
                <Play className={`w-4 h-4 ${isRunningTests ? 'animate-spin' : ''}`} />
                <span>{isRunningTests ? 'Menjalankan Pengujian...' : 'Jalankan Semua Pengujian (12 Tests)'}</span>
              </button>
            </div>

            {testSummary && (
              <div className="space-y-4">
                {/* Summary Banner */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="bg-emerald-50 border border-emerald-200 p-4 rounded-2xl">
                    <span className="text-xs font-bold text-emerald-800">Tingkat Keberhasilan</span>
                    <div className="text-2xl font-extrabold text-emerald-900 mt-1">
                      {testSummary.successRate}% ({testSummary.passedCount}/{testSummary.totalTests} Lolos)
                    </div>
                  </div>
                  <div className="bg-slate-900 text-white p-4 rounded-2xl">
                    <span className="text-xs font-bold text-slate-400">Total Durasi Pengujian</span>
                    <div className="text-2xl font-extrabold mt-1">{testSummary.durationMs} ms</div>
                  </div>
                  <div className="bg-blue-50 border border-blue-200 p-4 rounded-2xl">
                    <span className="text-xs font-bold text-blue-800">Waktu Eksekusi</span>
                    <div className="text-xs font-mono font-bold text-blue-900 mt-2">
                      {new Date(testSummary.executedAt).toLocaleTimeString('id-ID')}
                    </div>
                  </div>
                </div>

                {/* Test Results Table */}
                <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                      <tr>
                        <th className="p-3">ID Test</th>
                        <th className="p-3">Kategori</th>
                        <th className="p-3">Nama Pengujian</th>
                        <th className="p-3">Status</th>
                        <th className="p-3">Durasi</th>
                        <th className="p-3">Hasil Evaluasi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {testSummary.results.map((r) => (
                        <tr key={r.testId} className="hover:bg-slate-50">
                          <td className="p-3 font-mono font-bold text-slate-900">{r.testId}</td>
                          <td className="p-3">
                            <span className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded-md font-semibold text-[10px]">
                              {r.category}
                            </span>
                          </td>
                          <td className="p-3 font-bold text-slate-900">{r.name}</td>
                          <td className="p-3">
                            {r.passed ? (
                              <span className="flex items-center gap-1 text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded-md w-fit">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>PASSED</span>
                              </span>
                            ) : (
                              <span className="flex items-center gap-1 text-red-700 font-bold bg-red-50 px-2 py-0.5 rounded-md w-fit">
                                <XCircle className="w-3.5 h-3.5" />
                                <span>FAILED</span>
                              </span>
                            )}
                          </td>
                          <td className="p-3 font-mono text-slate-500">{r.durationMs}ms</td>
                          <td className="p-3 text-slate-600">{r.details}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* New Promo Modal */}
      {isNewPromoModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">Buat Promo Diskon Baru</h3>
              <button
                onClick={() => setIsNewPromoModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 font-bold"
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleCreatePromo} className="space-y-3">
              <div>
                <label className="text-xs font-bold text-slate-700">Kode Promo (Voucher)</label>
                <input
                  type="text"
                  placeholder="Misal: MERDEKA50"
                  value={newPromoData.code}
                  onChange={(e) => setNewPromoData({ ...newPromoData, code: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-mono uppercase"
                  required
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700">Nama Promo</label>
                <input
                  type="text"
                  placeholder="Nama promo yang ramah pengguna"
                  value={newPromoData.name}
                  onChange={(e) => setNewPromoData({ ...newPromoData, name: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs"
                  required
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700">Deskripsi Benefit</label>
                <input
                  type="text"
                  placeholder="Keterangan diskon"
                  value={newPromoData.description}
                  onChange={(e) => setNewPromoData({ ...newPromoData, description: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-bold text-slate-700">Diskon (%)</label>
                  <input
                    type="number"
                    value={newPromoData.discount_value}
                    onChange={(e) => setNewPromoData({ ...newPromoData, discount_value: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700">Maksimal Diskon (Rp)</label>
                  <input
                    type="number"
                    value={newPromoData.max_discount_amount}
                    onChange={(e) => setNewPromoData({ ...newPromoData, max_discount_amount: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-mono"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="w-full py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors"
              >
                Simpan & Aktifkan Promo
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
