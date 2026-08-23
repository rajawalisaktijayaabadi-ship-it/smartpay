import React, { useState, useEffect, useMemo } from 'react';
import {
  Smartphone,
  Wifi,
  Radio,
  Zap,
  Tag,
  Gift,
  Search,
  CheckCircle2,
  AlertCircle,
  Clock,
  ArrowRight,
  ShieldCheck,
  CreditCard,
  RotateCcw,
  Sparkles,
  PhoneCall,
  MessageSquare,
  Globe,
  Star,
  Plus,
  Trash2,
  Edit2,
  Copy,
  Printer,
  ChevronRight,
  RefreshCw,
  Layers,
} from 'lucide-react';
import {
  MobileOperatorEntity,
  MobileProductType,
  MobilePackageCategory,
  FavoriteMobileNumberEntity,
  RecentMobileNumberEntity,
  MobilePurchaseResult,
} from '../../types/mobile';
import { OperatorDetectionEngine } from '../../services/ppob/operator-detection.engine';
import { MobileOperatorService } from '../../services/ppob/mobile-operator.service';
import {
  MobileCatalogService,
  EnrichedMobileProduct,
} from '../../services/ppob/mobile-catalog.service';
import { FavoriteNumberService } from '../../services/ppob/favorite-number.service';
import { RecentNumberService } from '../../services/ppob/recent-number.service';
import { MobilePromoEngine } from '../../services/ppob/mobile-promo.service';
import { CashbackEngine } from '../../services/ppob/cashback.engine';
import { MobilePurchaseService } from '../../services/ppob/mobile-purchase.service';
import { MobileProductRecommendationService } from '../../services/ppob/mobile-recommendation.service';
import { walletService } from '../../services/wallet/wallet.service';
import { useAuth } from '../../context/AuthContext';
import { Environment } from '../../types/provider-gateway';

