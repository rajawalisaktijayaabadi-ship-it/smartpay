import React, { useState } from 'react';
import { Modal } from '../../components/ui/modal';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { formatRupiah } from '../../utils/formatting/currency';
import { depositService } from '../../services/wallet/deposit.service';
import { WalletDeposit } from '../../types/wallet';
import { emitToast } from '../../hooks/use-toast';
import {
  QrCode,
  Building2,
  Smartphone,
  Copy,
  CheckCircle2,
  Clock,
  ShieldCheck,
  AlertCircle,
  Zap,
} from 'lucide-react';

interface DepositModalProps {
  isOpen: boolean;
  onClose: () => void;
  userId: string;
  onDepositCompleted: () => void;
}

export function DepositModal({ isOpen, onClose, userId, onDepositCompleted }: DepositModalProps) {
  const [amount, setAmount] = useState<number>(100000);
  const [customAmount, setCustomAmount] = useState<string>('100000');
  const [paymentMethod, setPaymentMethod] = useState<string>('QRIS');
  const [step, setStep] = useState<'SELECT' | 'PAYMENT' | 'SUCCESS'>('SELECT');
  const [activeDeposit, setActiveDeposit] = useState<WalletDeposit | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);

  const nominalPresets = [50000, 100000, 250000, 500000, 1000000, 2500000];

  const paymentChannels = [
    { id: 'QRIS', name: 'QRIS Instant Nasional', icon: QrCode, feeDesc: 'MDR 0.7%', badge: 'Instan 24/7' },
    { id: 'VA_BCA', name: 'BCA Virtual Account', icon: Building2, feeDesc: 'Fee Rp2.500', badge: 'Auto Verifikasi' },
    { id: 'VA_MANDIRI', name: 'Mandiri Virtual Account', icon: Building2, feeDesc: 'Fee Rp2.500', badge: 'Auto Verifikasi' },
    { id: 'VA_BRI', name: 'BRI Virtual Account (BRIVA)', icon: Building2, feeDesc: 'Fee Rp2.500', badge: 'Auto Verifikasi' },
    { id: 'EWALLET_GOPAY', name: 'GoPay / GoPay Coins', icon: Smartphone, feeDesc: 'Fee 1.5%', badge: 'Deep Link' },
    { id: 'EWALLET_DANA', name: 'DANA E-Wallet', icon: Smartphone, feeDesc: 'Fee 1.5%', badge: 'Auto Debit' },
  ];

  const handleSelectPreset = (val: number) => {
    setAmount(val);
    setCustomAmount(val.toString());
  };

  const handleCustomChange = (val: string) => {
    const raw = val.replace(/\D/g, '');
    setCustomAmount(raw);
    setAmount(parseInt(raw, 10) || 0);
  };

  const calculatedFee = depositService.calculateFee(amount, paymentMethod);
  const totalPayment = amount + calculatedFee;

  const handleInitiate = async () => {
    if (amount < 10000) {
      emitToast({ title: 'Minimal Deposit', description: 'Minimal deposit adalah Rp10.000', type: 'warning' });
      return;
    }

    setIsSubmitting(true);
    try {
      const dep = await depositService.initiateDeposit({
        userId,
        amount,
        paymentMethod,
      });
      setActiveDeposit(dep);
      setStep('PAYMENT');
      emitToast({
        title: 'Instruksi Pembayaran Dibuat',
        description: `Silakan selesaikan pembayaran ${paymentMethod} #${dep.paymentReference}`,
        type: 'info',
      });
    } catch (err: any) {
      emitToast({ title: 'Gagal Inisiasi', description: err.message, type: 'error' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSimulatePaymentCallback = async () => {
    if (!activeDeposit) return;
    setIsSubmitting(true);
    try {
      await depositService.processDepositCallback({
        paymentReference: activeDeposit.paymentReference,
        externalReference: `SIM-NMID-${Date.now().toString().slice(-6)}`,
        amountReceived: activeDeposit.amount,
        status: 'PAID',
      });

      setStep('SUCCESS');
      emitToast({
        title: 'Deposit Berhasil!',
        description: `Saldo sebesar Rp${activeDeposit.amount.toLocaleString('id-ID')} telah dikreditkan ke dompet.`,
        type: 'success',
      });
      onDepositCompleted();
    } catch (err: any) {
      emitToast({ title: 'Gagal Memproses', description: err.message, type: 'error' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    emitToast({ title: 'Tersalin', description: 'Nomor referensi / VA berhasil disalin ke clipboard', type: 'info' });
  };

  const handleModalClose = () => {
    setStep('SELECT');
    setActiveDeposit(null);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleModalClose}
      title={step === 'SELECT' ? 'Isi Ulang Saldo Dompet (Deposit)' : (step === 'PAYMENT' ? 'Instruksi Pembayaran' : 'Deposit Sukses')}
      description="Sistem deposit presisi tinggi dengan rekonsiliasi otomatis double-entry"
      maxWidth="md"
    >
      {step === 'SELECT' && (
        <div className="space-y-5">
          {/* Amount Presets */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
              Pilih Nominal Deposit
            </label>
            <div className="grid grid-cols-3 gap-2">
              {nominalPresets.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => handleSelectPreset(preset)}
                  className={`py-2.5 px-3 rounded-xl font-mono font-bold text-xs transition-all border ${
                    amount === preset
                      ? 'bg-blue-600 text-white border-blue-600 shadow-md shadow-blue-500/20'
                      : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-blue-400'
                  }`}
                >
                  {formatRupiah(preset)}
                </button>
              ))}
            </div>
          </div>

          {/* Custom Amount */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
              Atau Masukkan Nominal Kustom
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-bold text-slate-400 text-sm">Rp</span>
              <Input
                type="text"
                value={customAmount ? parseInt(customAmount, 10).toLocaleString('id-ID') : ''}
                onChange={(e) => handleCustomChange(e.target.value)}
                placeholder="Contoh: 750.000"
                className="pl-11 font-mono font-bold text-base"
              />
            </div>
          </div>

          {/* Payment Method Channels */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
              Pilih Metode Pembayaran
            </label>
            <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
              {paymentChannels.map((channel) => {
                const Icon = channel.icon;
                const isSelected = paymentMethod === channel.id;
                return (
                  <div
                    key={channel.id}
                    onClick={() => setPaymentMethod(channel.id)}
                    className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition-all ${
                      isSelected
                        ? 'bg-blue-50/80 dark:bg-blue-950/40 border-blue-500 dark:border-blue-600 ring-2 ring-blue-500/20'
                        : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`p-2 rounded-lg ${isSelected ? 'bg-blue-600 text-white' : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'}`}>
                        <Icon className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="font-semibold text-xs text-slate-900 dark:text-slate-100">{channel.name}</div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">{channel.feeDesc}</div>
                      </div>
                    </div>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                      {channel.badge}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Summary Box */}
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 space-y-1.5 text-xs">
            <div className="flex justify-between text-slate-600 dark:text-slate-400">
              <span>Nominal Saldo:</span>
              <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">{formatRupiah(amount)}</span>
            </div>
            <div className="flex justify-between text-slate-600 dark:text-slate-400">
              <span>Biaya Layanan Channel:</span>
              <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">{calculatedFee === 0 ? 'GRATIS' : formatRupiah(calculatedFee)}</span>
            </div>
            <div className="pt-2 border-t border-slate-200 dark:border-slate-700 flex justify-between font-bold text-sm text-slate-900 dark:text-white">
              <span>Total Tagihan:</span>
              <span className="font-mono text-blue-600 dark:text-blue-400">{formatRupiah(totalPayment)}</span>
            </div>
          </div>

          <Button
            type="button"
            onClick={handleInitiate}
            disabled={amount < 10000 || isSubmitting}
            className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-md"
          >
            {isSubmitting ? 'Membuat Instruksi...' : `Lanjut Pembayaran • ${formatRupiah(totalPayment)}`}
          </Button>
        </div>
      )}

      {step === 'PAYMENT' && activeDeposit && (
        <div className="space-y-4">
          {/* Header reference */}
          <div className="p-3 bg-blue-50 dark:bg-blue-950/40 rounded-xl border border-blue-200 dark:border-blue-800 flex items-center justify-between text-xs">
            <div>
              <span className="text-slate-500 dark:text-slate-400">Kode Referensi:</span>
              <div className="font-mono font-bold text-blue-700 dark:text-blue-300">{activeDeposit.paymentReference}</div>
            </div>
            <span className="px-2 py-0.5 bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 rounded-full font-bold text-[10px] flex items-center gap-1">
              <Clock className="w-3 h-3" /> Menunggu Bayar
            </span>
          </div>

          {/* QRIS Display or VA display */}
          {activeDeposit.paymentMethod === 'QRIS' ? (
            <div className="text-center p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 space-y-3">
              <div className="inline-block p-3 bg-white rounded-xl shadow-inner border border-slate-200">
                <img
                  src={`https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(
                    (activeDeposit.metadata?.qrString as string) || activeDeposit.paymentReference
                  )}`}
                  alt="QRIS Code"
                  className="w-44 h-44 mx-auto"
                />
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Scan dengan GoPay, OVO, DANA, BCA Mobile, Livin, atau aplikasi perbankan apa pun.
              </div>
            </div>
          ) : (
            <div className="p-4 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 space-y-3 text-center">
              <div className="text-xs text-slate-500 dark:text-slate-400 uppercase tracking-wider font-bold">
                Nomor Virtual Account {activeDeposit.paymentMethod.replace('VA_', '')}
              </div>
              <div className="flex items-center justify-center gap-2">
                <span className="font-mono text-xl font-extrabold text-blue-600 dark:text-blue-400 tracking-wider">
                  {(activeDeposit.metadata?.vaNumber as string) || '8800108123456789'}
                </span>
                <button
                  type="button"
                  onClick={() => handleCopy((activeDeposit.metadata?.vaNumber as string) || '8800108123456789')}
                  className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-700 text-slate-600 hover:text-blue-600"
                >
                  <Copy className="w-4 h-4" />
                </button>
              </div>
              <div className="text-xs text-slate-500">Nama Penerima: <strong className="text-slate-800 dark:text-slate-200">SMARTPAY TOPUP</strong></div>
            </div>
          )}

          {/* Amount details */}
          <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 flex justify-between items-center text-xs">
            <span className="text-slate-600 dark:text-slate-400 font-medium">Nominal Saldo Diterima:</span>
            <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400 text-sm">
              {formatRupiah(activeDeposit.netAmount)}
            </span>
          </div>

          {/* Webhook Callback Simulator */}
          <div className="p-3 bg-amber-50 dark:bg-amber-950/30 rounded-xl border border-amber-200 dark:border-amber-800/60 space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-amber-800 dark:text-amber-300">
              <Zap className="w-3.5 h-3.5" /> Uji Coba Simulasi Callback Gateway (H2H)
            </div>
            <p className="text-[11px] text-slate-600 dark:text-slate-400">
              Klik tombol di bawah untuk menyimulasikan notifikasi pembayaran sukses dari bank gateway secara instan.
            </p>
            <Button
              type="button"
              onClick={handleSimulatePaymentCallback}
              disabled={isSubmitting}
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs py-2"
            >
              {isSubmitting ? 'Memverifikasi...' : 'Simulasi Pembayaran Berhasil (Instant Webhook)'}
            </Button>
          </div>
        </div>
      )}

      {step === 'SUCCESS' && (
        <div className="text-center py-6 space-y-4">
          <div className="w-16 h-16 bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 rounded-full flex items-center justify-center mx-auto shadow-lg shadow-emerald-500/20">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <div>
            <h4 className="text-lg font-bold text-slate-900 dark:text-white">Deposit Berhasil Dibukukan!</h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-xs mx-auto">
              Mutasi kredit ganda telah diposting ke ledger secara permanen dan saldo aktif Anda telah diperbarui.
            </p>
          </div>
          <Button
            type="button"
            onClick={handleModalClose}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm py-2.5"
          >
            Selesai & Lihat Mutasi
          </Button>
        </div>
      )}
    </Modal>
  );
}
