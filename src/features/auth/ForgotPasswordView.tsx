import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../../components/ui/button';
import { KeyRound, ArrowRight, ArrowLeft, CheckCircle2, AlertCircle } from 'lucide-react';
import { validateForgotPassword } from '../../auth/schemas/auth.schema';

export interface ForgotPasswordViewProps {
  onNavigate: (route: string) => void;
}

export function ForgotPasswordView({ onNavigate }: ForgotPasswordViewProps) {
  const { requestPasswordReset, isLoading } = useAuth();

  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const validation = validateForgotPassword({ email });
    if (!validation.isValid) {
      setErrorMsg(validation.errors.email || 'Format email tidak valid.');
      return;
    }

    const res = await requestPasswordReset(email);
    setSubmitted(true);
    setSuccessMessage(res.message);
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center py-6 px-3 sm:px-6 max-w-md mx-auto">
      <div className="w-full bg-white dark:bg-slate-950 rounded-2xl sm:rounded-3xl border border-slate-200/90 dark:border-slate-800 shadow-xl p-6 sm:p-10 space-y-6">
        {/* Icon & Title */}
        <div className="w-14 h-14 rounded-2xl bg-emerald-50 dark:bg-emerald-950/80 border border-emerald-200 dark:border-emerald-800/80 flex items-center justify-center mx-auto text-emerald-600 dark:text-emerald-400 shadow-xs">
          <KeyRound className="w-7 h-7" />
        </div>

        <div className="text-center space-y-1.5">
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Lupa Kata Sandi?
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Masukkan alamat email yang terdaftar untuk menerima tautan pemulihan kata sandi.
          </p>
        </div>

        {/* Error Alert */}
        {errorMsg && (
          <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/80 flex items-start gap-2.5 text-xs text-rose-800 dark:text-rose-200 animate-in fade-in duration-200">
            <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Success / Generic Safe Response */}
        {submitted ? (
          <div className="space-y-5 animate-in fade-in duration-200 text-center">
            <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-900 dark:text-emerald-200 space-y-2">
              <CheckCircle2 className="w-6 h-6 text-emerald-600 dark:text-emerald-400 mx-auto" />
              <p className="font-semibold text-sm">Permintaan Telah Diterima</p>
              <p className="leading-relaxed">{successMessage}</p>
            </div>

            <Button
              type="button"
              variant="primary"
              size="lg"
              onClick={() => onNavigate('/auth/reset-password')}
              className="w-full font-bold cursor-pointer"
            >
              <span>Lanjut ke Form Reset Password (Demo)</span>
              <ArrowRight className="w-4 h-4 ml-1" />
            </Button>

            <button
              type="button"
              onClick={() => onNavigate('/auth/login')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Kembali ke Halaman Login</span>
            </button>
          </div>
        ) : (
          /* Input Form */
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Alamat Email Terdaftar
              </label>
              <input
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@email.com"
                className="w-full px-3.5 py-2.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-hidden focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all"
                required
              />
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              className="w-full font-bold shadow-md shadow-emerald-500/10 cursor-pointer"
              isLoading={isLoading}
            >
              <span>Kirim Tautan Pemulihan</span>
              <ArrowRight className="w-4 h-4 ml-1" />
            </Button>

            <div className="pt-2 text-center">
              <button
                type="button"
                onClick={() => onNavigate('/auth/login')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Ingat kata sandi? Masuk</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
