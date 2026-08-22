import React, { useState } from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input, PhoneInput } from '../../components/ui/input';
import { Badge } from '../../components/ui/badge';
import { EmptyState } from '../../components/ui/empty-state';
import { PPOBProduct, ProductCategory } from '../../types/product';
import { formatRupiah } from '../../utils/formatting/currency';
import { Zap, Smartphone, Droplet, Shield, Radio, Sparkles, Check, ArrowRight, Search } from 'lucide-react';
import { detectIndonesianOperator } from '../../utils/formatting/phone';

interface PpobViewProps {
  products: PPOBProduct[];
  onInitiatePurchase: (product: PPOBProduct, destination: string) => void;
}

export function PpobView({ products, onInitiatePurchase }: PpobViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<ProductCategory>(ProductCategory.PLN_TOKEN);
  const [destinationNumber, setDestinationNumber] = useState('');
  const [selectedProduct, setSelectedProduct] = useState<PPOBProduct | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const categories = [
    { id: ProductCategory.PLN_TOKEN, label: 'PLN Token', icon: Zap },
    { id: ProductCategory.PULSA, label: 'Pulsa Reguler', icon: Smartphone },
    { id: ProductCategory.PAKET_DATA, label: 'Paket Data', icon: Radio },
    { id: ProductCategory.E_MONEY, label: 'E-Money', icon: Sparkles },
    { id: ProductCategory.PDAM, label: 'PDAM Air', icon: Droplet },
    { id: ProductCategory.BPJS_KESEHATAN, label: 'BPJS Kesehatan', icon: Shield },
  ];

  const filteredProducts = products
    .filter((p) => p.category === selectedCategory)
    .filter((p) => (searchQuery ? p.name.toLowerCase().includes(searchQuery.toLowerCase()) : true));

  const detectedOperator = selectedCategory === ProductCategory.PULSA ? detectIndonesianOperator(destinationNumber) : null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
          Katalog Produk PPOB & Digital
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Layanan multi-biller terhubung langsung dengan routing agregator H2H berkecepatan tinggi.
        </p>
      </div>

      {/* Category Selection Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
        {categories.map((c) => {
          const Icon = c.icon;
          const isSelected = selectedCategory === c.id;
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => {
                setSelectedCategory(c.id);
                setSelectedProduct(null);
              }}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                isSelected
                  ? 'bg-slate-900 text-white dark:bg-indigo-600 dark:text-white shadow-xs'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <Icon className="w-4 h-4" />
              {c.label}
            </button>
          );
        })}
      </div>

      {/* Input Form & Product Selection */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Destination Account / Meter Input */}
        <Card className="lg:col-span-1 h-fit">
          <CardHeader>
            <CardTitle className="text-sm">Nomor Tujuan / ID Pelanggan</CardTitle>
            <CardDescription>
              {selectedCategory === ProductCategory.PLN_TOKEN
                ? 'Masukkan 11-12 digit No Meter atau ID Pelanggan PLN'
                : selectedCategory === ProductCategory.PULSA || selectedCategory === ProductCategory.PAKET_DATA
                ? 'Masukkan No Handphone GSM aktif'
                : 'Masukkan No Pelanggan atau ID Akun'}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 pt-0">
            {selectedCategory === ProductCategory.PULSA || selectedCategory === ProductCategory.PAKET_DATA ? (
              <PhoneInput
                label="Nomor Handphone"
                value={destinationNumber}
                onChange={(val) => setDestinationNumber(val)}
                helperText={
                  detectedOperator && detectedOperator !== 'UNKNOWN'
                    ? `Operator Terdeteksi: ${detectedOperator}`
                    : undefined
                }
              />
            ) : (
              <Input
                label="Nomor Pelanggan"
                placeholder={selectedCategory === ProductCategory.PLN_TOKEN ? 'Contoh: 542109876543' : 'Contoh: 081234567890'}
                value={destinationNumber}
                onChange={(e) => setDestinationNumber(e.target.value)}
              />
            )}

            {selectedProduct && (
              <div className="p-4 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 text-left space-y-2">
                <div className="text-xs font-bold text-slate-900 dark:text-slate-100">{selectedProduct.name}</div>
                <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
                  <span>Harga:</span>
                  <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">
                    {formatRupiah(selectedProduct.customerPrice)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>Biaya Admin:</span>
                  <span className="font-mono text-emerald-600 font-medium">Rp 0 (Bebas Biaya)</span>
                </div>
                <div className="pt-2 border-t border-indigo-200 dark:border-indigo-800/80 flex items-center justify-between font-bold text-xs">
                  <span>Total Bayar:</span>
                  <span className="font-mono text-indigo-700 dark:text-indigo-300 text-base">
                    {formatRupiah(selectedProduct.customerPrice)}
                  </span>
                </div>
              </div>
            )}

            <Button
              className="w-full"
              disabled={!selectedProduct || !destinationNumber}
              onClick={() => selectedProduct && onInitiatePurchase(selectedProduct, destinationNumber)}
              rightIcon={<ArrowRight className="w-4 h-4" />}
            >
              Lanjutkan Pembayaran
            </Button>
          </CardContent>
        </Card>

        {/* Product Denomination List */}
        <div className="lg:col-span-2 space-y-3">
          <div className="flex items-center justify-between">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Pilihan Nominal / Paket Tersedia
            </div>
            <div className="text-xs text-slate-500">{filteredProducts.length} produk ditemukan</div>
          </div>

          {filteredProducts.length === 0 ? (
            <EmptyState
              title="Produk Tidak Ditemukan"
              description="Tidak ada produk yang tersedia untuk kategori atau pencarian saat ini."
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {filteredProducts.map((p) => {
                const isSelected = selectedProduct?.id === p.id;
                return (
                  <div
                    key={p.id}
                    onClick={() => setSelectedProduct(p)}
                    className={`p-4 rounded-2xl border transition-all cursor-pointer text-left flex flex-col justify-between ${
                      isSelected
                        ? 'bg-indigo-50/80 dark:bg-indigo-950/40 border-indigo-500 shadow-sm ring-1 ring-indigo-500'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">{p.name}</div>
                        <div className="text-[10px] text-slate-400 font-mono mt-0.5">{p.code}</div>
                      </div>
                      {isSelected && (
                        <div className="w-5 h-5 rounded-full bg-indigo-600 text-white flex items-center justify-center">
                          <Check className="w-3 h-3 stroke-[3]" />
                        </div>
                      )}
                    </div>

                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                      <span className="text-[11px] text-slate-400">Harga Jual</span>
                      <span className="text-sm font-bold text-slate-900 dark:text-slate-100 font-mono">
                        {formatRupiah(p.customerPrice)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
