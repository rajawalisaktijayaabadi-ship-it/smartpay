import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { OtpInput } from '../../components/auth/OtpInput';
import { Button } from '../../components/ui/button';
import {
  ShieldAlert,
  CheckCircle2,
  RefreshCw,
  MessageSquare,
  Smartphone,
  ArrowRight,
  AlertCircle,
} from 'lucide-react';
import { formatPhoneForDisplay } from '../../auth/utils/phone';

export interface OtpVerificationViewProps {
  onNavigate: (route: string) => void;
  identifier?: string;
  onSuccess?: () => void;
}

export function OtpVerificationView({
  onNavigate,
  identifier = '+6281234567890',
  onSuccess,
}: OtpVerificationViewProps) {
  const { verifyOtp, sendOtp, user } = useAuth();

  const activeIdentifier = user?.phone || identifier;
  const [code, setCode] = useState('');
  const [cooldown, setCooldown] = useState(45);
  const [channel, setChannel] = useState<'whatsapp' | 'sms'>('whatsapp');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // 45s Resend Cooldown Timer
  useEffect(() => {
    if (cooldown <= 0) return;
    const interval = setInterval(() => {
      setCooldown((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [cooldown]);

  const handleVerify = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (code.length !== 6) {
      setErrorMsg('Masukkan 6 digit kode OTP secara lengkap.');
      return;
    }

    setIsLoading(true);
    setErrorMsg(null);

    const result = await verifyOtp({
      code,
      identifier: activeIdentifier,
    });

    setIsLoading(false);

    if (!result.success) {
      setErrorMsg(result.error || 'Kode OTP tidak sesuai atau telah kadaluarsa.');
    } else {
      setSuccessMsg('Nomor berhasil diverifikasi!');
      setTimeout(() => {
        if (onSuccess) onSuccess();
        else onNavigate('/customer');
      }, 1000);
    }
  };

  const handleResend = async (newChannel?: 'whatsapp' | 'sms') => {
    if (cooldown > 0) return;

    const chosen = newChannel || channel;
    setChannel(chosen);
    setErrorMsg(null);
    setCooldown(45);

    await sendOtp({
      identifier: activeIdentifier,
      type: 'phone_verification',
      channel: chosen,
    });
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center py-6 px-3 sm:px-6 max-w-lg mx-auto">
      <div className="w-full bg-white dark:bg-slate-950 rounded-2xl sm:rounded-3xl border border-slate-200/90 dark:border-slate-800 shadow-xl p-6 sm:p-10 text-center space-y-6">
        {/* Icon & Header */}
        <div className="w-14 h-14 rounded-2xl bg-emerald-50 dark:bg-emerald-950/80 border border-emerald-200 dark:border-emerald-800/80 flex items-center justify-center mx-auto text-emerald-600 dark:text-emerald-400 shadow-xs">
          <Smartphone className="w-7 h-7" />
        </div>

        <div className="space-y-1.5">
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Verifikasi Kode OTP
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
            Masukkan 6 digit kode verifikasi yang telah dikirim ke nomor{' '}
            <span className="font-semibold font-mono text-slate-900 dark:text-slate-200">
              {formatPhoneForDisplay(activeIdentifier)}
            </span>
          </p>
        </div>

        {/* Status Alerts */}
        {errorMsg && (
          <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/80 flex items-center justify-center gap-2 text-xs text-rose-800 dark:text-rose-200 animate-in fade-in duration-200">
            <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/80 flex items-center justify-center gap-2 text-xs text-emerald-800 dark:text-emerald-200 animate-in fade-in duration-200">
            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* 6-Digit OTP Form */}
        <form onSubmit={handleVerify} className="space-y-6">
          <div className="py-2">
            <OtpInput
              value={code}
              onChange={setCode}
              length={6}
              disabled={isLoading}
              error={Boolean(errorMsg)}
            />
          </div>

          <p className="text-[11px] text-slate-400">
            💡 Untuk mode sandbox simulasi: gunakan kode <span className="font-mono font-bold text-slate-700 dark:text-slate-300">123456</span>
          </p>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            className="w-full font-bold shadow-md shadow-emerald-500/10 cursor-pointer"
            disabled={code.length !== 6 || isLoading}
            isLoading={isLoading}
          >
            <span>Verifikasi & Lanjutkan</span>
            <ArrowRight className="w-4 h-4 ml-1" />
          </Button>
        </form>

        {/* Resend Actions & Channel Toggle */}
        <div className="space-y-3 pt-4 border-t border-slate-200 dark:border-slate-800 text-xs">
          <p className="text-slate-500 dark:text-slate-400">Belum menerima kode OTP?</p>

          <div className="flex flex-wrap items-center justify-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => handleResend('whatsapp')}
              disabled={cooldown > 0}
              className="text-xs gap-1.5"
            >
              <MessageSquare className="w-3.5 h-3.5 text-emerald-500" />
              <span>Kirim via WhatsApp</span>
              {cooldown > 0 && <span className="font-mono font-bold">({cooldown}s)</span>}
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => handleResend('sms')}
              disabled={cooldown > 0}
              className="text-xs gap-1.5"
            >
              <Smartphone className="w-3.5 h-3.5 text-indigo-500" />
              <span>Kirim via SMS</span>
            </Button>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('/auth/login')}
            className="block text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 text-xs pt-2 underline mx-auto cursor-pointer"
          >
            Kembali ke Halaman Login
          </button>
        </div>
      </div>
    </div>
  );
}
