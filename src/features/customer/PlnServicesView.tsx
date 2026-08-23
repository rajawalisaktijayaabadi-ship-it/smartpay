import React, { useState, useEffect } from 'react';
import {
  Zap,
  Receipt,
  Sparkles,
  Copy,
  CheckCircle,
  AlertCircle,
  Eye,
  EyeOff,
  Share2,
  Download,
  Printer,
  ShieldCheck,
  RefreshCw,
  Plus,
  Trash2,
  Star,
  Clock,
  ArrowRight,
  ChevronRight,
  Info,
  TrendingUp,
  TrendingDown,
  Building,
  Home,
  FileText,
  Lock,
} from 'lucide-react';
import {
  PLNPrepaidInquiryResponse,
  PLNPostpaidInquiryResponse,
  FavoritePLNAccount,
  RecentPLNAccount,
  PLNAiEnergyInsight,
} from '../../types/pln';
import { PPOBPurchaseResponse, PPOBReceiptEntity } from '../../types/ppob';
import { PLNMeterValidationService } from '../../services/ppob/pln-validation.service';
import { PLNPrepaidInquiryService } from '../../services/ppob/pln-prepaid-inquiry.service';
import { PLNPostpaidInquiryService } from '../../services/ppob/pln-postpaid-inquiry.service';
import { PLNPurchaseService } from '../../services/ppob/pln-purchase.service';
import { PLNFavoriteService } from '../../services/ppob/pln-favorite.service';
import { PLNRecentService } from '../../services/ppob/pln-recent.service';
import { PPOBProductService } from '../../services/ppob/product.service';
import { PPOBReceiptService } from '../../services/ppob/receipt.service';
import { PLNAIAssistantService } from '../../services/ppob/pln-ai-assistant.service';
import { walletService } from '../../services/wallet/wallet.service';
import { MobilePromoEngine } from '../../services/ppob/mobile-promo.service';
import { MobileProductType } from '../../types/mobile';
import { useAuth } from '../../context/AuthContext';

