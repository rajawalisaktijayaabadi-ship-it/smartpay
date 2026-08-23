import React, { useState } from 'react';
import { Modal } from '../../components/ui/modal';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { formatRupiah } from '../../utils/formatting/currency';
import { withdrawalService } from '../../services/wallet/withdrawal.service';
import { WalletWithdrawal } from '../../types/wallet';
import { emitToast } from '../../hooks/use-toast';
import {
  Building2,
  Smartphone,
  ShieldCheck,
  AlertTriangle,
  Lock,
  CheckCircle2,
  ArrowUpRight,
  Info,
} from 'lucide-react';

interface WithdrawalModalProps {
  isOpen: boolean;
  onClose: () => void;
  userId: string;
  availableBalance: number;
  onWithdrawalRequested: () => void;
}

export function WithdrawalModal({
  isOpen,
  onClose,
  userId,
  availableBalance,
  onWithdrawalRequested,
}: WithdrawalModalProps) {
  const [amount, setAmount] = useState<number>(100000);
  const [destinationType, setDestinationType] = useState<'BANK_ACCOUNT' | 'EWALLET'>('BANK_ACCOUNT');
  const [destinationBank, setDestinationBank] = useState<string>('BCA');
  const [destinationAccount, setDestinationAccount] = useState<string>('8830192831');
  const [destinationName, setDestinationName] = useState<string>('BUDI SANTOSO');
  const [pin, setPin] = useState<string>('123456');
  const [step, setStep] = useState<'FORM' | 'PIN' | 'SUCCESS'>('FORM');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [activeWithdrawal, setActiveWithdrawal] = useState<WalletWithdrawal | null>(null);

  const bankOptions = [
    { code: 'BCA', name: 'Bank Central Asia (BCA)' },
    { code: 'MANDIRI', name: 'Bank Mandiri' },
    { code: 'BRI', name: 'Bank Rakyat Indonesia (BRI)' },
    { code: 'BNI', name: 'Bank Negara Indonesia (BNI)' },
    { code: 'CIMB', name: 'Bank CIMB Niaga' },
    { code: 'PERMATA', name: 'Bank Permata' },
  ];

  const ewalletOptions = [
    { code: 'GOPAY', name: 'GoPay Indonesia' },
    { code: 'OVO', name: 'OVO Cash' },
    { code: 'DANA', name: 'DANA Wallet' },
    { code: 'SHOPEEPAY', name: 'ShopeePay' },
  ];

  const fee = withdrawalService.calculateFee(amount, destinationType);
  const totalDeduction = amount + fee;
  const isBalanceSufficient = availableBalance >= totalDeduction;

  const handleProceedToPin = () => {
    if (amount < 50000) {
      emitToast({ title: 'Minimal Penarikan', description: 'Minimal penarikan dana adalah Rp50.000', type: 'warning' });
      return;
    }
    if (!isBalanceSufficient) {
      emitToast({ title: 'Saldo Tidak Cukup', description: 'Saldo tersedia tidak mencukupi untuk penarikan + biaya transfer.', type: 'error' });
      return;
    }
    setStep('PIN');
  };

  const handleExecuteWithdrawal = async () => {
    if (pin.length < 6) {
      emitToast({ title: 'PIN Tidak Lengkap', description: 'Masukkan 6 digit PIN keamanan transaksi Anda.', type: 'warning' });
      return;
    }

    setIsSubmitting(true);
    try {
      const wd = await withdrawalService.requestWithdrawal({
        userId,
        amount,
        destinationType,
        destinationBank,
        destinationAccount,
        destinationName,
        pin,
      });

      setActiveWithdrawal(wd);
      setStep('SUCCESS');
      emitToast({
        title: 'Permintaan Penarikan Diterima',
        description: `Dana sebesar Rp${amount.toLocaleString('id-ID')} dipindahkan ke status Hold dan sedang diproses.`,
        type: 'success',
      });
      onWithdrawalRequested();
    } catch (err: any) {
      emitToast({ title: 'Penarikan Gagal', description: err.message, type: 'error' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleModalClose = () => {
    setStep('FORM');
    setPin('123456');
    setActiveWithdrawal(null);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleModalClose}
      title={step === 'PIN' ? 'Verifikasi PIN Keamanan' : (step === 'SUCCESS' ? 'Penarikan Berhasil Diajukan' : 'Tarik Dana ke Rekening (Disbursement)')}
      description="Transfer dana aman real-time BI-FAST dengan proteksi hold saldo otomatis"
      maxWidth="md"
    >
      {step === 'FORM' && (
        <div className="space-y-4">
          {/* Balance info header */}
          <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 flex justify-between items-center text-xs">
            <span className="text-slate-500 dark:text-slate-400">Saldo Tersedia untuk Ditarik:</span>
            <span className="font-mono font-bold text-slate-900 dark:text-white text-sm">
              {formatRupiah(availableBalance)}
            </span>
          </div>

          {/* Destination Type Toggle */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setDestinationType('BANK_ACCOUNT');
                setDestinationBank('BCA');
              }}
              className={`py-2 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 border transition-all ${
                destinationType === 'BANK_ACCOUNT'
                  ? 'bg-blue-50 dark:bg-blue-950/50 border-blue-500 text-blue-700 dark:text-blue-300 shadow-sm'
                  : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
              }`}
            >
              <Building2 className="w-4 h-4" /> Transfer Bank (BI-FAST)
            </button>
            <button
              type="button"
              onClick={() => {
                setDestinationType('EWALLET');
                setDestinationBank('GOPAY');
              }}
              className={`py-2 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 border transition-all ${
                destinationType === 'EWALLET'
                  ? 'bg-blue-50 dark:bg-blue-950/50 border-blue-500 text-blue-700 dark:text-blue-300 shadow-sm'
                  : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
              }`}
            >
              <Smartphone className="w-4 h-4" /> E-Wallet Instan
            </button>
          </div>

          {/* Bank / Wallet Selection */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
              {destinationType === 'BANK_ACCOUNT' ? 'Pilih Bank Tujuan' : 'Pilih E-Wallet'}
            </label>
            <select
              value={destinationBank}
              onChange={(e) => setDestinationBank(e.target.value)}
              className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {(destinationType === 'BANK_ACCOUNT' ? bankOptions : ewalletOptions).map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {opt.name}
                </option>
              ))}
            </select>
          </div>

          {/* Account Number & Name */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Nomor Rekening / HP
              </label>
              <Input
                type="text"
                value={destinationAccount}
                onChange={(e) => setDestinationAccount(e.target.value)}
                placeholder="Contoh: 8830192831"
                className="font-mono text-xs font-semibold"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Nama Pemilik Rekening
              </label>
              <Input
                type="text"
                value={destinationName}
                onChange={(e) => setDestinationName(e.target.value.toUpperCase())}
                placeholder="NAMA LENGKAP"
                className="text-xs font-semibold"
              />
            </div>
          </div>

          {/* Amount Input */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
              Nominal Penarikan (Min Rp50.000)
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-bold text-slate-400 text-sm">Rp</span>
              <Input
                type="text"
                value={amount.toLocaleString('id-ID')}
                onChange={(e) => {
                  const raw = e.target.value.replace(/\D/g, '');
                  setAmount(parseInt(raw, 10) || 0);
                }}
                className="pl-11 font-mono font-bold text-base"
              />
            </div>
          </div>

          {/* Cost Summary Box */}
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 space-y-1.5 text-xs">
            <div className="flex justify-between text-slate-600 dark:text-slate-400">
              <span>Nominal yang ditarik:</span>
              <span className="font-mono font-semibold text-slate-900 dark:text-white">{formatRupiah(amount)}</span>
            </div>
            <div className="flex justify-between text-slate-600 dark:text-slate-400">
              <span>Biaya Jaringan (BI-FAST / Switch):</span>
              <span className="font-mono font-semibold text-slate-900 dark:text-white">{formatRupiah(fee)}</span>
            </div>
            <div className="pt-2 border-t border-slate-200 dark:border-slate-700 flex justify-between font-bold text-sm text-slate-900 dark:text-white">
              <span>Total Pengurangan Saldo:</span>
              <span className={`font-mono ${isBalanceSufficient ? 'text-blue-600 dark:text-blue-400' : 'text-rose-600'}`}>
                {formatRupiah(totalDeduction)}
              </span>
            </div>
          </div>

          {!isBalanceSufficient && (
            <div className="p-2.5 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-xl flex items-center gap-2 text-xs text-rose-700 dark:text-rose-300">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>Saldo tidak cukup. Saldo aktif tersedia hanya {formatRupiah(availableBalance)}.</span>
            </div>
          )}

          <Button
            type="button"
            onClick={handleProceedToPin}
            disabled={amount < 50000 || !isBalanceSufficient}
            className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-md"
          >
            Lanjut Konfirmasi PIN • {formatRupiah(totalDeduction)}
          </Button>
        </div>
      )}

      {step === 'PIN' && (
        <div className="space-y-4 text-center py-2">
          <div className="w-12 h-12 bg-blue-100 dark:bg-blue-950 text-blue-600 dark:text-blue-400 rounded-full flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-slate-900 dark:text-white">Otorisasi Transaksi Penarikan</h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Tarik <strong className="text-slate-800 dark:text-slate-200">{formatRupiah(amount)}</strong> ke {destinationBank} ({destinationAccount})
            </p>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
              Masukkan 6 Digit PIN Transaksi
            </label>
            <Input
              type="password"
              maxLength={6}
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
              placeholder="••••••"
              className="text-center font-mono text-xl tracking-widest max-w-[200px] mx-auto font-extrabold"
            />
            <span className="text-[11px] text-slate-400 mt-1 block">PIN Demo default: 123456</span>
          </div>

          <div className="flex gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setStep('FORM')}
              disabled={isSubmitting}
              className="flex-1 text-xs"
            >
              Kembali
            </Button>
            <Button
              type="button"
              onClick={handleExecuteWithdrawal}
              disabled={pin.length < 6 || isSubmitting}
              className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs"
            >
              {isSubmitting ? 'Memverifikasi...' : 'Konfirmasi & Kirim'}
            </Button>
          </div>
        </div>
      )}

      {step === 'SUCCESS' && activeWithdrawal && (
        <div className="text-center py-6 space-y-4">
          <div className="w-16 h-16 bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 rounded-full flex items-center justify-center mx-auto shadow-lg shadow-emerald-500/20">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <div>
            <h4 className="text-lg font-bold text-slate-900 dark:text-white">Penarikan Berhasil Diproses!</h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-xs mx-auto">
              Dana sebesar <strong className="text-slate-900 dark:text-slate-100">{formatRupiah(activeWithdrawal.amount)}</strong> berhasil ditransfer ke {activeWithdrawal.destinationBank} #{activeWithdrawal.destinationAccount} a.n. {activeWithdrawal.destinationName}.
            </p>
          </div>
          <Button
            type="button"
            onClick={handleModalClose}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm py-2.5"
          >
            Tutup & Cek Saldo
          </Button>
        </div>
      )}
    </Modal>
  );
}
