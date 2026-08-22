import React, { useState } from 'react';
import { Modal } from '../../components/ui/modal';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { formatRupiah } from '../../utils/formatting/currency';
import { QrCode, Building2, CheckCircle2, ShieldCheck } from 'lucide-react';
import { PaymentMethodType } from '../../constants/payment-status';

interface TopUpModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccessDeposit: (amount: number, method: PaymentMethodType) => void;
}

export function TopUpModal({ isOpen, onClose, onSuccessDeposit }: TopUpModalProps) {
  const [amount, setAmount] = useState<number>(50000);
  const [customAmount, setCustomAmount] = useState<string>('50000');
  const [method, setMethod] = useState<PaymentMethodType>(PaymentMethodType.QRIS);
  const [step, setStep] = useState<'SELECT' | 'PAYMENT'>('SELECT');
  const [isProcessing, setIsProcessing] = useState(false);

  const nominals = [20000, 50000, 100000, 250000, 500000, 1000000];

  const handleSelectNominal = (val: number) => {
    setAmount(val);
    setCustomAmount(val.toString());
  };

  const handleCustomChange = (val: string) => {
    setCustomAmount(val);
    const num = parseInt(val.replace(/\D/g, ''), 10) || 0;
    setAmount(num);
  };

  const handleProceed = () => {
    if (amount < 10000) return;
    setStep('PAYMENT');
  };

  const handleCompleteSimulation = () => {
    setIsProcessing(true);
    setTimeout(() => {
      onSuccessDeposit(amount, method);
      setIsProcessing(false);
      setStep('SELECT');
      onClose();
    }, 1000);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => {
        setStep('SELECT');
        onClose();
      }}
      title="Isi Ulang Saldo Dompet"
      description="Deposit instan bebas biaya admin via QRIS Nasional & Virtual Account"
      maxWidth="md"
    >
      {step === 'SELECT' ? (
        <div className="space-y-5">
          {/* Quick Nominals */}
          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-2">
              Pilih Nominal Deposit
            </label>
            <div className="grid grid-cols-3 gap-2">
              {nominals.map((nom) => (
                <button
                  key={nom}
                  onClick={() => handleSelectNominal(nom)}
                  className={`py-2.5 px-3 rounded-xl border text-xs font-bold font-mono transition-all ${
                    amount === nom
                      ? 'bg-emerald-500 text-slate-950 border-emerald-500 shadow-xs'
                      : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:border-slate-300'
                  }`}
                >
                  {formatRupiah(nom, false)}
                </button>
              ))}
            </div>
          </div>

          {/* Custom Input */}
          <Input
            label="Atau Masukkan Nominal Sendiri"
            value={customAmount}
            onChange={(e) => handleCustomChange(e.target.value)}
            helperText="Minimal deposit Rp 10.000"
          />

          {/* Method Selection */}
          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-2">
              Pilih Metode Pembayaran
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => setMethod(PaymentMethodType.QRIS)}
                className={`p-3 rounded-xl border text-left flex items-start gap-3 transition-all ${
                  method === PaymentMethodType.QRIS
                    ? 'border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/30'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800'
                }`}
              >
                <div className="p-2 rounded-lg bg-emerald-500 text-slate-950 shrink-0">
                  <QrCode className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-900 dark:text-slate-100">QRIS Instan</div>
                  <div className="text-[10px] text-slate-400">Scan via GoPay, OVO, BCA, Livin</div>
                </div>
              </button>

              <button
                onClick={() => setMethod(PaymentMethodType.VIRTUAL_ACCOUNT)}
                className={`p-3 rounded-xl border text-left flex items-start gap-3 transition-all ${
                  method === PaymentMethodType.VIRTUAL_ACCOUNT
                    ? 'border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/30'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800'
                }`}
              >
                <div className="p-2 rounded-lg bg-blue-500 text-white shrink-0">
                  <Building2 className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-900 dark:text-slate-100">Virtual Account</div>
                  <div className="text-[10px] text-slate-400">BCA, Mandiri, BRI, BNI</div>
                </div>
              </button>
            </div>
          </div>

          <Button
            className="w-full"
            disabled={amount < 10000}
            onClick={handleProceed}
          >
            Lanjutkan ke Pembayaran ({formatRupiah(amount)})
          </Button>
        </div>
      ) : (
        <div className="space-y-5 text-center">
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700">
            <div className="text-xs text-slate-400 mb-1">Total Pembayaran</div>
            <div className="text-2xl font-black font-mono text-emerald-600 dark:text-emerald-400">
              {formatRupiah(amount)}
            </div>
          </div>

          {method === PaymentMethodType.QRIS ? (
            <div className="flex flex-col items-center">
              <div className="w-48 h-48 bg-white p-3 rounded-2xl border border-slate-300 shadow-sm flex items-center justify-center">
                <QrCode className="w-40 h-40 text-slate-900" />
              </div>
              <p className="text-xs text-slate-500 mt-2">
                QRIS Dinamis ASPI berstandar Bank Indonesia
              </p>
            </div>
          ) : (
            <div className="p-4 rounded-2xl bg-slate-100 dark:bg-slate-800 text-left space-y-2">
              <div className="text-xs font-semibold text-slate-500">Nomor Virtual Account BCA:</div>
              <div className="text-lg font-mono font-bold text-slate-900 dark:text-slate-100 tracking-wider">
                8808 9912 3456 7890
              </div>
              <div className="text-[11px] text-slate-400">Berlaku selama 60 menit</div>
            </div>
          )}

          <div className="flex items-center justify-center gap-1.5 text-xs text-slate-500">
            <ShieldCheck className="w-4 h-4 text-emerald-500" /> Transaksi otomatis terverifikasi realtime
          </div>

          <Button
            className="w-full bg-emerald-600 hover:bg-emerald-500"
            isLoading={isProcessing}
            onClick={handleCompleteSimulation}
            leftIcon={<CheckCircle2 className="w-4 h-4" />}
          >
            Simulasikan Pembayaran Berhasil (Sandbox)
          </Button>
        </div>
      )}
    </Modal>
  );
}
