import React from 'react';
import { cn } from '../../utils/cn';
import { CheckCircle2, Copy, Share2, Printer, Download, ShieldCheck, Zap } from 'lucide-react';
import { formatRupiah } from '../../utils/formatting/currency';
import { StatusBadge } from './badge';
import { Button } from './button';
import { emitToast } from '../../hooks/use-toast';

export interface TransactionReceiptProps {
  transactionNumber: string;
  category: string;
  productName: string;
  customerTarget: string;
  amount: number;
  fee: number;
  discount?: number;
  total: number;
  status: string;
  timestamp: string;
  providerRef?: string;
  paymentMethod?: string;
  serialNumber?: string;
  className?: string;
}

export function TransactionReceipt({
  transactionNumber,
  category,
  productName,
  customerTarget,
  amount,
  fee,
  discount = 0,
  total,
  status,
  timestamp,
  providerRef,
  paymentMethod = 'SmartPay Wallet',
  serialNumber,
  className,
}: TransactionReceiptProps) {
  const handleCopyNumber = () => {
    navigator.clipboard.writeText(transactionNumber);
    emitToast({
      title: 'Disalin!',
      description: 'Nomor transaksi disalin ke papan klip.',
      type: 'success',
    });
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div
      className={cn(
        'max-w-md mx-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-xl overflow-hidden p-6 sm:p-7 relative',
        className
      )}
    >
      {/* Decorative Brand Header */}
      <div className="text-center space-y-2 pb-5 border-b border-dashed border-slate-200 dark:border-slate-800">
        <div className="w-12 h-12 bg-emerald-50 dark:bg-emerald-950/60 rounded-2xl flex items-center justify-center mx-auto text-emerald-600 dark:text-emerald-400">
          <CheckCircle2 className="w-7 h-7" />
        </div>
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
            Bukti Transaksi Resmi
          </h3>
          <p className="text-xs text-slate-400 font-mono mt-0.5">{timestamp}</p>
        </div>
        <div>
          <StatusBadge status={status} size="lg" />
        </div>
      </div>

      {/* Main Nominal */}
      <div className="text-center my-6">
        <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
          Total Pembayaran
        </div>
        <div className="text-3xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight mt-1">
          {formatRupiah(total)}
        </div>
      </div>

      {/* Transaction Details */}
      <div className="space-y-3 text-xs bg-slate-50 dark:bg-slate-800/40 p-4 rounded-2xl border border-slate-100 dark:border-slate-800">
        <div className="flex justify-between items-center">
          <span className="text-slate-500">No. Transaksi</span>
          <div className="flex items-center gap-1.5 font-mono font-bold text-slate-900 dark:text-slate-100">
            <span>{transactionNumber}</span>
            <button
              type="button"
              onClick={handleCopyNumber}
              className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 p-0.5"
            >
              <Copy className="w-3 h-3" />
            </button>
          </div>
        </div>

        <div className="flex justify-between items-center">
          <span className="text-slate-500">Layanan</span>
          <span className="font-semibold text-slate-900 dark:text-slate-100">{category}</span>
        </div>

        <div className="flex justify-between items-center">
          <span className="text-slate-500">Produk</span>
          <span className="font-semibold text-slate-900 dark:text-slate-100 truncate max-w-[200px]">
            {productName}
          </span>
        </div>

        <div className="flex justify-between items-center">
          <span className="text-slate-500">Tujuan / Pelanggan</span>
          <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
            {customerTarget}
          </span>
        </div>

        <div className="flex justify-between items-center">
          <span className="text-slate-500">Metode Pembayaran</span>
          <span className="font-medium text-slate-900 dark:text-slate-100">{paymentMethod}</span>
        </div>

        {serialNumber && (
          <div className="flex justify-between items-center pt-1 border-t border-slate-200/60 dark:border-slate-700/60">
            <span className="text-slate-500">SN / Token PLN</span>
            <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">
              {serialNumber}
            </span>
          </div>
        )}
      </div>

      {/* Breakdown Details */}
      <div className="my-5 space-y-2 text-xs px-1">
        <div className="flex justify-between text-slate-500">
          <span>Harga Produk</span>
          <span>{formatRupiah(amount)}</span>
        </div>
        <div className="flex justify-between text-slate-500">
          <span>Biaya Admin</span>
          <span>{formatRupiah(fee)}</span>
        </div>
        {discount > 0 && (
          <div className="flex justify-between text-emerald-600 dark:text-emerald-400 font-medium">
            <span>Diskon Promo</span>
            <span>-{formatRupiah(discount)}</span>
          </div>
        )}
      </div>

      {/* Trust Badge */}
      <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-400 py-3 border-t border-slate-100 dark:border-slate-800">
        <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
        <span>Tervalidasi & Dijamin Sistem SmartPay Enterprise</span>
      </div>

      {/* Action Footer */}
      <div className="flex items-center gap-2 pt-2">
        <Button
          variant="outline"
          size="sm"
          onClick={handlePrint}
          className="flex-1"
          leftIcon={<Printer className="w-3.5 h-3.5" />}
        >
          Cetak
        </Button>
        <Button
          variant="primary"
          size="sm"
          onClick={() => {
            emitToast({
              title: 'Berbagi Bukti',
              description: 'Tautan tanda terima telah disiapkan.',
              type: 'info',
            });
          }}
          className="flex-1"
          leftIcon={<Share2 className="w-3.5 h-3.5" />}
        >
          Bagikan
        </Button>
      </div>
    </div>
  );
}
