import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../../components/ui/button';
import { Mail, CheckCircle2, RefreshCw, ArrowRight, ShieldCheck } from 'lucide-react';
import { maskIdentifier } from '../../auth/utils/audit';

export interface EmailVerificationViewProps {
  onNavigate: (route: string) => void;
  email?: string;
  onSuccess?: () => void;
}

export function EmailVerificationView({
  onNavigate,
  email = 'customer@gmail.com',
  onSuccess,
}: EmailVerificationViewProps) {
  const { user } = useAuth();
  const activeEmail = user?.email || email;

  const [cooldown, setCooldown] = useState(45);
  const [isResending, setIsResending] = useState(false);
  const [resendNotice, setResendNotice] = useState<string | null>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const interval = setInterval(() => {
      setCooldown((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [cooldown]);

  const handleResendEmail = () => {
    if (cooldown > 0) return;
    setIsResending(true);
    setTimeout(() => {
      setIsResending(false);
      setCooldown(45);
      setResendNotice('Tautan verifikasi baru berhasil dikirimkan ke kotak masuk Anda.');
    }, 600);
  };

  const handleCheckStatus = () => {
    if (onSuccess) onSuccess();
    else onNavigate('/customer');
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center py-6 px-3 sm:px-6 max-w-lg mx-auto">
      <div className="w-full bg-white dark:bg-slate-950 rounded-2xl sm:rounded-3xl border border-slate-200/90 dark:border-slate-800 shadow-xl p-6 sm:p-10 text-center space-y-6">
        {/* Mail Icon */}
        <div className="w-16 h-16 rounded-2xl bg-indigo-50 dark:bg-indigo-950/80 border border-indigo-200 dark:border-indigo-800/80 flex items-center justify-center mx-auto text-indigo-600 dark:text-indigo-400 shadow-xs">
          <Mail className="w-8 h-8" />
        </div>

        <div className="space-y-2">
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Periksa Kotak Masuk Email Anda
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-sm mx-auto leading-relaxed">
            Kami telah mengirimkan tautan konfirmasi verifikasi ke alamat email:
          </p>
          <div className="inline-block px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-900 text-xs font-mono font-bold text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-800">
            {maskIdentifier(activeEmail)}
          </div>
        </div>

        {/* Resend Notice */}
        {resendNotice && (
          <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-200 animate-in fade-in duration-200">
            {resendNotice}
          </div>
        )}

        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 text-left text-xs space-y-2 text-slate-600 dark:text-slate-400">
          <p className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
            Langkah Selanjutnya:
          </p>
          <ol className="list-decimal list-inside space-y-1 pl-1">
            <li>Buka email dari <strong>SmartPay Authentication</strong>.</li>
            <li>Klik tombol <em>"Konfirmasi Alamat Email"</em>.</li>
            <li>Kembali ke tab ini dan klik tombol di bawah untuk melanjutkan.</li>
          </ol>
        </div>

        {/* Primary Action Button */}
        <div className="space-y-3">
          <Button
            type="button"
            variant="primary"
            size="lg"
            onClick={handleCheckStatus}
            className="w-full font-bold shadow-md shadow-emerald-500/10 cursor-pointer"
          >
            <span>Sudah Verifikasi Email</span>
            <ArrowRight className="w-4 h-4 ml-1" />
          </Button>

          <Button
            type="button"
            variant="outline"
            size="md"
            onClick={handleResendEmail}
            disabled={cooldown > 0 || isResending}
            className="w-full text-xs cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${isResending ? 'animate-spin' : ''}`} />
            <span>Kirim Ulang Email Verifikasi</span>
            {cooldown > 0 && <span className="font-mono font-bold ml-1">({cooldown}s)</span>}
          </Button>
        </div>

        {/* Back link */}
        <div className="pt-2 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500">
          Salah memasukkan alamat email?{' '}
          <button
            type="button"
            onClick={() => onNavigate('/auth/login')}
            className="text-emerald-600 dark:text-emerald-400 font-bold hover:underline cursor-pointer"
          >
            Masuk dengan Akun Lain
          </button>
        </div>
      </div>
    </div>
  );
}