export const MobileServicesView: React.FC = () => {
  const { user } = useAuth();
  const currentUserId = user?.id || 'usr_customer_demo';

  // State Management
  const [phoneNumber, setPhoneNumber] = useState('');
  const [manualOperatorId, setManualOperatorId] = useState<string | undefined>();
  const [selectedProductType, setSelectedProductType] = useState<MobileProductType>(MobileProductType.PULSA);
  const [selectedProduct, setSelectedProduct] = useState<EnrichedMobileProduct | null>(null);
  const [promoCodeInput, setPromoCodeInput] = useState('');
  const [appliedPromoCode, setAppliedPromoCode] = useState('');
  const [promoDiscount, setPromoDiscount] = useState(0);
  const [promoCashback, setPromoCashback] = useState(0);
  const [promoError, setPromoError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'PRICE_ASC' | 'PRICE_DESC' | 'QUOTA_DESC' | 'POPULARITY_DESC' | 'SORT_ORDER'>('SORT_ORDER');

  // Modals & UI States
  const [isManualOperatorModalOpen, setIsManualOperatorModalOpen] = useState(false);
  const [isFavoriteModalOpen, setIsFavoriteModalOpen] = useState(false);
  const [isPinModalOpen, setIsPinModalOpen] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [purchaseResult, setPurchaseResult] = useState<MobilePurchaseResult | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copiedText, setCopiedText] = useState<string | null>(null);

  // New Favorite Form
  const [newFavLabel, setNewFavLabel] = useState('');
  const [newFavPhone, setNewFavPhone] = useState('');

  // Wallet & Data
  const [walletBalance, setWalletBalance] = useState<number>(0);
  const [favorites, setFavorites] = useState<FavoriteMobileNumberEntity[]>([]);
  const [recents, setRecents] = useState<RecentMobileNumberEntity[]>([]);
  const [operators, setOperators] = useState<MobileOperatorEntity[]>([]);

  // Load User Data & Wallet
  const loadData = async () => {
    try {
      const w = await walletService.getWallet(currentUserId);
      setWalletBalance(w.availableBalance);
      setFavorites(FavoriteNumberService.getFavorites(currentUserId));
      setRecents(RecentNumberService.getRecentNumbers(currentUserId));
      setOperators(MobileOperatorService.getActiveOperators());
    } catch (err) {
      console.error('Error loading mobile services data:', err);
    }
  };

  useEffect(() => {
    loadData();
  }, [currentUserId]);

  // Real-time Operator Detection
  const detection = useMemo(() => {
    return OperatorDetectionEngine.detectOperator(phoneNumber, manualOperatorId);
  }, [phoneNumber, manualOperatorId]);

  // Catalog Products
  const products = useMemo(() => {
    return MobileCatalogService.getProducts({
      operatorId: detection.operatorId,
      productType: selectedProductType,
      searchQuery: searchQuery,
      sortBy: sortBy,
    });
  }, [detection.operatorId, selectedProductType, searchQuery, sortBy]);

  // Smart Recommendations
  const recommendations = useMemo(() => {
    if (!detection.operatorCode) return [];
    return MobileProductRecommendationService.getRecommendations({
      userId: currentUserId,
      operatorCode: detection.operatorCode,
      limit: 2,
    });
  }, [currentUserId, detection.operatorCode]);

  // Estimated Cashback
  const estimatedCashback = useMemo(() => {
    if (!selectedProduct) return 0;
    const base = selectedProduct.selling_price_estimate - promoDiscount;
    const cmp = CashbackEngine.calculateEligibleCashback({
      amount: base,
      operatorCode: detection.operatorCode,
      productType: selectedProduct.mobile_type,
      userId: currentUserId,
    });
    return promoCashback + cmp.amount;
  }, [selectedProduct, promoDiscount, promoCashback, detection.operatorCode, currentUserId]);

  // Final Price Breakdown
  const finalPrice = useMemo(() => {
    if (!selectedProduct) return 0;
    return Math.max(100, selectedProduct.selling_price_estimate - promoDiscount);
  }, [selectedProduct, promoDiscount]);

  // Handle Promo Validation
  const handleApplyPromo = () => {
    if (!promoCodeInput.trim()) return;
    if (!selectedProduct) {
      setPromoError('Pilih produk terlebih dahulu sebelum menerapkan promo.');
      return;
    }

    const res = MobilePromoEngine.validateAndApplyPromo({
      code: promoCodeInput,
      userId: currentUserId,
      operatorCode: detection.operatorCode,
      operatorId: detection.operatorId,
      productSku: selectedProduct.sku,
      productType: selectedProduct.mobile_type,
      baseAmount: selectedProduct.selling_price_estimate,
    });

    if (res.isValid) {
      setAppliedPromoCode(promoCodeInput.toUpperCase());
      setPromoDiscount(res.discountAmount);
      setPromoCashback(res.cashbackAmount);
      setPromoError(null);
    } else {
      setPromoError(res.rejectionReason || 'Kode promo tidak valid.');
      setPromoDiscount(0);
      setPromoCashback(0);
      setAppliedPromoCode('');
    }
  };

  const handleRemovePromo = () => {
    setAppliedPromoCode('');
    setPromoCodeInput('');
    setPromoDiscount(0);
    setPromoCashback(0);
    setPromoError(null);
  };

  // Quick Select from Favorite or Recent
  const handleSelectQuickNumber = (phone: string, opId?: string) => {
    setPhoneNumber(OperatorDetectionEngine.formatDisplayNumber(phone));
    setManualOperatorId(opId);
    setSelectedProduct(null);
    handleRemovePromo();
  };

  // Add Favorite Submit
  const handleAddFavoriteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFavPhone || !newFavLabel) return;
    try {
      FavoriteNumberService.addFavorite(currentUserId, {
        phone_number: newFavPhone,
        label: newFavLabel,
      });
      setFavorites(FavoriteNumberService.getFavorites(currentUserId));
      setNewFavLabel('');
      setNewFavPhone('');
      setIsFavoriteModalOpen(false);
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Delete Favorite
  const handleDeleteFavorite = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm('Hapus nomor ini dari daftar favorit?')) {
      FavoriteNumberService.deleteFavorite(currentUserId, id);
      setFavorites(FavoriteNumberService.getFavorites(currentUserId));
    }
  };

  // Execute Purchase with PIN
  const handleConfirmPurchase = async () => {
    if (pinInput !== '123456' && pinInput.length < 4) {
      setPinError('PIN keamanan salah (Gunakan PIN default demo: 123456)');
      return;
    }

    if (!selectedProduct) return;

    setIsPinModalOpen(false);
    setIsProcessing(true);
    setErrorMessage(null);

    try {
      const result = await MobilePurchaseService.purchaseMobileProduct({
        phone_number: detection.normalizedNumber,
        sku: selectedProduct.sku,
        user_id: currentUserId,
        operator_id: detection.operatorId,
        promo_code: appliedPromoCode || undefined,
        idempotency_key: `idem_web_${Date.now()}`,
        environment: Environment.SANDBOX,
      });

      setPurchaseResult(result);
      await loadData();
    } catch (err: any) {
      setErrorMessage(err.message);
    } finally {
      setIsProcessing(false);
      setPinInput('');
    }
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedText(label);
    setTimeout(() => setCopiedText(null), 2500);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-24">
      {/* Top Header & Wallet Summary */}
      <div className="bg-white border-b border-slate-200 sticky top-0 z-20 shadow-xs">
        <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-600 text-white flex items-center justify-center shadow-xs">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900 leading-tight">Pulsa & Paket Data</h1>
              <p className="text-xs text-slate-500">Layanan Seluler & Digital Operator Indonesia</p>
            </div>
          </div>

          {/* Wallet Balance Widget */}
          <div className="flex items-center gap-3 bg-slate-50 border border-slate-200 px-4 py-1.5 rounded-xl">
            <div className="flex flex-col text-right">
              <span className="text-[11px] text-slate-500 font-medium">Saldo Dompet Anda</span>
              <span className="text-sm font-bold text-slate-900">
                Rp {walletBalance.toLocaleString('id-ID')}
              </span>
            </div>
            <button
              onClick={loadData}
              title="Refresh Saldo"
              className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-200 rounded-lg transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left / Main Column: Phone Input, Operator Detection & Product Tabs */}
        <div className="lg:col-span-8 space-y-6">
          {/* 1. Phone Number Input & Operator Card */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <label htmlFor="phoneInput" className="text-sm font-bold text-slate-800 flex items-center gap-2">
                <span>Nomor Handphone Tujuan</span>
                <span className="text-xs font-normal text-slate-500">(08xx / 628xx)</span>
              </label>
              <button
                type="button"
                onClick={() => setIsFavoriteModalOpen(true)}
                className="text-xs text-rose-600 hover:text-rose-700 font-semibold flex items-center gap-1"
              >
                <Star className="w-3.5 h-3.5" />
                <span>Kelola Favorit</span>
              </button>
            </div>

            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <Smartphone className="w-5 h-5" />
              </div>
              <input
                id="phoneInput"
                type="tel"
                value={phoneNumber}
                onChange={(e) => {
                  setPhoneNumber(e.target.value);
                  setManualOperatorId(undefined);
                  setSelectedProduct(null);
                  handleRemovePromo();
                }}
                placeholder="Contoh: 0812 3456 7890"
                className="w-full pl-11 pr-32 py-3.5 bg-slate-50 border border-slate-300 rounded-xl text-base font-mono font-medium focus:ring-2 focus:ring-rose-500 focus:border-rose-500 outline-hidden transition-all text-slate-900"
              />

              {/* Operator Detection Badge / Manual Switch Button */}
              <div className="absolute inset-y-0 right-0 pr-2 flex items-center">
                {detection.operator ? (
                  <button
                    type="button"
                    onClick={() => setIsManualOperatorModalOpen(true)}
                    className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-xs font-bold transition-all shadow-2xs"
                    style={{
                      borderColor: `${detection.operator.brand_color}40`,
                      backgroundColor: `${detection.operator.brand_color}15`,
                      color: detection.operator.brand_color,
                    }}
                  >
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: detection.operator.brand_color }}
                    />
                    <span>{detection.operator.short_name}</span>
                    <span className="text-[10px] opacity-60">Ubah</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setIsManualOperatorModalOpen(true)}
                    className="px-2.5 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-medium rounded-lg transition-colors"
                  >
                    Pilih Operator
                  </button>
                )}
              </div>
            </div>

            {/* Error or Hint Message */}
            {phoneNumber.trim().length > 3 && !detection.isValid && detection.validationError && (
              <p className="text-xs text-amber-600 flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{detection.validationError}</span>
              </p>
            )}

            {/* Quick Select: Favorites & Recents Chips */}
            {(favorites.length > 0 || recents.length > 0) && (
              <div className="pt-2 border-t border-slate-100 space-y-2">
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Nomor Tersimpan & Terakhir Digunakan
                </span>
                <div className="flex flex-wrap gap-2">
                  {favorites.slice(0, 4).map((fav) => (
                    <button
                      key={fav.id}
                      type="button"
                      onClick={() => handleSelectQuickNumber(fav.phone_number, fav.operator_id)}
                      className="flex items-center gap-2 px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 rounded-lg text-xs font-medium transition-colors"
                    >
                      <Star className="w-3 h-3 text-rose-500 fill-rose-500" />
                      <span className="font-semibold">{fav.label}:</span>
                      <span className="font-mono">{fav.phone_number.slice(0, 4)}...{fav.phone_number.slice(-4)}</span>
                    </button>
                  ))}

                  {recents.slice(0, 3).map((rec) => (
                    <button
                      key={rec.id}
                      type="button"
                      onClick={() => handleSelectQuickNumber(rec.phone_number, rec.operator_id)}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 rounded-lg text-xs font-medium transition-colors"
                    >
                      <RotateCcw className="w-3 h-3 text-slate-500" />
                      <span className="font-mono">{rec.phone_number.slice(0, 4)}...{rec.phone_number.slice(-4)}</span>
                      <span className="text-[10px] text-slate-400">({rec.usage_count}x)</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* 2. Smart AI / Recommendation Card */}
          {recommendations.length > 0 && (
            <div className="bg-linear-to-r from-rose-50 to-amber-50 rounded-2xl border border-rose-200 p-4 shadow-2xs">
              <div className="flex items-center gap-2 text-rose-900 font-bold text-sm mb-3">
                <Sparkles className="w-4 h-4 text-rose-600" />
                <span>Paket Rekomendasi Khusus {detection.operator?.short_name}</span>
                <span className="text-[10px] bg-rose-600 text-white font-bold px-2 py-0.5 rounded-full uppercase">
                  Best Value
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {recommendations.map((rec) => (
                  <div
                    key={rec.sku}
                    onClick={() => {
                      setSelectedProduct(rec);
                      setSelectedProductType(rec.mobile_type);
                    }}
                    className={`p-3.5 bg-white rounded-xl border cursor-pointer transition-all ${
                      selectedProduct?.sku === rec.sku
                        ? 'border-rose-600 ring-2 ring-rose-500/20 shadow-xs'
                        : 'border-slate-200 hover:border-rose-300'
                    }`}
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <span className="text-xs font-bold text-rose-700 uppercase">
                          {rec.mobile_metadata?.quota || rec.denomination?.toLocaleString('id-ID')}
                        </span>
                        <h4 className="text-sm font-bold text-slate-900 line-clamp-1">{rec.name}</h4>
                      </div>
                      <span className="text-sm font-bold text-slate-900">
                        Rp {rec.selling_price_estimate.toLocaleString('id-ID')}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1 line-clamp-2">{rec.description}</p>
                    <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-400">
                      <span>Masa Aktif: {rec.mobile_metadata?.validity_days || 30} Hari</span>
                      <span className="font-semibold text-rose-600">Pilih Paket &rarr;</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 3. Product Categories & Filter Tabs */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-3">
              <div className="flex flex-wrap gap-2">
                {[
                  { type: MobileProductType.PULSA, label: 'Pulsa Reguler', icon: Smartphone },
                  { type: MobileProductType.DATA, label: 'Paket Data', icon: Wifi },
                  { type: MobileProductType.COMBO, label: 'Paket Combo', icon: Layers },
                  { type: MobileProductType.VOICE, label: 'Telepon & SMS', icon: PhoneCall },
                  { type: MobileProductType.ROAMING, label: 'Roaming Int.', icon: Globe },
                ].map((tab) => {
                  const Icon = tab.icon;
                  const isActive = selectedProductType === tab.type;
                  return (
                    <button
                      key={tab.type}
                      type="button"
                      onClick={() => {
                        setSelectedProductType(tab.type);
                        setSelectedProduct(null);
                      }}
                      className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
                        isActive
                          ? 'bg-rose-600 text-white shadow-xs'
                          : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Sorting */}
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="text-xs bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 font-medium text-slate-700 outline-hidden"
              >
                <option value="SORT_ORDER">Urutkan: Default</option>
                <option value="PRICE_ASC">Harga: Termurah</option>
                <option value="PRICE_DESC">Harga: Tertinggi</option>
                <option value="QUOTA_DESC">Kuota Terbesar</option>
                <option value="POPULARITY_DESC">Paling Populer</option>
              </select>
            </div>

            {/* Search within category */}
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari kuota, masa aktif, atau nama paket (misal: 10GB, 30 hari, Combo)..."
                className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:ring-1 focus:ring-rose-500 outline-hidden"
              />
            </div>

            {/* Product Grid */}
            {products.length === 0 ? (
              <div className="text-center py-12 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                <AlertCircle className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                <p className="text-sm font-semibold text-slate-700">Tidak ada produk yang sesuai filter</p>
                <p className="text-xs text-slate-500 mt-1">Coba ubah kata kunci pencarian atau ganti kategori produk.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 pt-2">
                {products.map((product) => {
                  const isSelected = selectedProduct?.sku === product.sku;
                  return (
                    <div
                      key={product.sku}
                      onClick={() => setSelectedProduct(product)}
                      className={`relative p-4 rounded-xl border cursor-pointer transition-all flex flex-col justify-between ${
                        isSelected
                          ? 'border-rose-600 bg-rose-50/40 ring-2 ring-rose-500/20 shadow-xs'
                          : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-2xs'
                      }`}
                    >
                      {/* Top Badges */}
                      <div className="flex justify-between items-start gap-2 mb-2">
                        <div>
                          {product.mobile_metadata?.promo_tag && (
                            <span className="inline-block text-[10px] font-bold bg-amber-500 text-white px-2 py-0.5 rounded-md uppercase tracking-wider mb-1">
                              {product.mobile_metadata.promo_tag}
                            </span>
                          )}
                          <h4 className="text-sm font-bold text-slate-900 leading-snug">{product.name}</h4>
                        </div>
                        <span className="text-base font-extrabold text-slate-900 shrink-0">
                          Rp {product.selling_price_estimate.toLocaleString('id-ID')}
                        </span>
                      </div>

                      {/* Description / Combo Components */}
                      <p className="text-xs text-slate-500 line-clamp-2 mb-3">{product.description}</p>

                      {product.mobile_metadata?.components && (
                        <div className="mb-3 space-y-1 bg-slate-50 p-2 rounded-lg border border-slate-100">
                          {product.mobile_metadata.components.map((c, idx) => (
                            <div key={idx} className="flex items-center gap-1.5 text-[11px] text-slate-700">
                              <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                              <span className="font-semibold">{c.quotaValue}:</span>
                              <span className="text-slate-500">{c.description}</span>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Footer Details */}
                      <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                        <span>Masa Aktif: {product.mobile_metadata?.validity_days || 30} Hari</span>
                        <span className={`font-semibold ${isSelected ? 'text-rose-600' : 'text-slate-400'}`}>
                          {isSelected ? '✓ Terpilih' : 'Pilih'}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Checkout & Payment Breakdown Panel */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-5 sticky top-20">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
              <CreditCard className="w-4 h-4 text-rose-600" />
              <span>Ringkasan Transaksi</span>
            </h3>

            {/* Selected Product Summary */}
            {selectedProduct ? (
              <div className="space-y-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-[10px] font-bold text-rose-600 uppercase tracking-wider">
                      {selectedProduct.brand} • {selectedProduct.mobile_type}
                    </span>
                    <h4 className="text-sm font-bold text-slate-900 leading-snug">{selectedProduct.name}</h4>
                  </div>
                  <span className="text-sm font-bold text-slate-900">
                    Rp {selectedProduct.selling_price_estimate.toLocaleString('id-ID')}
                  </span>
                </div>
                <div className="text-xs text-slate-600 flex justify-between border-t border-slate-200/60 pt-2 font-mono">
                  <span>Tujuan:</span>
                  <span className="font-bold text-slate-900">{detection.displayFormattedNumber || 'Belum diisi'}</span>
                </div>
              </div>
            ) : (
              <div className="p-4 bg-slate-50 rounded-xl border border-dashed border-slate-200 text-center text-xs text-slate-400">
                Silakan pilih nominal pulsa atau paket data di sebelah kiri.
              </div>
            )}

            {/* Promo Code Input */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-rose-600" />
                <span>Punya Kode Promo / Voucher?</span>
              </label>
              {appliedPromoCode ? (
                <div className="flex items-center justify-between p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-semibold text-emerald-800">
                  <div className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>Promo Aktif: {appliedPromoCode}</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleRemovePromo}
                    className="text-xs text-rose-600 hover:text-rose-700 font-bold"
                  >
                    Hapus
                  </button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={promoCodeInput}
                    onChange={(e) => setPromoCodeInput(e.target.value.toUpperCase())}
                    placeholder="Misal: FLASH25 / HEMAT5K"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono uppercase focus:ring-1 focus:ring-rose-500 outline-hidden"
                  />
                  <button
                    type="button"
                    onClick={handleApplyPromo}
                    disabled={!promoCodeInput.trim() || !selectedProduct}
                    className="px-4 py-2 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition-colors"
                  >
                    Terapkan
                  </button>
                </div>
              )}
              {promoError && (
                <p className="text-[11px] text-amber-600 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3 shrink-0" />
                  <span>{promoError}</span>
                </p>
              )}
            </div>

            {/* Price Breakdown Calculation */}
            <div className="border-t border-slate-100 pt-3 space-y-2 text-xs text-slate-600">
              <div className="flex justify-between">
                <span>Harga Produk</span>
                <span className="font-semibold text-slate-900">
                  Rp {selectedProduct ? selectedProduct.selling_price_estimate.toLocaleString('id-ID') : '0'}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Biaya Layanan & Admin</span>
                <span className="font-semibold text-slate-900">Rp 0 (Gratis)</span>
              </div>
              {promoDiscount > 0 && (
                <div className="flex justify-between text-emerald-600 font-semibold">
                  <span>Potongan Diskon Promo</span>
                  <span>-Rp {promoDiscount.toLocaleString('id-ID')}</span>
                </div>
              )}
              {estimatedCashback > 0 && (
                <div className="flex justify-between text-amber-600 font-semibold bg-amber-50 p-2 rounded-lg">
                  <span className="flex items-center gap-1">
                    <Gift className="w-3.5 h-3.5" />
                    <span>Cashback Saldo Dompet</span>
                  </span>
                  <span>+Rp {estimatedCashback.toLocaleString('id-ID')}</span>
                </div>
              )}

              <div className="border-t border-slate-200 pt-2 flex justify-between items-baseline text-slate-900">
                <span className="text-sm font-bold">Total Pembayaran</span>
                <span className="text-lg font-extrabold text-rose-600">
                  Rp {finalPrice.toLocaleString('id-ID')}
                </span>
              </div>
            </div>

            {/* Error Banner */}
            {errorMessage && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Checkout Action Button */}
            <button
              type="button"
              disabled={
                !selectedProduct ||
                !detection.isValid ||
                walletBalance < finalPrice ||
                isProcessing
              }
              onClick={() => {
                setPinError(null);
                setIsPinModalOpen(true);
              }}
              className="w-full py-3.5 bg-rose-600 hover:bg-rose-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold text-sm rounded-xl shadow-xs transition-all flex items-center justify-center gap-2"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>
                {walletBalance < finalPrice && selectedProduct
                  ? 'Saldo Dompet Tidak Cukup'
                  : 'Beli Sekarang'}
              </span>
            </button>

            <div className="text-center text-[11px] text-slate-400 flex items-center justify-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>Transaksi Aman & Terenkripsi Double-Entry Ledger</span>
            </div>
          </div>
        </div>
      </div>

      {/* Manual Operator Selection Modal */}
      {isManualOperatorModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">Pilih Operator Seluler</h3>
              <button
                type="button"
                onClick={() => setIsManualOperatorModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 font-bold"
              >
                ✕
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {operators.map((op) => (
                <button
                  key={op.id}
                  type="button"
                  onClick={() => {
                    setManualOperatorId(op.id);
                    setIsManualOperatorModalOpen(false);
                    setSelectedProduct(null);
                  }}
                  className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 hover:border-rose-500 hover:bg-rose-50/30 transition-all text-left"
                >
                  <span
                    className="w-3 h-3 rounded-full shrink-0"
                    style={{ backgroundColor: op.brand_color }}
                  />
                  <div>
                    <div className="text-xs font-bold text-slate-900">{op.name}</div>
                    <div className="text-[10px] text-slate-400">{op.code}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Manage Favorites Modal */}
      {isFavoriteModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-5 shadow-xl">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Star className="w-4 h-4 text-rose-600" />
                <span>Daftar Nomor Favorit</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsFavoriteModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 font-bold"
              >
                ✕
              </button>
            </div>

            {/* Add Favorite Form */}
            <form onSubmit={handleAddFavoriteSubmit} className="space-y-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
              <span className="text-xs font-bold text-slate-700">Tambah Nomor Favorit Baru</span>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <input
                  type="text"
                  placeholder="Label (Misal: Ibu, Kantor)"
                  value={newFavLabel}
                  onChange={(e) => setNewFavLabel(e.target.value)}
                  className="px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs"
                  required
                />
                <input
                  type="tel"
                  placeholder="Nomor HP (08xx)"
                  value={newFavPhone}
                  onChange={(e) => setNewFavPhone(e.target.value)}
                  className="px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-mono"
                  required
                />
              </div>
              <button
                type="submit"
                className="w-full py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-bold transition-colors"
              >
                + Simpan ke Favorit
              </button>
            </form>

            {/* Favorite List */}
            <div className="max-h-60 overflow-y-auto space-y-2">
              {favorites.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-4">Belum ada nomor favorit tersimpan.</p>
              ) : (
                favorites.map((fav) => (
                  <div
                    key={fav.id}
                    className="flex items-center justify-between p-3 bg-white border border-slate-200 rounded-xl"
                  >
                    <div>
                      <div className="text-xs font-bold text-slate-900">{fav.label}</div>
                      <div className="text-xs font-mono text-slate-500">{fav.phone_number}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          handleSelectQuickNumber(fav.phone_number, fav.operator_id);
                          setIsFavoriteModalOpen(false);
                        }}
                        className="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-lg text-xs font-semibold"
                      >
                        Gunakan
                      </button>
                      <button
                        type="button"
                        onClick={(e) => handleDeleteFavorite(fav.id, e)}
                        className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* PIN Security Confirmation Modal */}
      {isPinModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 space-y-4 shadow-xl">
            <div className="text-center space-y-1">
              <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto mb-2">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900">Konfirmasi Transaksi PIN</h3>
              <p className="text-xs text-slate-500">
                Masukkan PIN transaksi Anda untuk mengonfirmasi pembayaran sebesar{' '}
                <span className="font-bold text-slate-900">Rp {finalPrice.toLocaleString('id-ID')}</span>
              </p>
            </div>

            <div className="space-y-2">
              <input
                type="password"
                maxLength={6}
                value={pinInput}
                onChange={(e) => {
                  setPinInput(e.target.value);
                  setPinError(null);
                }}
                placeholder="******"
                className="w-full text-center tracking-[1em] text-lg font-mono py-3 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-rose-500 outline-hidden font-bold"
                autoFocus
              />
              {pinError && (
                <p className="text-xs text-red-600 text-center font-medium">{pinError}</p>
              )}
              <p className="text-[11px] text-slate-400 text-center">PIN Default Demo: 123456</p>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsPinModalOpen(false)}
                className="py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmPurchase}
                className="py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold shadow-xs"
              >
                Konfirmasi
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Processing Animation Modal */}
      {isProcessing && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-8 text-center space-y-4 shadow-2xl">
            <div className="w-16 h-16 rounded-full border-4 border-rose-200 border-t-rose-600 animate-spin mx-auto" />
            <h4 className="text-base font-bold text-slate-900">Memproses Transaksi Seluler...</h4>
            <p className="text-xs text-slate-500">
              Menghubungkan ke gateway operator dan memvalidasi debit saldo double-entry ledger secara aman.
            </p>
          </div>
        </div>
      )}

      {/* Purchase Success & Digital Receipt Modal */}
      {purchaseResult && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-5 shadow-2xl border border-slate-200 my-8">
            <div className="text-center space-y-1">
              <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto mb-2">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <span className="text-xs font-bold text-emerald-600 uppercase tracking-wider">
                Transaksi Berhasil Diproses
              </span>
              <h3 className="text-lg font-bold text-slate-900">Struk Pembelian Digital</h3>
            </div>

            {/* Printable Digital Receipt Card */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3 text-xs">
              <div className="flex justify-between border-b border-slate-200 pb-2">
                <span className="text-slate-500">No. Struk Resmi</span>
                <span className="font-mono font-bold text-slate-900">{purchaseResult.receipt_number}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Nomor Tujuan</span>
                <span className="font-mono font-bold text-slate-900">{purchaseResult.masked_phone_number}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Operator & Produk</span>
                <span className="font-bold text-slate-900">{purchaseResult.product_name}</span>
              </div>
              {purchaseResult.serial_number && (
                <div className="flex justify-between items-center bg-white p-2 rounded-lg border border-slate-200">
                  <span className="text-slate-500 font-semibold">Serial Number (SN):</span>
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono font-bold text-rose-600">{purchaseResult.serial_number}</span>
                    <button
                      onClick={() => copyToClipboard(purchaseResult.serial_number!, 'SN')}
                      title="Salin SN"
                      className="p-1 hover:bg-slate-100 rounded text-slate-400"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}
              {copiedText && (
                <p className="text-[10px] text-emerald-600 text-right font-medium">✓ {copiedText} berhasil disalin</p>
              )}
              <div className="flex justify-between">
                <span className="text-slate-500">Total Pembayaran</span>
                <span className="font-extrabold text-slate-900">
                  Rp {purchaseResult.price_breakdown.total_paid.toLocaleString('id-ID')}
                </span>
              </div>
              {purchaseResult.price_breakdown.cashback_earned > 0 && (
                <div className="flex justify-between text-amber-600 font-bold bg-amber-50 p-1.5 rounded">
                  <span>Cashback Dikreditkan</span>
                  <span>+Rp {purchaseResult.price_breakdown.cashback_earned.toLocaleString('id-ID')}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-slate-200 pt-2 text-[11px] text-slate-400">
                <span>Waktu Transaksi</span>
                <span>{new Date(purchaseResult.completed_at).toLocaleString('id-ID')}</span>
              </div>
            </div>

            {/* Actions: Beli Lagi & Selesai */}
            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setPurchaseResult(null);
                  setSelectedProduct(null);
                  handleRemovePromo();
                }}
                className="py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold"
              >
                Tutup Struk
              </button>
              <button
                type="button"
                onClick={() => {
                  setPurchaseResult(null);
                  // Keeps number, allows picking another package
                }}
                className="py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold shadow-xs flex items-center justify-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Beli Lagi</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
