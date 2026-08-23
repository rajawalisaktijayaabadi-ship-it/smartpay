import React, { useState, useEffect } from 'react';
import {
  PPOBCategoryEntity,
  PPOBCategoryStatus,
  PPOBProductEntity,
  PPOBProductStatus,
  PPOBProductType,
  PPOBAvailabilityStatus,
  ProviderProductEntity,
  ProviderProductStatus,
  PPOBMarkupEntity,
  MarkupScope,
  MarkupType,
  PPOBCommissionRuleEntity,
  CommissionScope,
  CommissionType,
  PPOBInquiryEntity,
  PPOBReceiptEntity,
} from '../../types/ppob';
import { Environment } from '../../types/provider-gateway';
import { UserRole } from '../../constants/roles';
import {
  PPOBCategoryService,
  PPOBProductService,
  ProviderProductMappingService,
  PPOBMarkupService,
  PPOBCommissionService,
  PPOBPricingEngine,
  PPOBAvailabilityService,
  PPOBInquiryEngine,
  PPOBReceiptService,
  PPOBTestSuiteService,
} from '../../services/ppob/ppob.service';
import { PPOBTestResult } from '../../services/ppob/ppob-test-suite.service';
import { emitToast } from '../../hooks/use-toast';
import { formatRupiah } from '../../utils/formatting/currency';
import {
  Layers,
  Zap,
  DollarSign,
  Server,
  Activity,
  Search,
  Plus,
  Edit2,
  Trash2,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  RefreshCw,
  FileText,
  ShieldCheck,
  Play,
  ArrowRight,
  ExternalLink,
  Receipt,
  Smartphone,
  Wifi,
  Droplet,
  HeartPulse,
  Tv,
  CreditCard,
  Ticket,
  Gamepad2,
  PlayCircle,
  MoreHorizontal,
  Clock,
  Eye,
  Check,
  Sliders,
} from 'lucide-react';

