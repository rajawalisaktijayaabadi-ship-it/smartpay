import React, { useState, useEffect } from 'react';
import {
  QrCode,
  Building2,
  CreditCard,
  Smartphone,
  Link2,
  Store,
  CheckCircle2,
  AlertTriangle,
  Search,
  ChevronRight,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import {
  PaymentMethodCode,
  PaymentMethodCategory,
  PaymentMethodEntity,
} from '../../types/payment-method';

interface PaymentMethodSelectorProps {
  amount: number;
  currency?: string;
  selectedMethodCode: PaymentMethodCode | null;
  selectedChannel?: string;
  onSelectMethod: (method: PaymentMethodEntity, channel?: string) => void;
  className?: string;
}

export const PaymentMethodSelector: React.FC<PaymentMethodSelectorProps> = ({
  amount,
  currency = 'IDR',
  selectedMethodCode,
  selectedChannel,
  onSelectMethod,
  className = '',
}) => {
  const [methods, setMethods] = useState<Array<PaymentMethodEntity & { calculatedFee: number; totalPayable: number; available: boolean; unavailableReason?: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');

  useEffect(() => {
    fetchPaymentMethods();
  }, [amount, currency]);

  const fetchPaymentMethods = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/payment-methods?amount=${amount}&currency=${currency}`);
      const json = await res.json();
      if (json.success) {
        setMethods(json.data);
      }
    } catch (err) {
      console.error('Failed to fetch payment methods:', err);
    } finally {
      setLoading(false);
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

  const categories = [
    { id: 'ALL', label: 'Semua Metode' },
    { id: PaymentMethodCategory.QR_PAYMENT, label: 'QRIS' },
    { id: PaymentMethodCategory.BANKING, label: 'Transfer & VA' },
    { id: PaymentMethodCategory.EWALLET, label: 'E-Wallet' },
    { id: PaymentMethodCategory.CARD, label: 'Kartu Kredit' },
    { id: PaymentMethodCategory.RETAIL, label: 'Gerai Retail' },
  ];

  const filteredMethods = methods.filter((m) => {
    const matchesSearch =
      m.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.code.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCat = selectedCategory === 'ALL' || m.category === selectedCategory;
    return matchesSearch && matchesCat;
  });

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Category Tabs & Search Bar */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap transition-all ${
                selectedCategory === cat.id
                  ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-sm'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <div className="relative min-w-[200px]">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari metode bayar..."
            className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
          />
        </div>
      </div>

      {/* Loading Skeleton */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-24 rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse border border-slate-200 dark:border-slate-700"
            />
          ))}
        </div>
      ) : filteredMethods.length === 0 ? (
        <div className="text-center py-10 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50 dark:bg-slate-900/50">
          <AlertTriangle className="w-8 h-8 text-amber-500 mx-auto mb-2" />
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
            Tidak ada metode pembayaran yang cocok
          </p>
          <p className="text-xs text-slate-500 mt-1">Coba kata kunci lain atau pilih nominal yang berbeda.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filteredMethods.map((method) => {
            const isSelected = selectedMethodCode === method.code;
            const isAvailable = method.available;

            return (
              <div
                key={method.id}
                onClick={() => {
                  if (isAvailable) {
                    onSelectMethod(method);
                  }
                }}
                className={`relative flex flex-col justify-between p-4 rounded-xl border transition-all cursor-pointer select-none ${
                  !isAvailable
                    ? 'opacity-60 bg-slate-50 dark:bg-slate-900/40 border-slate-200 dark:border-slate-800 cursor-not-allowed'
                    : isSelected
                    ? 'border-emerald-500 ring-2 ring-emerald-500/20 bg-emerald-50/40 dark:bg-emerald-950/20 shadow-sm'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-xs'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2.5">
                      <div className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700">
                        {getMethodIcon(method.code)}
                      </div>
                      <div>
                        <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                          {method.name}
                          {method.code === PaymentMethodCode.QRIS && (
                            <span className="px-1.5 py-0.5 text-[10px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-md">
                              Instan
                            </span>
                          )}
                        </h4>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1">
                          {method.description}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center">
                      {isSelected ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 fill-emerald-500/20" />
                      ) : (
                        <ChevronRight className="w-4 h-4 text-slate-400" />
                      )}
                    </div>
                  </div>

                  {/* Channel Sub-options for VA or E-Wallet if selected */}
                  {isSelected && method.code === PaymentMethodCode.VIRTUAL_ACCOUNT && (
                    <div className="mt-3 pt-2.5 border-t border-slate-200 dark:border-slate-800">
                      <p className="text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1.5">Pilih Bank:</p>
                      <div className="flex flex-wrap gap-1.5">
                        {['BCA', 'Mandiri', 'BNI', 'BRI', 'Permata', 'BSI'].map((bank) => (
                          <button
                            key={bank}
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectMethod(method, bank.toUpperCase());
                            }}
                            className={`px-2.5 py-1 text-xs font-semibold rounded-md border transition-all ${
                              (selectedChannel || 'BCA').toUpperCase() === bank.toUpperCase()
                                ? 'bg-blue-600 text-white border-blue-600'
                                : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-blue-400'
                            }`}
                          >
                            {bank}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {isSelected && method.code === PaymentMethodCode.EWALLET && (
                    <div className="mt-3 pt-2.5 border-t border-slate-200 dark:border-slate-800">
                      <p className="text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1.5">Pilih Dompet Digital:</p>
                      <div className="flex flex-wrap gap-1.5">
                        {['GoPay', 'OVO', 'DANA', 'ShopeePay'].map((wallet) => (
                          <button
                            key={wallet}
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectMethod(method, wallet.toUpperCase());
                            }}
                            className={`px-2.5 py-1 text-xs font-semibold rounded-md border transition-all ${
                              (selectedChannel || 'GOPAY').toUpperCase() === wallet.toUpperCase()
                                ? 'bg-amber-600 text-white border-amber-600'
                                : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-amber-400'
                            }`}
                          >
                            {wallet}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {isSelected && method.code === PaymentMethodCode.RETAIL && (
                    <div className="mt-3 pt-2.5 border-t border-slate-200 dark:border-slate-800">
                      <p className="text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1.5">Pilih Gerai:</p>
                      <div className="flex flex-wrap gap-1.5">
                        {['Indomaret', 'Alfamart'].map((outlet) => (
                          <button
                            key={outlet}
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectMethod(method, outlet.toUpperCase());
                            }}
                            className={`px-2.5 py-1 text-xs font-semibold rounded-md border transition-all ${
                              (selectedChannel || 'INDOMARET').toUpperCase() === outlet.toUpperCase()
                                ? 'bg-rose-600 text-white border-rose-600'
                                : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-rose-400'
                            }`}
                          >
                            {outlet}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Footer / Fee & Status info */}
                <div className="mt-3 pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs">
                  {isAvailable ? (
                    <>
                      <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1">
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                        Biaya:{' '}
                        {method.calculatedFee === 0
                          ? 'Gratis'
                          : `Rp ${method.calculatedFee.toLocaleString('id-ID')}`}
                      </span>
                      {amount > 0 && (
                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                          Total: Rp {method.totalPayable.toLocaleString('id-ID')}
                        </span>
                      )}
                    </>
                  ) : (
                    <span className="text-amber-600 dark:text-amber-400 font-medium flex items-center gap-1 text-[11px]">
                      <AlertTriangle className="w-3 h-3" />
                      {method.unavailableReason || 'Tidak tersedia'}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