export const PlnServicesView: React.FC = () => {
  const { user } = useAuth();
  const userId = user?.id || 'usr_customer_1';

  // Active Tab
  const [activeTab, setActiveTab] = useState<'PREPAID' | 'POSTPAID' | 'FAVORITES' | 'AI_INSIGHTS' | 'HISTORY'>('PREPAID');

  // Wallet Balance
  const [balance, setBalance] = useState<number>(0);

  // PREPAID STATE
  const [prepaidMeterInput, setPrepaidMeterInput] = useState<string>('14234567890');
  const [prepaidValidation, setPrepaidValidation] = useState<{ isValid: boolean; error?: string }>({ isValid: true });
  const [prepaidInquiry, setPrepaidInquiry] = useState<PLNPrepaidInquiryResponse | null>(null);
  const [selectedPrepaidSku, setSelectedPrepaidSku] = useState<string>('PLN_TOKEN_50000');
  const [isInquiringPrepaid, setIsInquiringPrepaid] = useState<boolean>(false);
  const [promoCodeInput, setPromoCodeInput] = useState<string>('');
  const [appliedDiscount, setAppliedDiscount] = useState<number>(0);
  const [promoMessage, setPromoMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // POSTPAID STATE
  const [postpaidIdpelInput, setPostpaidIdpelInput] = useState<string>('542109876543');
  const [postpaidValidation, setPostpaidValidation] = useState<{ isValid: boolean; error?: string }>({ isValid: true });
  const [postpaidInquiry, setPostpaidInquiry] = useState<PLNPostpaidInquiryResponse | null>(null);
  const [isInquiringPostpaid, setIsInquiringPostpaid] = useState<boolean>(false);

  // PIN & CHECKOUT MODAL
  const [isPinModalOpen, setIsPinModalOpen] = useState<boolean>(false);
  const [pinInput, setPinInput] = useState<string>('');
  const [isProcessingPurchase, setIsProcessingPurchase] = useState<boolean>(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  // SUCCESS / RESULT MODAL
  const [purchaseResult, setPurchaseResult] = useState<PPOBPurchaseResponse | null>(null);
  const [isTokenMasked, setIsTokenMasked] = useState<boolean>(false);
  const [copyToast, setCopyToast] = useState<string | null>(null);

  // RECEIPT MODAL
  const [viewingReceipt, setViewingReceipt] = useState<PPOBReceiptEntity | null>(null);

  // FAVORITES & RECENTS
  const [favorites, setFavorites] = useState<FavoritePLNAccount[]>([]);
  const [recents, setRecents] = useState<RecentPLNAccount[]>([]);
  const [newFavModal, setNewFavModal] = useState<boolean>(false);
  const [newFavLabel, setNewFavLabel] = useState<string>('');
  const [newFavNumber, setNewFavNumber] = useState<string>('');
  const [newFavType, setNewFavType] = useState<'PREPAID' | 'POSTPAID'>('PREPAID');

  // AI INSIGHTS
  const [aiInsight, setAiInsight] = useState<PLNAiEnergyInsight | null>(null);

  // HISTORY
  const [historyList, setHistoryList] = useState<PPOBReceiptEntity[]>([]);

  // Available Token Products from Catalog
  const tokenProducts = PPOBProductService.getProducts().filter(
    (p) => p.category_id === 'cat_pln' && p.product_type === 'PREPAID' && p.status === 'ACTIVE'
  );

  const selectedProduct = tokenProducts.find((p) => p.sku === selectedPrepaidSku) || tokenProducts[1] || tokenProducts[0];

  useEffect(() => {
    loadUserData();
  }, [userId]);

  const loadUserData = async () => {
    try {
      const w = await walletService.getWallet(userId);
      setBalance(w?.availableBalance ?? w?.balance ?? 500000);
      setFavorites(PLNFavoriteService.getFavorites(userId));
      setRecents(PLNRecentService.getRecents(userId));

      const receipts = PPOBReceiptService.getReceiptsByCustomer(userId).filter(
        (r) => r.sku.startsWith('PLN_') || r.metadata?.serviceType?.startsWith('PLN')
      );
      setHistoryList(receipts);

      // AI Analysis
      const insight = PLNAIAssistantService.analyzeEnergyProfile({
        tariffClass: 'R1',
        power: '1300 VA',
        recentBills: [
          { amount: 185000, usageKwh: 135, period: 'Agustus 2026' },
          { amount: 165000, usageKwh: 120, period: 'Juli 2026' },
        ],
      });
      setAiInsight(insight);
    } catch {
      // Ignored
    }
  };

  // Trigger Prepaid Meter Inquiry
  const handlePrepaidInquiry = async () => {
    const val = PLNMeterValidationService.validatePrepaidMeter(prepaidMeterInput);
    setPrepaidValidation({ isValid: val.isValid, error: val.error });
    if (!val.isValid) return;

    setIsInquiringPrepaid(true);
    setCheckoutError(null);
    try {
      const inq = await PLNPrepaidInquiryService.executeInquiry({
        meterNumber: val.normalizedNumber,
        userId,
      });
      setPrepaidInquiry(inq);
    } catch (err: any) {
      setCheckoutError(err.message || 'Gagal memeriksa nomor meter.');
      setPrepaidInquiry(null);
    } finally {
      setIsInquiringPrepaid(false);
    }
  };

  // Trigger Postpaid IDPEL Inquiry
  const handlePostpaidInquiry = async () => {
    const val = PLNMeterValidationService.validatePostpaidCustomerNumber(postpaidIdpelInput);
    setPostpaidValidation({ isValid: val.isValid, error: val.error });
    if (!val.isValid) return;

    setIsInquiringPostpaid(true);
    setCheckoutError(null);
    try {
      const inq = await PLNPostpaidInquiryService.executeInquiry({
        customerNumber: val.normalizedNumber,
        userId,
      });
      setPostpaidInquiry(inq);
    } catch (err: any) {
      setCheckoutError(err.message || 'Gagal mengecek tagihan listrik.');
      setPostpaidInquiry(null);
    } finally {
      setIsInquiringPostpaid(false);
    }
  };

  // Apply Promo
  const handleApplyPromo = () => {
    if (!promoCodeInput.trim()) {
      setPromoMessage({ type: 'error', text: 'Masukkan kode promo.' });
      return;
    }
    const res = MobilePromoEngine.validateAndApplyPromo({
      code: promoCodeInput.trim(),
      userId,
      productSku: selectedProduct?.sku || 'PLN_TOKEN_50000',
      productType: MobileProductType.PULSA,
      baseAmount: selectedProduct?.denomination || 50000,
    });
    if (res.isValid) {
      setAppliedDiscount(res.discountAmount);
      setPromoMessage({
        type: 'success',
        text: `Promo '${promoCodeInput.trim().toUpperCase()}' berhasil digunakan! Hemat Rp ${res.discountAmount.toLocaleString('id-ID')}`,
      });
    } else {
      setAppliedDiscount(0);
      setPromoMessage({ type: 'error', text: res.rejectionReason || 'Kode promo tidak valid atau tidak dapat digunakan.' });
    }
  };

  // Handle Checkout Confirmation
  const handleConfirmPurchase = async () => {
    if (pinInput.length !== 6) {
      setCheckoutError('Masukkan 6 digit PIN transaksi Anda.');
      return;
    }

    setIsProcessingPurchase(true);
    setCheckoutError(null);

    try {
      if (activeTab === 'PREPAID') {
        const res = await PLNPurchaseService.executePrepaidPurchase({
          meterNumber: prepaidMeterInput,
          productSku: selectedProduct.sku,
          userId,
          idempotencyKey: `IDEM-PRE-${Date.now()}`,
          inquiryId: prepaidInquiry?.inquiryId,
          promoCode: appliedDiscount > 0 ? promoCodeInput : undefined,
          pin: pinInput,
        });
        setPurchaseResult(res);
      } else {
        if (!postpaidInquiry) throw new Error('Sesi tagihan tidak valid.');
        const res = await PLNPurchaseService.executePostpaidPayment({
          customerNumber: postpaidIdpelInput,
          inquiryId: postpaidInquiry.inquiryId,
          userId,
          idempotencyKey: `IDEM-POST-${Date.now()}`,
          expectedTotalAmount: postpaidInquiry.totalAmount,
          pin: pinInput,
        });
        setPurchaseResult(res);
      }

      setIsPinModalOpen(false);
      setPinInput('');
      loadUserData();
    } catch (err: any) {
      setCheckoutError(err.message || 'Transaksi gagal diproses.');
    } finally {
      setIsProcessingPurchase(false);
    }
  };

  // Copy Token Helper
  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopyToast(`✓ ${label} berhasil disalin`);
    setTimeout(() => setCopyToast(null), 3000);
  };

  // Add Favorite Helper
  const handleSaveFavorite = () => {
    if (!newFavLabel.trim() || !newFavNumber.trim()) return;
    try {
      PLNFavoriteService.addFavorite({
        userId,
        label: newFavLabel,
        customerNumber: newFavNumber,
        meterNumber: newFavNumber,
        accountType: newFavType,
      });
      setNewFavModal(false);
      setNewFavLabel('');
      setNewFavNumber('');
      loadUserData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Toast Notification */}
      {copyToast && (
        <div className="fixed top-6 right-6 z-50 bg-slate-900 text-white dark:bg-emerald-600 px-5 py-3 rounded-xl shadow-xl flex items-center gap-3 border border-slate-700 animate-in fade-in slide-in-from-top-4">
          <CheckCircle className="w-5 h-5 text-emerald-400" />
          <span className="font-medium text-sm">{copyToast}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="bg-gradient-to-r from-amber-500 via-amber-600 to-yellow-600 rounded-3xl p-6 sm:p-8 text-white shadow-lg relative overflow-hidden">
        <div className="absolute right-0 top-0 translate-x-10 -translate-y-10 w-64 h-64 bg-white/10 rounded-full blur-2xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/20 backdrop-blur-md rounded-full text-xs font-semibold tracking-wide">
              <Zap className="w-3.5 h-3.5 fill-white" />
              PLN RESMI • HOST-TO-HOST REAL-TIME
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Listrik PLN Prabayar & Pascabayar</h1>
            <p className="text-amber-100 text-sm sm:text-base max-w-xl">
              Beli token listrik stroom instan 24 jam dan bayar tagihan bulanan PLN tanpa antre dengan tarif resmi pemerintah.
            </p>
          </div>

          {/* Wallet Balance Card */}
          <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-4 min-w-[220px] space-y-1">
            <div className="text-xs text-amber-100">Saldo Dompet SmartPay</div>
            <div className="text-2xl font-black tracking-tight">Rp {balance.toLocaleString('id-ID')}</div>
            <div className="flex items-center gap-1.5 text-xs text-emerald-300 font-medium">
              <ShieldCheck className="w-4 h-4" /> Double-Entry Ledger Protected
            </div>
          </div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
        <button
          onClick={() => {
            setActiveTab('PREPAID');
            setCheckoutError(null);
          }}
          className={`flex items-center gap-2 px-5 py-3 rounded-xl font-medium text-sm transition-all cursor-pointer ${
            activeTab === 'PREPAID'
              ? 'bg-amber-600 text-white shadow-md'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Zap className="w-4 h-4" /> Token Listrik (Prabayar)
        </button>

        <button
          onClick={() => {
            setActiveTab('POSTPAID');
            setCheckoutError(null);
          }}
          className={`flex items-center gap-2 px-5 py-3 rounded-xl font-medium text-sm transition-all cursor-pointer ${
            activeTab === 'POSTPAID'
              ? 'bg-amber-600 text-white shadow-md'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Receipt className="w-4 h-4" /> Tagihan Listrik (Pascabayar)
        </button>

        <button
          onClick={() => setActiveTab('FAVORITES')}
          className={`flex items-center gap-2 px-5 py-3 rounded-xl font-medium text-sm transition-all cursor-pointer ${
            activeTab === 'FAVORITES'
              ? 'bg-amber-600 text-white shadow-md'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Star className="w-4 h-4" /> Akun Tersimpan ({favorites.length})
        </button>

        <button
          onClick={() => setActiveTab('AI_INSIGHTS')}
          className={`flex items-center gap-2 px-5 py-3 rounded-xl font-medium text-sm transition-all cursor-pointer ${
            activeTab === 'AI_INSIGHTS'
              ? 'bg-indigo-600 text-white shadow-md'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Sparkles className="w-4 h-4" /> Analisis Energi AI
        </button>

        <button
          onClick={() => setActiveTab('HISTORY')}
          className={`flex items-center gap-2 px-5 py-3 rounded-xl font-medium text-sm transition-all cursor-pointer ${
            activeTab === 'HISTORY'
              ? 'bg-amber-600 text-white shadow-md'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Clock className="w-4 h-4" /> Riwayat Transaksi
        </button>
      </div>

      {/* TAB 1: TOKEN PRABAYAR */}
      {activeTab === 'PREPAID' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left: Input & Nominal Selection */}
          <div className="lg:col-span-7 space-y-6">
            {/* Meter Number Box */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-4">
              <div className="flex justify-between items-center">
                <label className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                  Nomor Meter / ID Pelanggan PLN
                </label>
                {favorites.filter((f) => f.account_type === 'PREPAID').length > 0 && (
                  <span className="text-xs text-amber-600 dark:text-amber-400 font-medium">Pilih dari Tersimpan</span>
                )}
              </div>

              {/* Favorites Quick Chips */}
              {favorites.filter((f) => f.account_type === 'PREPAID').length > 0 && (
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {favorites
                    .filter((f) => f.account_type === 'PREPAID')
                    .map((fav) => (
                      <button
                        key={fav.id}
                        type="button"
                        onClick={() => {
                          setPrepaidMeterInput(fav.meter_number || fav.customer_number);
                          setPrepaidInquiry(null);
                        }}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60 rounded-full text-xs font-medium shrink-0 hover:bg-amber-100 transition-colors"
                      >
                        <Home className="w-3 h-3" /> {fav.label} ({fav.meter_number?.slice(-4)})
                      </button>
                    ))}
                </div>
              )}

              <div className="relative">
                <input
                  type="text"
                  value={prepaidMeterInput}
                  onChange={(e) => {
                    setPrepaidMeterInput(e.target.value);
                    setPrepaidInquiry(null);
                  }}
                  onBlur={handlePrepaidInquiry}
                  placeholder="Contoh: 14234567890 (11-12 digit)"
                  className="w-full text-lg font-mono font-medium tracking-wider px-4 py-3.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-2xl focus:ring-2 focus:ring-amber-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handlePrepaidInquiry}
                  disabled={isInquiringPrepaid}
                  className="absolute right-2 top-2 px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-semibold transition-all disabled:opacity-50"
                >
                  {isInquiringPrepaid ? 'Memeriksa...' : 'Cek Pelanggan'}
                </button>
              </div>

              {!prepaidValidation.isValid && (
                <div className="text-xs text-rose-500 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5" /> {prepaidValidation.error}
                </div>
              )}

              {/* Inquiry Result Card (Verified Customer Data) */}
              {prepaidInquiry && (
                <div className="bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 rounded-2xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-xs font-bold text-amber-800 dark:text-amber-400 uppercase tracking-wider">
                      <CheckCircle className="w-4 h-4 text-emerald-600" /> Data Pelanggan Terverifikasi
                    </div>
                    <span className="text-xs font-semibold bg-amber-200 dark:bg-amber-900 text-amber-900 dark:text-amber-200 px-2 py-0.5 rounded">
                      {prepaidInquiry.tariffClass} / {prepaidInquiry.power}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <div className="text-slate-500 dark:text-slate-400">Nama Pelanggan</div>
                      <div className="font-bold text-slate-800 dark:text-slate-100">{prepaidInquiry.customerName}</div>
                    </div>
                    <div>
                      <div className="text-slate-500 dark:text-slate-400">ID Pelanggan (IDPEL)</div>
                      <div className="font-mono font-bold text-slate-800 dark:text-slate-100">{prepaidInquiry.customerNumber}</div>
                    </div>
                    <div>
                      <div className="text-slate-500 dark:text-slate-400">No. Meter</div>
                      <div className="font-mono font-bold text-slate-800 dark:text-slate-100">{prepaidInquiry.meterNumber}</div>
                    </div>
                    <div>
                      <div className="text-slate-500 dark:text-slate-400">Est. kWh (100K)</div>
                      <div className="font-bold text-emerald-600 dark:text-emerald-400">~{prepaidInquiry.kwhEstimate} kWh</div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Token Nominal Selection Grid */}
            <div className="space-y-3">
              <label className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                Pilih Nominal Token Listrik
              </label>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {tokenProducts.map((prod) => {
                  const isSelected = prod.sku === selectedPrepaidSku;
                  const denom = prod.denomination || 0;
                  const adminFee = 2500;
                  const totalPrice = denom + adminFee;

                  return (
                    <div
                      key={prod.sku}
                      onClick={() => setSelectedPrepaidSku(prod.sku)}
                      className={`p-4 rounded-2xl border transition-all cursor-pointer relative ${
                        isSelected
                          ? 'border-amber-500 bg-amber-50/50 dark:bg-amber-950/30 ring-2 ring-amber-500/20 shadow-sm'
                          : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex justify-between items-start">
                        <div className="text-base font-bold text-slate-900 dark:text-white">
                          Rp {denom.toLocaleString('id-ID')}
                        </div>
                        {isSelected && <CheckCircle className="w-4 h-4 text-amber-600 shrink-0" />}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                        Harga: Rp {totalPrice.toLocaleString('id-ID')}
                      </div>
                      <div className="mt-2 inline-block px-2 py-0.5 bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 text-[10px] font-semibold rounded">
                        Cashback Rp 500
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Promo Code Input */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-2">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-500" /> Punya Kode Promo?
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={promoCodeInput}
                  onChange={(e) => setPromoCodeInput(e.target.value.toUpperCase())}
                  placeholder="Contoh: HEMATPLN"
                  className="flex-1 px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-none uppercase font-mono"
                />
                <button
                  type="button"
                  onClick={handleApplyPromo}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-900 dark:bg-slate-700 text-white rounded-xl text-xs font-semibold"
                >
                  Terapkan
                </button>
              </div>
              {promoMessage && (
                <div
                  className={`text-xs ${
                    promoMessage.type === 'success' ? 'text-emerald-600' : 'text-rose-500'
                  }`}
                >
                  {promoMessage.text}
                </div>
              )}
            </div>
          </div>

          {/* Right: Checkout & Price Summary Card */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-6 sticky top-6">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-3">
                Ringkasan Pembelian
              </h2>

              <div className="space-y-3 text-sm">
                <div className="flex justify-between text-slate-600 dark:text-slate-400">
                  <span>Nominal Token</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    Rp {(selectedProduct?.denomination || 50000).toLocaleString('id-ID')}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600 dark:text-slate-400">
                  <span>Biaya Admin</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">Rp 2.500</span>
                </div>

                {appliedDiscount > 0 && (
                  <div className="flex justify-between text-emerald-600 font-medium">
                    <span>Diskon Promo</span>
                    <span>- Rp {appliedDiscount.toLocaleString('id-ID')}</span>
                  </div>
                )}

                <div className="border-t border-dashed border-slate-200 dark:border-slate-700 pt-3 flex justify-between items-center text-base font-bold text-slate-900 dark:text-white">
                  <span>Total Pembayaran</span>
                  <span className="text-xl text-amber-600 dark:text-amber-400">
                    Rp {((selectedProduct?.denomination || 50000) + 2500 - appliedDiscount).toLocaleString('id-ID')}
                  </span>
                </div>
              </div>

              {checkoutError && (
                <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 rounded-xl text-xs text-rose-600 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{checkoutError}</span>
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  if (!prepaidInquiry) {
                    handlePrepaidInquiry();
                  }
                  setIsPinModalOpen(true);
                }}
                disabled={!prepaidValidation.isValid || (selectedProduct?.denomination || 50000) + 2500 > balance}
                className="w-full py-4 bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white rounded-2xl font-bold text-base shadow-lg shadow-amber-600/20 transition-all cursor-pointer active:scale-98"
              >
                {(selectedProduct?.denomination || 50000) + 2500 > balance ? 'Saldo Tidak Cukup' : 'Lanjutkan Pembayaran'}
              </button>

              <div className="text-center text-xs text-slate-400 space-y-1">
                <p>🔒 Dilindungi oleh SmartPay PIN & Double-Entry Ledger</p>
                <p>Token stroom 20-digit akan langsung muncul setelah sukses</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: TAGIHAN PASCABAYAR */}
      {activeTab === 'POSTPAID' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 space-y-6">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-4">
              <div className="flex justify-between items-center">
                <label className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                  ID Pelanggan PLN (IDPEL)
                </label>
                {favorites.filter((f) => f.account_type === 'POSTPAID').length > 0 && (
                  <span className="text-xs text-amber-600 font-medium">Pilih dari Tersimpan</span>
                )}
              </div>

              {favorites.filter((f) => f.account_type === 'POSTPAID').length > 0 && (
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {favorites
                    .filter((f) => f.account_type === 'POSTPAID')
                    .map((fav) => (
                      <button
                        key={fav.id}
                        type="button"
                        onClick={() => {
                          setPostpaidIdpelInput(fav.customer_number);
                          setPostpaidInquiry(null);
                        }}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200 rounded-full text-xs font-medium shrink-0 hover:bg-amber-100"
                      >
                        <Building className="w-3 h-3" /> {fav.label} ({fav.customer_number.slice(-4)})
                      </button>
                    ))}
                </div>
              )}

              <div className="relative">
                <input
                  type="text"
                  value={postpaidIdpelInput}
                  onChange={(e) => {
                    setPostpaidIdpelInput(e.target.value);
                    setPostpaidInquiry(null);
                  }}
                  placeholder="Contoh: 542109876543 (12 digit)"
                  className="w-full text-lg font-mono font-medium tracking-wider px-4 py-3.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-2xl focus:ring-2 focus:ring-amber-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handlePostpaidInquiry}
                  disabled={isInquiringPostpaid}
                  className="absolute right-2 top-2 px-5 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold transition-all disabled:opacity-50"
                >
                  {isInquiringPostpaid ? 'Memeriksa Tagihan...' : 'Cek Tagihan'}
                </button>
              </div>

              {!postpaidValidation.isValid && (
                <div className="text-xs text-rose-500 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5" /> {postpaidValidation.error}
                </div>
              )}
            </div>

            {/* Bill Details Breakdown Card */}
            {postpaidInquiry && (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-5">
                <div className="flex justify-between items-start border-b border-slate-100 dark:border-slate-800 pb-4">
                  <div>
                    <span className="px-2.5 py-1 bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 text-xs font-bold rounded-lg">
                      TAGIHAN LISTRIK DITEMUKAN
                    </span>
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white mt-2">
                      {postpaidInquiry.customerName}
                    </h3>
                    <p className="text-xs text-slate-500 font-mono">IDPEL: {postpaidInquiry.customerNumber}</p>
                  </div>
                  <div className="text-right">
                    <span className="text-xs text-slate-400">Tarif / Daya</span>
                    <div className="font-bold text-slate-800 dark:text-slate-100">
                      {postpaidInquiry.tariffClass} / {postpaidInquiry.power}
                    </div>
                    <span className="text-[11px] text-slate-400">Stand: {postpaidInquiry.standMeter}</span>
                  </div>
                </div>

                {/* Multi-Billing Periods Table */}
                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider">
                    Rincian Periode Tagihan ({postpaidInquiry.billingPeriods.length} Bulan)
                  </h4>
                  <div className="border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden text-xs">
                    <table className="w-full text-left">
                      <thead className="bg-slate-50 dark:bg-slate-800 text-slate-500">
                        <tr>
                          <th className="p-3">Periode</th>
                          <th className="p-3">Pemakaian</th>
                          <th className="p-3">Denda</th>
                          <th className="p-3 text-right">Nominal</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {postpaidInquiry.billingPeriods.map((period, idx) => (
                          <tr key={idx} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/50">
                            <td className="p-3 font-semibold text-slate-800 dark:text-slate-200">
                              {period.billing_period}
                            </td>
                            <td className="p-3 text-slate-500">{period.usage_kwh || 140} kWh</td>
                            <td className="p-3 text-rose-500">
                              {period.penalty > 0 ? `Rp ${period.penalty.toLocaleString('id-ID')}` : '-'}
                            </td>
                            <td className="p-3 text-right font-bold text-slate-900 dark:text-white">
                              Rp {period.amount.toLocaleString('id-ID')}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Right: Postpaid Payment Action */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-6 sticky top-6">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-3">
                Ringkasan Tagihan
              </h2>

              {postpaidInquiry ? (
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between text-slate-600 dark:text-slate-400">
                    <span>Jumlah Tagihan PLN</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      Rp {postpaidInquiry.billAmount.toLocaleString('id-ID')}
                    </span>
                  </div>

                  {postpaidInquiry.penalty > 0 && (
                    <div className="flex justify-between text-rose-600">
                      <span>Denda Keterlambatan</span>
                      <span className="font-semibold">+ Rp {postpaidInquiry.penalty.toLocaleString('id-ID')}</span>
                    </div>
                  )}

                  <div className="flex justify-between text-slate-600 dark:text-slate-400">
                    <span>Biaya Admin Loket</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      Rp {postpaidInquiry.adminFee.toLocaleString('id-ID')}
                    </span>
                  </div>

                  <div className="border-t border-dashed border-slate-200 dark:border-slate-700 pt-3 flex justify-between items-center text-base font-bold text-slate-900 dark:text-white">
                    <span>Total Bayar</span>
                    <span className="text-xl text-amber-600 dark:text-amber-400">
                      Rp {postpaidInquiry.totalAmount.toLocaleString('id-ID')}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setIsPinModalOpen(true)}
                    disabled={postpaidInquiry.totalAmount > balance}
                    className="w-full py-4 bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white rounded-2xl font-bold text-base shadow-lg shadow-amber-600/20 transition-all cursor-pointer mt-4"
                  >
                    {postpaidInquiry.totalAmount > balance ? 'Saldo Tidak Cukup' : 'Bayar Tagihan Sekarang'}
                  </button>
                </div>
              ) : (
                <div className="text-center py-10 text-slate-400 space-y-2">
                  <FileText className="w-10 h-10 mx-auto stroke-1" />
                  <p className="text-sm">Masukkan ID Pelanggan dan klik "Cek Tagihan" untuk melihat rincian.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: FAVORITES MANAGEMENT */}
      {activeTab === 'FAVORITES' && (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Akun PLN Tersimpan</h2>
              <p className="text-xs text-slate-500">Kelola nomor meter dan IDPEL untuk kemudahan transaksi berikutnya.</p>
            </div>
            <button
              onClick={() => setNewFavModal(true)}
              className="flex items-center gap-2 px-4 py-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold shadow-sm"
            >
              <Plus className="w-4 h-4" /> Tambah Akun Baru
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {favorites.map((fav) => (
              <div
                key={fav.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3 relative group"
              >
                <div className="flex justify-between items-start">
                  <div className="flex items-center gap-2">
                    <span className="p-2 bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 rounded-xl">
                      {fav.account_type === 'PREPAID' ? <Zap className="w-4 h-4" /> : <Building className="w-4 h-4" />}
                    </span>
                    <div>
                      <h4 className="font-bold text-sm text-slate-900 dark:text-white">{fav.label}</h4>
                      <span className="text-[10px] font-semibold uppercase px-2 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-600 rounded">
                        {fav.account_type === 'PREPAID' ? 'Prabayar (Token)' : 'Pascabayar (Tagihan)'}
                      </span>
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      if (confirm(`Hapus ${fav.label} dari daftar favorit?`)) {
                        PLNFavoriteService.deleteFavorite(fav.id, userId);
                        loadUserData();
                      }
                    }}
                    className="text-slate-400 hover:text-rose-600 transition-colors p-1"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="font-mono text-base font-semibold text-slate-800 dark:text-slate-200">
                  {PLNMeterValidationService.formatForDisplay(fav.meter_number || fav.customer_number)}
                </div>

                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex gap-2">
                  <button
                    onClick={() => {
                      if (fav.account_type === 'PREPAID') {
                        setPrepaidMeterInput(fav.meter_number || fav.customer_number);
                        setActiveTab('PREPAID');
                      } else {
                        setPostpaidIdpelInput(fav.customer_number);
                        setActiveTab('POSTPAID');
                      }
                    }}
                    className="flex-1 py-2 bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 text-xs font-bold rounded-xl text-center"
                  >
                    Beli / Bayar Sekarang
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: AI ENERGY INSIGHTS */}
      {activeTab === 'AI_INSIGHTS' && aiInsight && (
        <div className="space-y-6">
          <div className="bg-gradient-to-br from-indigo-900 to-slate-900 rounded-3xl p-6 sm:p-8 text-white space-y-4">
            <div className="flex items-center gap-2 text-indigo-300 text-xs font-bold uppercase tracking-wider">
              <Sparkles className="w-4 h-4" /> Smart Energy Intelligence Assistant
            </div>
            <h2 className="text-2xl font-bold">Ringkasan Analisis Konsumsi Listrik</h2>
            <p className="text-slate-300 text-sm max-w-2xl">
              Sistem AI menganalisis riwayat transaksi dan beban daya listrik Anda secara terukur untuk memberikan saran penghematan biaya listrik optimal.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4">
              <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/10">
                <div className="text-xs text-indigo-200">Rata-rata Pemakaian</div>
                <div className="text-2xl font-bold">{aiInsight.averageMonthlyKwh} kWh / bulan</div>
              </div>
              <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/10">
                <div className="text-xs text-indigo-200">Estimasi Tagihan</div>
                <div className="text-2xl font-bold">Rp {aiInsight.estimatedMonthlyBill.toLocaleString('id-ID')}</div>
              </div>
              <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/10">
                <div className="text-xs text-indigo-200">Rekomendasi Token</div>
                <div className="text-2xl font-bold text-amber-300">
                  Rp {aiInsight.recommendedTokenNominal.toLocaleString('id-ID')}
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 space-y-4 shadow-sm">
              <h3 className="font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-amber-500" /> Tips Efisiensi & Hemat Listrik
              </h3>
              <ul className="space-y-3">
                {aiInsight.savingTips.map((tip, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-300">
                    <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 space-y-4 shadow-sm">
              <h3 className="font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-indigo-500" /> Deteksi Anomali Pemakaian
              </h3>
              {aiInsight.anomaliesDetected ? (
                <div className="p-4 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 rounded-2xl text-xs text-amber-800 dark:text-amber-300 space-y-2">
                  <div className="font-bold flex items-center gap-1.5">
                    <AlertCircle className="w-4 h-4 text-amber-600" /> Peringatan Kenaikan Daya
                  </div>
                  <p>{aiInsight.anomalyDescription}</p>
                </div>
              ) : (
                <div className="p-4 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 rounded-2xl text-xs text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Pola konsumsi listrik Anda stabil dalam batas wajar kapasitas daya terpasang.</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: TRANSACTION HISTORY */}
      {activeTab === 'HISTORY' && (
        <div className="space-y-4">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Riwayat Transaksi Listrik PLN</h2>

          {historyList.length === 0 ? (
            <div className="text-center py-12 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl text-slate-400 space-y-2">
              <Receipt className="w-10 h-10 mx-auto stroke-1" />
              <p className="text-sm">Belum ada riwayat transaksi PLN.</p>
            </div>
          ) : (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl overflow-hidden shadow-sm">
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {historyList.map((rec) => (
                  <div key={rec.id} className="p-5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 font-bold text-[10px] rounded">
                          {rec.product_name}
                        </span>
                        <span className="text-xs text-slate-400">{new Date(rec.issued_at).toLocaleString('id-ID')}</span>
                      </div>
                      <div className="font-mono text-sm font-semibold text-slate-800 dark:text-slate-200">
                        No: {rec.customer_reference} • Struk: {rec.receipt_number}
                      </div>
                      {rec.token && (
                        <div className="text-xs text-amber-600 font-mono font-bold">
                          Token: {rec.token}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
                      <div className="text-right">
                        <div className="font-bold text-base text-slate-900 dark:text-white">
                          Rp {rec.total_amount.toLocaleString('id-ID')}
                        </div>
                        <span className="text-[10px] font-semibold text-emerald-600 uppercase">SUKSES</span>
                      </div>

                      <button
                        onClick={() => setViewingReceipt(rec)}
                        className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold rounded-xl"
                      >
                        Lihat Struk
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* PIN CONFIRMATION MODAL */}
      {isPinModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-md w-full p-6 space-y-6 shadow-2xl animate-in zoom-in-95">
            <div className="text-center space-y-2">
              <div className="w-12 h-12 bg-amber-100 dark:bg-amber-950 text-amber-600 rounded-2xl mx-auto flex items-center justify-center">
                <Lock className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-slate-900 dark:text-white">Konfirmasi PIN Transaksi</h3>
              <p className="text-xs text-slate-500">
                Masukkan 6 digit PIN SmartPay Anda untuk mengotorisasi transaksi PLN ini.
              </p>
            </div>

            <div className="space-y-4">
              <input
                type="password"
                maxLength={6}
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ''))}
                placeholder="••••••"
                className="w-full text-center text-3xl font-mono tracking-widest py-3 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-2xl focus:ring-2 focus:ring-amber-500 focus:outline-none"
              />

              {checkoutError && (
                <div className="text-xs text-rose-500 text-center">{checkoutError}</div>
              )}

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setIsPinModalOpen(false);
                    setPinInput('');
                    setCheckoutError(null);
                  }}
                  className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl font-semibold text-sm"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleConfirmPurchase}
                  disabled={pinInput.length !== 6 || isProcessingPurchase}
                  className="flex-1 py-3 bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white rounded-xl font-bold text-sm shadow-md"
                >
                  {isProcessingPurchase ? 'Memproses...' : 'Otorisasi & Bayar'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PURCHASE SUCCESS MODAL */}
      {purchaseResult && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-lg w-full p-6 sm:p-8 space-y-6 shadow-2xl animate-in zoom-in-95">
            <div className="text-center space-y-2">
              <div className="w-14 h-14 bg-emerald-100 dark:bg-emerald-950 text-emerald-600 rounded-full mx-auto flex items-center justify-center">
                <CheckCircle className="w-8 h-8" />
              </div>
              <h3 className="text-2xl font-bold text-slate-900 dark:text-white">Pembelian Berhasil!</h3>
              <p className="text-xs text-slate-500">
                {purchaseResult.product.name} ke nomor {purchaseResult.customer.number} telah sukses diproses.
              </p>
            </div>

            {/* Token Display (If Prepaid) */}
            {purchaseResult.token && (
              <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-2xl p-5 text-center space-y-3">
                <div className="text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300 flex items-center justify-center gap-1.5">
                  <Zap className="w-4 h-4 fill-amber-500 text-amber-500" /> STROOM TOKEN PLN 20 DIGIT
                </div>
                <div className="font-mono text-xl sm:text-2xl font-black tracking-wider text-slate-900 dark:text-white select-all">
                  {isTokenMasked
                    ? '••••-••••-••••-••••-' + purchaseResult.token.slice(-4)
                    : purchaseResult.token}
                </div>
                <div className="flex justify-center gap-2">
                  <button
                    onClick={() => setIsTokenMasked(!isTokenMasked)}
                    className="flex items-center gap-1 px-3 py-1.5 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700"
                  >
                    {isTokenMasked ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    {isTokenMasked ? 'Tampilkan' : 'Sembunyikan'}
                  </button>

                  <button
                    onClick={() => copyToClipboard(purchaseResult.token!, 'Token PLN')}
                    className="flex items-center gap-1 px-4 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-bold shadow-sm"
                  >
                    <Copy className="w-3.5 h-3.5" /> Salin Token
                  </button>
                </div>
              </div>
            )}

            <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-2xl space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">No. Resi / Struk</span>
                <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                  {purchaseResult.receiptNumber}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Total Transaksi</span>
                <span className="font-bold text-slate-800 dark:text-slate-200">
                  Rp {purchaseResult.totalAmount.toLocaleString('id-ID')}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Provider Ref</span>
                <span className="font-mono text-slate-600 dark:text-slate-400">
                  {purchaseResult.providerReference}
                </span>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => {
                  const rec = PPOBReceiptService.getReceiptByNumber(purchaseResult.receiptNumber || '');
                  if (rec) setViewingReceipt(rec);
                }}
                className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 rounded-xl font-semibold text-xs flex items-center justify-center gap-2"
              >
                <Receipt className="w-4 h-4" /> Lihat Struk Digital
              </button>
              <button
                type="button"
                onClick={() => setPurchaseResult(null)}
                className="flex-1 py-3 bg-amber-600 hover:bg-amber-700 text-white rounded-xl font-bold text-xs"
              >
                Selesai
              </button>
            </div>
          </div>
        </div>
      )}

      {/* RECEIPT VIEW MODAL */}
      {viewingReceipt && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-md w-full p-6 space-y-6 shadow-2xl">
            <div className="text-center space-y-1 border-b border-slate-100 dark:border-slate-800 pb-4">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-600 uppercase">
                <Zap className="w-4 h-4 fill-amber-600" /> STRUK RESMI PEMBAYARAN PLN
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">SmartPay Payment Gateway</h3>
              <p className="text-[11px] text-slate-400">Bukti Pembayaran Rekening Listrik yang Sah</p>
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Nomor Struk</span>
                <span className="font-mono font-bold">{viewingReceipt.receipt_number}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Waktu Transaksi</span>
                <span>{new Date(viewingReceipt.issued_at).toLocaleString('id-ID')}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Produk</span>
                <span className="font-semibold">{viewingReceipt.product_name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">No. Meter / IDPEL</span>
                <span className="font-mono font-bold">
                  {PLNMeterValidationService.formatMasked(viewingReceipt.customer_reference)}
                </span>
              </div>

              {viewingReceipt.token && (
                <div className="p-3 bg-amber-50 dark:bg-amber-950/40 rounded-xl text-center font-mono font-bold text-base text-amber-900 dark:text-amber-200">
                  TOKEN: {viewingReceipt.token}
                </div>
              )}

              <div className="border-t border-slate-100 dark:border-slate-800 pt-3 space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-slate-500">Nominal / Tagihan</span>
                  <span>Rp {viewingReceipt.amount.toLocaleString('id-ID')}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Admin Bank</span>
                  <span>Rp {viewingReceipt.fee.toLocaleString('id-ID')}</span>
                </div>
                <div className="flex justify-between font-bold text-sm text-slate-900 dark:text-white pt-1">
                  <span>Total Pembayaran</span>
                  <span className="text-amber-600">Rp {viewingReceipt.total_amount.toLocaleString('id-ID')}</span>
                </div>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => copyToClipboard(viewingReceipt.token || viewingReceipt.receipt_number, 'Struk')}
                className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold rounded-xl flex items-center justify-center gap-1.5"
              >
                <Share2 className="w-3.5 h-3.5" /> Bagikan
              </button>
              <button
                onClick={() => setViewingReceipt(null)}
                className="flex-1 py-2.5 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-xl"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* NEW FAVORITE MODAL */}
      {newFavModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Simpan Akun PLN Baru</h3>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-slate-600">Label Akun</label>
                <input
                  type="text"
                  value={newFavLabel}
                  onChange={(e) => setNewFavLabel(e.target.value)}
                  placeholder="Contoh: 🏠 Rumah Utama, 🏢 Toko"
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-none mt-1"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-600">Nomor Meter / IDPEL</label>
                <input
                  type="text"
                  value={newFavNumber}
                  onChange={(e) => setNewFavNumber(e.target.value)}
                  placeholder="11-12 digit angka"
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-none font-mono mt-1"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-600">Jenis Layanan PLN</label>
                <select
                  value={newFavType}
                  onChange={(e: any) => setNewFavType(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-none mt-1"
                >
                  <option value="PREPAID">Prabayar (Token Listrik)</option>
                  <option value="POSTPAID">Pascabayar (Tagihan Bulanan)</option>
                </select>
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                onClick={() => setNewFavModal(false)}
                className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 text-xs font-semibold rounded-xl"
              >
                Batal
              </button>
              <button
                onClick={handleSaveFavorite}
                className="flex-1 py-2.5 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-xl"
              >
                Simpan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