export function PpobAdminView() {
  const [activeTab, setActiveTab] = useState<
    | 'overview'
    | 'categories'
    | 'products'
    | 'mappings'
    | 'pricing'
    | 'simulator'
    | 'availability'
    | 'inquiries'
    | 'receipts'
    | 'test_suite'
  >('overview');

  // Data states
  const [categories, setCategories] = useState<PPOBCategoryEntity[]>([]);
  const [products, setProducts] = useState<PPOBProductEntity[]>([]);
  const [mappings, setMappings] = useState<ProviderProductEntity[]>([]);
  const [markups, setMarkups] = useState<PPOBMarkupEntity[]>([]);
  const [commissions, setCommissions] = useState<PPOBCommissionRuleEntity[]>([]);
  const [inquiries, setInquiries] = useState<PPOBInquiryEntity[]>([]);
  const [receipts, setReceipts] = useState<PPOBReceiptEntity[]>([]);

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('ALL');

  // Test Suite State
  const [isRunningTests, setIsRunningTests] = useState(false);
  const [testResults, setTestResults] = useState<PPOBTestResult[]>([]);
  const [testSummary, setTestSummary] = useState<{
    total: number;
    passed: number;
    failed: number;
    durationMs: number;
  } | null>(null);

  // Simulator State
  const [simProductId, setSimProductId] = useState<string>('');
  const [simRole, setSimRole] = useState<UserRole>(UserRole.CUSTOMER);
  const [simProviderCost, setSimProviderCost] = useState<number>(10000);
  const [simCustomFee, setSimCustomFee] = useState<number>(0);
  const [simDiscount, setSimDiscount] = useState<number>(0);

  // Modals state
  const [selectedReceipt, setSelectedReceipt] = useState<PPOBReceiptEntity | null>(null);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<PPOBCategoryEntity | null>(null);

  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<PPOBProductEntity | null>(null);

  const [isMappingModalOpen, setIsMappingModalOpen] = useState(false);
  const [selectedProductForMapping, setSelectedProductForMapping] = useState<PPOBProductEntity | null>(null);

  // Refresh data
  const loadAllData = () => {
    setCategories(PPOBCategoryService.getCategories());
    const prods = PPOBProductService.getProducts();
    setProducts(prods);
    setMappings(ProviderProductMappingService.getMappings());
    setMarkups(PPOBMarkupService.getMarkups());
    setCommissions(PPOBCommissionService.getRules());
    setInquiries(PPOBInquiryEngine.getInquiries());
    setReceipts(PPOBReceiptService.getAllReceipts());

    if (prods.length > 0 && !simProductId) {
      setSimProductId(prods[0].id);
      setSimProviderCost(prods[0].denomination || 10000);
    }
  };

  useEffect(() => {
    loadAllData();
  }, []);

  // Run Test Suite
  const handleRunTests = async () => {
    setIsRunningTests(true);
    try {
      const outcome = await PPOBTestSuiteService.runAllTests();
      setTestResults(outcome.results);
      setTestSummary({
        total: outcome.totalTests,
        passed: outcome.passedTests,
        failed: outcome.failedTests,
        durationMs: outcome.durationMs,
      });

      emitToast({
        title: `PPOB Test Suite: ${outcome.passedTests}/${outcome.totalTests} Berhasil!`,
        description: `Seluruh 12 skenario pengujian PPOB selesai dalam ${outcome.durationMs}ms`,
        type: outcome.failedTests === 0 ? 'success' : 'warning',
      });
      loadAllData();
    } catch (err: any) {
      emitToast({
        title: 'Pengujian Gagal',
        description: err.message,
        type: 'error',
      });
    } finally {
      setIsRunningTests(false);
    }
  };

  const getCategoryIcon = (iconName: string) => {
    switch (iconName) {
      case 'Smartphone':
        return <Smartphone className="w-4 h-4" />;
      case 'Wifi':
        return <Wifi className="w-4 h-4" />;
      case 'Zap':
        return <Zap className="w-4 h-4" />;
      case 'Droplet':
        return <Droplet className="w-4 h-4" />;
      case 'HeartPulse':
        return <HeartPulse className="w-4 h-4" />;
      case 'Tv':
        return <Tv className="w-4 h-4" />;
      case 'CreditCard':
        return <CreditCard className="w-4 h-4" />;
      case 'Ticket':
        return <Ticket className="w-4 h-4" />;
      case 'Gamepad2':
        return <Gamepad2 className="w-4 h-4" />;
      case 'PlayCircle':
        return <PlayCircle className="w-4 h-4" />;
      default:
        return <MoreHorizontal className="w-4 h-4" />;
    }
  };

  // Simulator Calculation
  const selectedSimProduct = products.find((p) => p.id === simProductId) || products[0];
  const simBreakdown = selectedSimProduct
    ? PPOBPricingEngine.calculatePrice({
        product: selectedSimProduct,
        providerPrice: simProviderCost,
        customerRole: simRole,
        customFee: simCustomFee,
        discount: simDiscount,
      })
    : null;

  return (
    <div className="space-y-6">
      {/* Top Banner & Header */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 border border-slate-800 rounded-2xl p-6 text-white shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-indigo-600/30 border border-indigo-500/40 flex items-center justify-center text-indigo-400">
                <Zap className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
                  PPOB Core Engine
                  <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                    Production Ready
                  </span>
                </h1>
                <p className="text-xs text-slate-400">
                  Universal multi-category engine for Pulsa, Data, PLN, PDAM, BPJS, Games, & Vouchers
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleRunTests}
              disabled={isRunningTests}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-500 rounded-lg shadow-sm transition-all cursor-pointer disabled:opacity-50"
            >
              {isRunningTests ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <Play className="w-4 h-4 fill-white" />
              )}
              {isRunningTests ? 'Menjalankan Test...' : 'Jalankan 12 Test Suite'}
            </button>
            <button
              onClick={loadAllData}
              className="p-2 text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-lg border border-slate-700 transition-colors cursor-pointer"
              title="Refresh Data"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Quick Engine Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mt-6 pt-6 border-t border-slate-800/80">
          <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800/60">
            <p className="text-[11px] text-slate-400 font-medium">Kategori Aktif</p>
            <p className="text-lg font-bold text-white mt-0.5">{categories.length}</p>
          </div>
          <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800/60">
            <p className="text-[11px] text-slate-400 font-medium">Katalog Produk / SKU</p>
            <p className="text-lg font-bold text-indigo-300 mt-0.5">{products.length}</p>
          </div>
          <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800/60">
            <p className="text-[11px] text-slate-400 font-medium">Provider Mapped</p>
            <p className="text-lg font-bold text-emerald-400 mt-0.5">{mappings.length}</p>
          </div>
          <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800/60">
            <p className="text-[11px] text-slate-400 font-medium">Aturan Markup</p>
            <p className="text-lg font-bold text-amber-400 mt-0.5">{markups.length}</p>
          </div>
          <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800/60">
            <p className="text-[11px] text-slate-400 font-medium">Total Inquiries</p>
            <p className="text-lg font-bold text-blue-400 mt-0.5">{inquiries.length}</p>
          </div>
          <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800/60">
            <p className="text-[11px] text-slate-400 font-medium">Receipts Diterbitkan</p>
            <p className="text-lg font-bold text-purple-400 mt-0.5">{receipts.length}</p>
          </div>
        </div>
      </div>

      {/* Main Navigation Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-2 border-b border-slate-200 dark:border-slate-800 text-xs font-medium scrollbar-none">
        {[
          { id: 'overview', label: 'Overview & Diagram', icon: Layers },
          { id: 'categories', label: 'Kategori Layanan', icon: Sliders },
          { id: 'products', label: 'Produk & SKU Master', icon: Zap },
          { id: 'mappings', label: 'Provider Mapping & Harga Beli', icon: Server },
          { id: 'pricing', label: 'Markup & Komisi Rules', icon: DollarSign },
          { id: 'simulator', label: 'Pricing Simulator', icon: Activity },
          { id: 'availability', label: 'Availability Monitor', icon: CheckCircle2 },
          { id: 'inquiries', label: 'Inquiry Log', icon: Search },
          { id: 'receipts', label: 'Digital Receipts', icon: Receipt },
          { id: 'test_suite', label: '12 Test Suite Skenario', icon: ShieldCheck },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                isActive
                  ? 'bg-indigo-600 text-white font-semibold shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: OVERVIEW & ARCHITECTURE */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
            <h2 className="text-base font-bold text-slate-900 dark:text-white mb-2">
              Arsitektur Universal PPOB Core Engine
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-6">
              Pipeline modular end-to-end yang memisahkan katalog internal, skema input dinamis, inquiry real-time, pricing snapshot, ledger atomicity, dan provider failover routing.
            </p>

            <div className="bg-slate-950 text-slate-200 p-5 rounded-xl font-mono text-[11px] leading-relaxed overflow-x-auto border border-slate-800">
              <pre>{`
  Customer / Merchant / Reseller
               │
               ▼
      [ PPOB Catalog Engine ] ──► (Dynamic Input & Output Schemas)
               │
               ▼
      [ Inquiry Engine ]      ──► (Postpaid Bill / Prepaid Validation + Expiration TTL)
               │
               ▼
      [ Pricing Engine ]      ──► (Provider Cost + Precedence Markup + Fee - Discount = Snapshot)
               │
               ▼
    [ Transaction Engine ]    ──► (INITIATED ──► PENDING ──► PROCESSING ──► SUCCESS / FAILED)
               │
               ▼
   [ Wallet & Double-Entry ]  ──► (Atomic Debit / Ledger Hold ──► Finalize / Auto-Reversal)
               │
               ▼
   [ Payment Routing Engine ] ──► (Smart Multi-Factor Scoring + Safe Financial Failover)
               │
               ▼
    [ Provider Gateway Hub ]  ──► (Digiflazz, IAK, VIP Payment, Tripay, Midtrans, Xendit)
               │
               ▼
      [ Receipt Engine ]      ──► (Unique Number: RCPT-YYYYMMDD-XXXX + Signed Token)
              `}</pre>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
              <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400 flex items-center justify-center mb-3">
                <Sliders className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-1">
                Dynamic Product Schemas
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Setiap produk membawa <code className="text-indigo-500">input_schema</code> (misal nomor meter 11-12 digit, ID Pelanggan, nomor handphone) dan <code className="text-indigo-500">output_schema</code> (token 20-digit, SN, Kwh).
              </p>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
              <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-3">
                <DollarSign className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-1">
                Immutable Price Snapshots
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Saat transaksi dibuat, seluruh komponen harga (provider price, markup, admin fee, discount, commission, net revenue) di-snapshot secara permanen.
              </p>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
              <div className="w-8 h-8 rounded-lg bg-amber-50 dark:bg-amber-950 text-amber-600 dark:text-amber-400 flex items-center justify-center mb-3">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-1">
                Financial Atomicity & Failover
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Tidak pernah mendebit saldo langsung tanpa Double-Entry Ledger. Failover provider upstream tidak menyebabkan double charging.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: CATEGORIES */}
      {activeTab === 'categories' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Daftar Kategori Layanan PPOB
              </h2>
              <p className="text-xs text-slate-500">
                Kategori dinamis yang dapat dikonfigurasi, diurutkan, dan mendukung hierarki parent-child
              </p>
            </div>
            <button
              onClick={() => {
                setEditingCategory(null);
                setIsCategoryModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-500 rounded-lg shadow-sm transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Tambah Kategori Baru
            </button>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 uppercase font-semibold border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="p-3">Urutan</th>
                    <th className="p-3">Kode & Nama</th>
                    <th className="p-3">Deskripsi</th>
                    <th className="p-3">Visibilitas Customer</th>
                    <th className="p-3">Status</th>
                    <th className="p-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {categories.map((cat) => (
                    <tr key={cat.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                      <td className="p-3 font-mono font-bold text-slate-400">#{cat.sort_order}</td>
                      <td className="p-3">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-lg bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                            {getCategoryIcon(cat.icon)}
                          </div>
                          <div>
                            <span className="font-bold text-slate-900 dark:text-white">
                              {cat.name}
                            </span>
                            <span className="ml-2 font-mono text-[10px] text-indigo-600 bg-indigo-50 dark:bg-indigo-950/80 px-1.5 py-0.5 rounded">
                              {cat.code}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="p-3 text-slate-500 max-w-xs truncate">{cat.description || '-'}</td>
                      <td className="p-3">
                        {cat.is_customer_visible ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 bg-emerald-50 dark:bg-emerald-950/80 px-2 py-0.5 rounded">
                            <Check className="w-3 h-3" /> Tampil di App
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-500 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded">
                            Disembunyikan
                          </span>
                        )}
                      </td>
                      <td className="p-3">
                        <span
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded ${
                            cat.status === PPOBCategoryStatus.ACTIVE
                              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-300'
                              : cat.status === PPOBCategoryStatus.MAINTENANCE
                              ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/80 dark:text-amber-300'
                              : 'bg-red-50 text-red-700 dark:bg-red-950/80 dark:text-red-300'
                          }`}
                        >
                          {cat.status}
                        </span>
                      </td>
                      <td className="p-3 text-right">
                        <button
                          onClick={() => {
                            const newStatus =
                              cat.status === PPOBCategoryStatus.ACTIVE
                                ? PPOBCategoryStatus.MAINTENANCE
                                : PPOBCategoryStatus.ACTIVE;
                            PPOBCategoryService.updateCategory(cat.id, { status: newStatus });
                            loadAllData();
                            emitToast({
                              title: 'Status Kategori Diperbarui',
                              description: `${cat.name} diubah menjadi ${newStatus}`,
                              type: 'info',
                            });
                          }}
                          className="p-1 text-slate-400 hover:text-indigo-600 rounded transition-colors cursor-pointer"
                          title="Toggle Status"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: PRODUCTS & SKU MASTER */}
      {activeTab === 'products' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2 flex-1 max-w-md">
              <div className="relative w-full">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Cari SKU, Nama Produk, Brand, Operator..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>
              <select
                value={selectedCategoryFilter}
                onChange={(e) => setSelectedCategoryFilter(e.target.value)}
                className="text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg px-2.5 py-1.5 focus:outline-none"
              >
                <option value="ALL">Semua Kategori</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <button
              onClick={() => {
                setEditingProduct(null);
                setIsProductModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-500 rounded-lg shadow-sm transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Buat Produk / SKU Baru
            </button>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 uppercase font-semibold border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="p-3">SKU & Kode</th>
                    <th className="p-3">Nama Produk</th>
                    <th className="p-3">Kategori & Tipe</th>
                    <th className="p-3">Input Schema</th>
                    <th className="p-3">Provider Mappings</th>
                    <th className="p-3">Status</th>
                    <th className="p-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {products
                    .filter((p) => {
                      if (
                        selectedCategoryFilter !== 'ALL' &&
                        p.category_id !== selectedCategoryFilter
                      )
                        return false;
                      if (!searchQuery) return true;
                      const q = searchQuery.toLowerCase();
                      return (
                        p.name.toLowerCase().includes(q) ||
                        p.sku.toLowerCase().includes(q) ||
                        p.brand.toLowerCase().includes(q)
                      );
                    })
                    .map((prod) => {
                      const mapped = mappings.filter((m) => m.product_id === prod.id);
                      const bestPair = ProviderProductMappingService.getBestProviderPrice(prod.id);

                      return (
                        <tr
                          key={prod.id}
                          className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40"
                        >
                          <td className="p-3">
                            <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/80 px-2 py-0.5 rounded text-[11px] block w-max">
                              {prod.sku}
                            </span>
                            <span className="text-[10px] text-slate-400 block mt-0.5">
                              {prod.product_code}
                            </span>
                          </td>
                          <td className="p-3 font-semibold text-slate-900 dark:text-white">
                            <div>{prod.name}</div>
                            <div className="text-[10px] font-normal text-slate-400">
                              Brand: <span className="font-medium">{prod.brand}</span>
                              {prod.denomination ? ` • Nominal: ${formatRupiah(prod.denomination)}` : ''}
                            </div>
                          </td>
                          <td className="p-3">
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                              {categories.find((c) => c.id === prod.category_id)?.name ||
                                prod.category_id}
                            </span>
                            <span className="ml-1 text-[10px] font-mono font-bold text-slate-500">
                              {prod.product_type}
                            </span>
                          </td>
                          <td className="p-3">
                            <span className="text-[10px] text-slate-500 block truncate max-w-[140px]">
                              {prod.input_schema.fields.map((f) => f.label).join(', ')}
                            </span>
                          </td>
                          <td className="p-3">
                            <button
                              onClick={() => {
                                setSelectedProductForMapping(prod);
                                setIsMappingModalOpen(true);
                              }}
                              className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-600 hover:text-indigo-800 dark:text-indigo-400 cursor-pointer"
                            >
                              <Server className="w-3 h-3" />
                              {mapped.length} Vendor (
                              {bestPair
                                ? `Termurah: ${formatRupiah(bestPair.price.buy_price)}`
                                : 'Belum Ada Harga'}
                              )
                            </button>
                          </td>
                          <td className="p-3">
                            <span
                              className={`text-[10px] font-semibold px-2 py-0.5 rounded ${
                                prod.status === PPOBProductStatus.ACTIVE
                                  ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-300'
                                  : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                              }`}
                            >
                              {prod.status}
                            </span>
                          </td>
                          <td className="p-3 text-right">
                            <button
                              onClick={() => {
                                setSelectedProductForMapping(prod);
                                setIsMappingModalOpen(true);
                              }}
                              className="p-1 text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 rounded transition-colors mr-1 cursor-pointer"
                              title="Kelola Mapping Provider"
                            >
                              <Server className="w-3.5 h-3.5" />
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
      )}

      {/* TAB 4: MAPPINGS & PROVIDER PRICES */}
      {activeTab === 'mappings' && (
        <div className="space-y-4">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Pemetaan Produk ke Upstream Provider (Digiflazz, IAK, VIP Payment)
            </h2>
            <p className="text-xs text-slate-500">
              Admin dapat memetakan satu SKU Internal ke banyak Provider dengan prioritas, harga beli spesifik, dan riwayat perubahan harga
            </p>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 uppercase font-semibold border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="p-3">Produk Internal (SKU)</th>
                    <th className="p-3">Vendor / Provider</th>
                    <th className="p-3">Provider SKU & Kode</th>
                    <th className="p-3">Harga Beli Sandbox</th>
                    <th className="p-3">Prioritas Routing</th>
                    <th className="p-3">Status Ketersediaan</th>
                    <th className="p-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {mappings.map((m) => {
                    const prod = products.find((p) => p.id === m.product_id);
                    const sbxPrice = ProviderProductMappingService.getEffectiveProviderPrice(
                      m.id,
                      Environment.SANDBOX
                    );

                    return (
                      <tr key={m.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                        <td className="p-3">
                          <span className="font-bold text-slate-900 dark:text-white block">
                            {prod?.name || m.product_id}
                          </span>
                          <span className="font-mono text-[10px] text-slate-400">
                            {prod?.sku || '-'}
                          </span>
                        </td>
                        <td className="p-3">
                          <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                            {m.provider_id.replace('prov_', '').toUpperCase()}
                          </span>
                        </td>
                        <td className="p-3 font-mono">
                          <div className="font-bold text-slate-700 dark:text-slate-300">
                            {m.provider_sku}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            {m.provider_product_code}
                          </div>
                        </td>
                        <td className="p-3 font-mono font-bold text-emerald-600 dark:text-emerald-400">
                          {sbxPrice ? formatRupiah(sbxPrice.buy_price) : '-'}
                        </td>
                        <td className="p-3 font-mono font-bold">Priority #{m.priority}</td>
                        <td className="p-3">
                          <span
                            className={`text-[10px] font-semibold px-2 py-0.5 rounded ${
                              m.availability_status === PPOBAvailabilityStatus.AVAILABLE
                                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-300'
                                : 'bg-red-50 text-red-700 dark:bg-red-950/80 dark:text-red-300'
                            }`}
                          >
                            {m.availability_status}
                          </span>
                        </td>
                        <td className="p-3 text-right">
                          <button
                            onClick={() => {
                              const newPrice = prompt(
                                `Masukkan Harga Beli Baru untuk ${m.provider_sku}:`,
                                String(sbxPrice?.buy_price || 9800)
                              );
                              if (newPrice && !isNaN(Number(newPrice))) {
                                ProviderProductMappingService.updateProviderPrice(
                                  m.id,
                                  Number(newPrice),
                                  Environment.SANDBOX
                                );
                                loadAllData();
                                emitToast({
                                  title: 'Harga Provider Diperbarui',
                                  description: `Harga baru ${m.provider_sku} adalah ${formatRupiah(Number(newPrice))}`,
                                  type: 'success',
                                });
                              }
                            }}
                            className="text-xs text-indigo-600 hover:text-indigo-800 font-medium cursor-pointer"
                          >
                            Update Harga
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
      )}

      {/* TAB 5: PRICING, MARKUP & COMMISSIONS */}
      {activeTab === 'pricing' && (
        <div className="space-y-6">
          {/* Markups */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Aturan Markup Harga Jual (Deterministic Precedence)
                </h3>
                <p className="text-xs text-slate-500">
                  Precedence: <strong className="text-indigo-500">PRODUCT</strong> &gt; <strong className="text-indigo-500">MERCHANT</strong> &gt; <strong className="text-indigo-500">ROLE</strong> &gt; <strong className="text-indigo-500">CATEGORY</strong> &gt; <strong className="text-indigo-500">GLOBAL</strong>
                </p>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 uppercase font-semibold">
                  <tr>
                    <th className="p-3">Scope</th>
                    <th className="p-3">Target / Identifier</th>
                    <th className="p-3">Tipe Markup</th>
                    <th className="p-3">Besaran Nilai Margin</th>
                    <th className="p-3">Prioritas</th>
                    <th className="p-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {markups.map((mrk) => (
                    <tr key={mrk.id}>
                      <td className="p-3 font-mono font-bold text-indigo-600">
                        {mrk.scope}
                      </td>
                      <td className="p-3 text-slate-700 dark:text-slate-300">
                        {mrk.product_id || mrk.category_id || mrk.role || 'Global Fallback'}
                      </td>
                      <td className="p-3">{mrk.type}</td>
                      <td className="p-3 font-bold text-slate-900 dark:text-white">
                        {mrk.type === MarkupType.PERCENTAGE
                          ? `${mrk.value}%`
                          : formatRupiah(mrk.value)}
                      </td>
                      <td className="p-3 font-mono">{mrk.priority}</td>
                      <td className="p-3">
                        <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                          {mrk.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Commissions */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Aturan Komisi Reseller & Downline Agen
            </h3>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 uppercase font-semibold">
                  <tr>
                    <th className="p-3">Target Scope</th>
                    <th className="p-3">Tipe Komisi</th>
                    <th className="p-3">Nilai Komisi</th>
                    <th className="p-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {commissions.map((com) => (
                    <tr key={com.id}>
                      <td className="p-3 font-mono font-bold text-purple-600">{com.scope}</td>
                      <td className="p-3">{com.type}</td>
                      <td className="p-3 font-bold text-slate-900 dark:text-white">
                        {com.type === CommissionType.PERCENTAGE
                          ? `${com.value}%`
                          : formatRupiah(com.value)}
                      </td>
                      <td className="p-3">
                        <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                          {com.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: PRICING SIMULATOR */}
      {activeTab === 'simulator' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Controls */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Activity className="w-4 h-4 text-indigo-500" />
              Parameter Simulasi Penetapan Harga
            </h3>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Pilih Produk PPOB
              </label>
              <select
                value={simProductId}
                onChange={(e) => {
                  setSimProductId(e.target.value);
                  const p = products.find((x) => x.id === e.target.value);
                  if (p?.denomination) setSimProviderCost(p.denomination);
                }}
                className="w-full text-xs p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:outline-none"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    [{p.sku}] {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Role Pelanggan (Wholesale / Retail)
              </label>
              <select
                value={simRole}
                onChange={(e) => setSimRole(e.target.value as UserRole)}
                className="w-full text-xs p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:outline-none"
              >
                <option value={UserRole.CUSTOMER}>CUSTOMER (End-User Retail)</option>
                <option value={UserRole.MERCHANT}>MERCHANT (Payment Gateway Partner)</option>
                <option value={UserRole.RESELLER}>RESELLER (Mitra Agen Konter)</option>
              </select>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Harga Beli Vendor
                </label>
                <input
                  type="number"
                  value={simProviderCost}
                  onChange={(e) => setSimProviderCost(Number(e.target.value))}
                  className="w-full text-xs p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Admin Fee (Tagihan)
                </label>
                <input
                  type="number"
                  value={simCustomFee}
                  onChange={(e) => setSimCustomFee(Number(e.target.value))}
                  className="w-full text-xs p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Diskon Promo
                </label>
                <input
                  type="number"
                  value={simDiscount}
                  onChange={(e) => setSimDiscount(Number(e.target.value))}
                  className="w-full text-xs p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                />
              </div>
            </div>
          </div>

          {/* Results Comparison */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 text-white space-y-4">
            <h3 className="text-sm font-bold text-indigo-400 flex items-center justify-between">
              <span>Hasil Perhitungan Snapshot Harga</span>
              <span className="text-[10px] text-slate-400">Formula PROMPT #20 &amp; #84</span>
            </h3>

            {simBreakdown && (
              <div className="space-y-3 font-mono text-xs">
                <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-2">
                  <div className="flex justify-between text-slate-400">
                    <span>Harga Beli Provider (Cost)</span>
                    <span className="text-white font-bold">{formatRupiah(simBreakdown.providerCost)}</span>
                  </div>
                  <div className="flex justify-between text-amber-400">
                    <span>+ Markup Margin</span>
                    <span className="font-bold">{formatRupiah(simBreakdown.markup)}</span>
                  </div>
                  <div className="flex justify-between text-blue-400">
                    <span>+ Biaya Admin Fee</span>
                    <span className="font-bold">{formatRupiah(simBreakdown.fee)}</span>
                  </div>
                  {simBreakdown.discount > 0 && (
                    <div className="flex justify-between text-emerald-400">
                      <span>- Potongan Diskon</span>
                      <span className="font-bold">-{formatRupiah(simBreakdown.discount)}</span>
                    </div>
                  )}
                  <div className="pt-2 border-t border-slate-800 flex justify-between text-sm font-black text-indigo-400">
                    <span>Harga Jual Customer (Selling Price)</span>
                    <span>{formatRupiah(simBreakdown.sellingPrice)}</span>
                  </div>
                </div>

                <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800/80 space-y-1.5 text-[11px]">
                  <div className="flex justify-between text-purple-400">
                    <span>Komisi Mitra / Reseller</span>
                    <span className="font-bold">{formatRupiah(simBreakdown.commission)}</span>
                  </div>
                  <div className="flex justify-between text-emerald-400 font-bold">
                    <span>Net Margin / Keuntungan Bersih Gateway</span>
                    <span>{formatRupiah(simBreakdown.netRevenue)}</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 7: AVAILABILITY & HEALTH MONITOR */}
      {activeTab === 'availability' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Status Ketersediaan Produk &amp; Health Provider
              </h2>
              <p className="text-xs text-slate-500">
                PPOB Engine mengevaluasi multi-provider: jika Vendor A offline tetapi Vendor B online, produk tetap berstatus AVAILABLE.
              </p>
            </div>
            <button
              onClick={() => {
                PPOBAvailabilityService.clearCache();
                loadAllData();
                emitToast({ title: 'Cache Dibersihkan', description: 'Availability cache di-refresh', type: 'info' });
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Paksa Refresh Cache
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {products.map((prod) => {
              const avail = PPOBAvailabilityService.checkProductAvailability(prod, Environment.SANDBOX);
              return (
                <div
                  key={prod.id}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="text-xs font-bold text-slate-900 dark:text-white">{prod.name}</h4>
                      <p className="text-[10px] font-mono text-indigo-600 dark:text-indigo-400 mt-0.5">{prod.sku}</p>
                    </div>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                        avail.isAvailable
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-300'
                          : 'bg-red-50 text-red-700 dark:bg-red-950/80 dark:text-red-300'
                      }`}
                    >
                      {avail.status}
                    </span>
                  </div>

                  <p className="text-[11px] text-slate-500 dark:text-slate-400">{avail.details}</p>

                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[10px] text-slate-400">
                    <span>
                      {avail.availableProviderCount} dari {avail.totalMappedProviders} Provider Siap
                    </span>
                    <span className="font-semibold text-indigo-500">Auto Failover Ready</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 8: INQUIRIES */}
      {activeTab === 'inquiries' && (
        <div className="space-y-4">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Log Real-time PPOB Inquiry Snapshot
            </h2>
            <p className="text-xs text-slate-500">
              Snapshot inquiry tagihan pelanggan dengan timer kedaluwarsa (TTL 10 menit) untuk mencegah selisih harga
            </p>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 uppercase font-semibold">
                  <tr>
                    <th className="p-3">Inquiry ID</th>
                    <th className="p-3">Nomor Tujuan / IDPEL</th>
                    <th className="p-3">Nama Pelanggan</th>
                    <th className="p-3">Tagihan &amp; Admin</th>
                    <th className="p-3">Total Bayar</th>
                    <th className="p-3">Waktu Kedaluwarsa</th>
                    <th className="p-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {inquiries.map((inq) => {
                    const isExpired = new Date(inq.expires_at).getTime() < Date.now();
                    return (
                      <tr key={inq.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                        <td className="p-3 font-mono font-bold text-indigo-600 dark:text-indigo-400">
                          {inq.inquiry_id}
                        </td>
                        <td className="p-3 font-mono">{inq.customer_number}</td>
                        <td className="p-3 font-semibold">{inq.customer_name || '-'}</td>
                        <td className="p-3">
                          <div>Tagihan: {formatRupiah(inq.bill_amount)}</div>
                          <div className="text-[10px] text-slate-400">Admin: {formatRupiah(inq.admin_fee)}</div>
                        </td>
                        <td className="p-3 font-bold text-slate-900 dark:text-white">
                          {formatRupiah(inq.total_amount)}
                        </td>
                        <td className="p-3 text-slate-500">
                          {new Date(inq.expires_at).toLocaleTimeString('id-ID')}
                        </td>
                        <td className="p-3">
                          <span
                            className={`text-[10px] font-semibold px-2 py-0.5 rounded ${
                              !isExpired
                                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-300'
                                : 'bg-red-50 text-red-700 dark:bg-red-950/80 dark:text-red-300'
                            }`}
                          >
                            {isExpired ? 'EXPIRED' : 'ACTIVE'}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 9: DIGITAL RECEIPTS */}
      {activeTab === 'receipts' && (
        <div className="space-y-4">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Pusat Struk Digital &amp; Cryptographic Signature
            </h2>
            <p className="text-xs text-slate-500">
              Struk pembelian resmi PPOB dengan nomor <code className="text-indigo-500">RCPT-YYYYMMDD-XXXXXXXX</code> dan token verifikasi digital anti-pemalsuan
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {receipts.map((rcpt) => (
              <div
                key={rcpt.id}
                onClick={() => setSelectedReceipt(rcpt)}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-indigo-500 rounded-xl p-4 space-y-3 cursor-pointer transition-all shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-indigo-600 dark:text-indigo-400">
                    {rcpt.receipt_number}
                  </span>
                  <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 dark:bg-emerald-950/80 px-2 py-0.5 rounded">
                    {rcpt.status}
                  </span>
                </div>

                <div className="space-y-1">
                  <p className="text-xs font-bold text-slate-900 dark:text-white">{rcpt.product_name}</p>
                  <p className="text-[11px] text-slate-500">No. Tujuan: {rcpt.customer_reference}</p>
                </div>

                {rcpt.token && (
                  <div className="bg-slate-50 dark:bg-slate-950 p-2 rounded-lg border border-slate-200 dark:border-slate-800">
                    <p className="text-[10px] text-slate-400">Token PLN:</p>
                    <p className="font-mono font-bold text-xs text-emerald-600 dark:text-emerald-400 tracking-wider">
                      {rcpt.token}
                    </p>
                  </div>
                )}

                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                  <span className="text-slate-400">Total Transaksi</span>
                  <span className="font-bold text-slate-900 dark:text-white">{formatRupiah(rcpt.total_amount)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 10: 12 TEST SUITE SCENARIOS */}
      {activeTab === 'test_suite' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                12 Skenario Pengujian Otomatis PPOB Core Engine
              </h2>
              <p className="text-xs text-slate-500">
                Memverifikasi keabsahan SKU, multi-vendor mapping, konsistensi formula harga #84, failover availability #70, proteksi inquiry expired #35, idempotensi #85, dan penerbitan struk #87.
              </p>
            </div>
            <button
              onClick={handleRunTests}
              disabled={isRunningTests}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-500 rounded-lg shadow-sm cursor-pointer disabled:opacity-50"
            >
              {isRunningTests ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <Play className="w-4 h-4 fill-white" />
              )}
              {isRunningTests ? 'Menguji Engine...' : 'Jalankan Ulang Test'}
            </button>
          </div>

          {testSummary && (
            <div className="grid grid-cols-4 gap-3">
              <div className="bg-slate-900 text-white p-3 rounded-xl border border-slate-800">
                <p className="text-[10px] text-slate-400">Total Skenario</p>
                <p className="text-lg font-bold">{testSummary.total}</p>
              </div>
              <div className="bg-emerald-950/80 text-emerald-300 p-3 rounded-xl border border-emerald-800/50">
                <p className="text-[10px] text-emerald-400">Lulus / Pass</p>
                <p className="text-lg font-bold">{testSummary.passed}</p>
              </div>
              <div className="bg-red-950/80 text-red-300 p-3 rounded-xl border border-red-800/50">
                <p className="text-[10px] text-red-400">Gagal / Fail</p>
                <p className="text-lg font-bold">{testSummary.failed}</p>
              </div>
              <div className="bg-slate-900 text-white p-3 rounded-xl border border-slate-800">
                <p className="text-[10px] text-slate-400">Durasi Eksekusi</p>
                <p className="text-lg font-bold text-indigo-400">{testSummary.durationMs}ms</p>
              </div>
            </div>
          )}

          <div className="space-y-2">
            {testResults.map((t, idx) => (
              <div
                key={t.scenarioId}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex items-start gap-3 shadow-sm"
              >
                <div
                  className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                    t.passed
                      ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                      : 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300'
                  }`}
                >
                  {t.passed ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                </div>

                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                      #{idx + 1} {t.name}
                    </h4>
                    <span className="text-[10px] font-mono text-slate-400">{t.durationMs}ms</span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    <strong className="text-slate-700 dark:text-slate-300">Expected:</strong> {t.expected}
                  </p>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 font-mono bg-slate-50 dark:bg-slate-950 p-2 rounded border border-slate-100 dark:border-slate-800">
                    <strong>Actual:</strong> {t.actual}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* MODAL: VIEW DIGITAL RECEIPT */}
      {selectedReceipt && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-5 shadow-2xl animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">Struk Resmi Transaksi PPOB</h3>
                  <p className="text-[10px] font-mono text-slate-400">{selectedReceipt.receipt_number}</p>
                </div>
              </div>
              <button
                onClick={() => setSelectedReceipt(null)}
                className="text-slate-400 hover:text-slate-600 text-sm font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="bg-slate-50 dark:bg-slate-950 p-3.5 rounded-xl border border-slate-100 dark:border-slate-800 space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-500">Nama Produk:</span>
                  <span className="font-bold text-slate-900 dark:text-white">{selectedReceipt.product_name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Nomor Tujuan / IDPEL:</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white">{selectedReceipt.customer_reference}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Transaction ID:</span>
                  <span className="font-mono text-slate-600 dark:text-slate-400">{selectedReceipt.transaction_id}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Waktu Transaksi:</span>
                  <span className="text-slate-700 dark:text-slate-300">
                    {new Date(selectedReceipt.issued_at).toLocaleString('id-ID')}
                  </span>
                </div>
              </div>

              {selectedReceipt.token && (
                <div className="bg-emerald-50 dark:bg-emerald-950/60 p-4 rounded-xl border border-emerald-200 dark:border-emerald-800 text-center space-y-1">
                  <p className="text-[10px] uppercase font-bold text-emerald-800 dark:text-emerald-300 tracking-wider">
                    STROOM TOKEN PLN (20 DIGIT)
                  </p>
                  <p className="text-base font-black font-mono text-emerald-950 dark:text-emerald-200 tracking-widest select-all">
                    {selectedReceipt.token}
                  </p>
                </div>
              )}

              {selectedReceipt.serial_number && (
                <div className="bg-slate-50 dark:bg-slate-950 p-3 rounded-lg border border-slate-200 dark:border-slate-800 text-center">
                  <p className="text-[10px] text-slate-400">Nomor Seri / SN:</p>
                  <p className="font-mono font-bold text-slate-800 dark:text-slate-200 select-all">
                    {selectedReceipt.serial_number}
                  </p>
                </div>
              )}

              <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-1.5">
                <div className="flex justify-between text-slate-600 dark:text-slate-400">
                  <span>Harga Produk:</span>
                  <span>{formatRupiah(selectedReceipt.amount)}</span>
                </div>
                <div className="flex justify-between text-slate-600 dark:text-slate-400">
                  <span>Biaya Admin:</span>
                  <span>{formatRupiah(selectedReceipt.fee)}</span>
                </div>
                <div className="flex justify-between text-sm font-black text-slate-900 dark:text-white pt-1 border-t border-slate-100 dark:border-slate-800">
                  <span>Total Pembayaran:</span>
                  <span>{formatRupiah(selectedReceipt.total_amount)}</span>
                </div>
              </div>

              <div className="text-[10px] text-slate-400 font-mono text-center pt-2">
                Digital Signature Token: {selectedReceipt.signed_token}
              </div>
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => {
                  window.print();
                }}
                className="flex-1 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
              >
                Cetak / Simpan PDF
              </button>
              <button
                onClick={() => setSelectedReceipt(null)}
                className="flex-1 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-lg cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
