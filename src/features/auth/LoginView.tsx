import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { PasswordField } from '../../components/auth/PasswordField';
import { Button } from '../../components/ui/button';
import { Card, CardContent } from '../../components/ui/card';
import {
  ShieldCheck,
  Zap,
  ArrowRight,
  Sparkles,
  AlertCircle,
  Lock,
  UserCheck,
  Store,
  Award,
  Layers,
} from 'lucide-react';
import { UserRole } from '../../constants/roles';

export interface LoginViewProps {
  onNavigate: (route: string) => void;
  onSuccess?: () => void;
}

export function LoginView({ onNavigate, onSuccess }: LoginViewProps) {
  const { login, isLoading } = useAuth();

  const [identifier, setIdentifier] = useState('customer@gmail.com');
  const [password, setPassword] = useState('SmartPay2026!');
  const [rememberDevice, setRememberDevice] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!identifier.trim() || !password) {
      setErrorMessage('Silakan lengkapi email/nomor HP dan password.');
      return;
    }

    const result = await login({
      identifier,
      password,
      rememberDevice,
    });

    if (!result.success) {
      setErrorMessage(result.error?.message || 'Login gagal. Periksa kembali kredensial Anda.');
    } else {
      if (onSuccess) {
        onSuccess();
      } else {
        const targetRoute =
          result.user?.role === UserRole.SUPER_ADMIN || result.user?.role === UserRole.ADMIN
            ? '/admin'
            : result.user?.role === UserRole.MERCHANT
            ? '/merchant'
            : result.user?.role === UserRole.RESELLER
            ? '/reseller'
            : '/customer';
        onNavigate(targetRoute);
      }
    }
  };

  // Quick Demo Autofill Helper for sandbox testing
  const setDemoAccount = (email: string, pass: string) => {
    setIdentifier(email);
    setPassword(pass);
    setErrorMessage(null);
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center py-6 px-3 sm:px-6 max-w-6xl mx-auto">
      <div className="grid grid-cols-1 lg:grid-cols-12 w-full bg-white dark:bg-slate-950 rounded-2xl sm:rounded-3xl border border-slate-200/90 dark:border-slate-800 shadow-xl overflow-hidden">
        {/* Left Side: Brand & Value Proposition (Desktop only) */}
        <div className="hidden lg:flex lg:col-span-5 flex-col justify-between p-8 lg:p-10 bg-slate-900 text-white relative overflow-hidden border-r border-slate-800">
          <div className="absolute -right-20 -bottom-20 w-80 h-80 rounded-full bg-emerald-500/10 blur-3xl pointer-events-none" />
          <div className="absolute -left-20 -top-20 w-80 h-80 rounded-full bg-indigo-500/10 blur-3xl pointer-events-none" />

          {/* Top Logo & Branding */}
          <div className="relative z-10">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center font-black text-slate-950 text-base shadow-lg shadow-emerald-500/20">
                SP
              </div>
              <div>
                <h1 className="font-bold text-lg text-white flex items-center gap-2">
                  SmartPay
                  <span className="text-[10px] font-bold text-emerald-400 bg-emerald-950/80 px-2 py-0.5 rounded-full border border-emerald-800/60">
                    ENTERPRISE
                  </span>
                </h1>
                <p className="text-xs text-slate-400">Payment Gateway & PPOB H2H</p>
              </div>
            </div>

            <div className="space-y-4 my-8">
              <h2 className="text-2xl font-bold tracking-tight text-white leading-snug">
                Satu Platform Finansial Digital & PPOB Terpadu
              </h2>
              <p className="text-xs text-slate-300 leading-relaxed">
                Kelola transaksi QRIS, Virtual Account, Pulsa, Token PLN, Tagihan, Tiket Travel,
                hingga Keagenan Reseller dengan integrasi multi-agregator tercepat.
              </p>
            </div>

            {/* Value Points */}
            <div className="space-y-3 pt-2">
              <div className="flex items-center gap-3 text-xs text-slate-300">
                <div className="w-6 h-6 rounded-lg bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
                  <ShieldCheck className="w-3.5 h-3.5" />
                </div>
                <span>Standar Keamanan BI & ASPI Compliant (Bank Level)</span>
              </div>
              <div className="flex items-center gap-3 text-xs text-slate-300">
                <div className="w-6 h-6 rounded-lg bg-teal-500/20 border border-teal-500/30 flex items-center justify-center text-teal-400 shrink-0">
                  <Zap className="w-3.5 h-3.5" />
                </div>
                <span>Routing Otomatis H2H (Digiflazz, IAK, Tripay)</span>
              </div>
              <div className="flex items-center gap-3 text-xs text-slate-300">
                <div className="w-6 h-6 rounded-lg bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400 shrink-0">
                  <Sparkles className="w-3.5 h-3.5" />
                </div>
                <span>Asisten Keuangan Cerdas Didukung Smart AI</span>
              </div>
            </div>
          </div>

          {/* Bottom Security Note */}
          <div className="pt-8 border-t border-slate-800 text-[11px] text-slate-400 flex items-center justify-between">
            <span>Enkripsi TLS 1.3 & Argon2/Bcrypt</span>
            <span className="text-emerald-400 font-mono">99.98% SLA</span>
          </div>
        </div>

        {/* Right Side: Login Form */}
        <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-center">
          <div className="max-w-md w-full mx-auto space-y-6">
            {/* Header Text */}
            <div className="space-y-1">
              <div className="lg:hidden flex items-center gap-2 mb-4">
                <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center font-black text-slate-950 text-xs">
                  SP
                </div>
                <span className="font-bold text-base text-slate-900 dark:text-white">SmartPay PRO</span>
              </div>

              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                Selamat Datang Kembali
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                Masuk ke akun SmartPay Anda untuk melanjutkan transaksi.
              </p>
            </div>

            {/* Error Notification Alert */}
            {errorMessage && (
              <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/80 flex items-start gap-2.5 text-xs text-rose-800 dark:text-rose-200 animate-in fade-in duration-200">
                <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                <span className="leading-relaxed">{errorMessage}</span>
              </div>
            )}

            {/* Main Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Email atau Nomor Handphone
                </label>
                <input
                  type="text"
                  autoComplete="username"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="nama@email.com atau 08123456789"
                  className="w-full px-3.5 py-2.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-hidden focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all"
                  required
                />
              </div>

              <div className="space-y-1">
                <PasswordField
                  label="Password"
                  id="login-password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan password Anda"
                  required
                />
              </div>

              {/* Options: Remember & Forgot Password */}
              <div className="flex items-center justify-between text-xs pt-1">
                <label className="flex items-center gap-2 cursor-pointer select-none text-slate-600 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={rememberDevice}
                    onChange={(e) => setRememberDevice(e.target.checked)}
                    className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 border-slate-300 dark:border-slate-700"
                  />
                  <span>Ingat perangkat ini</span>
                </label>

                <button
                  type="button"
                  onClick={() => onNavigate('/auth/forgot-password')}
                  className="text-emerald-600 dark:text-emerald-400 hover:underline font-semibold cursor-pointer"
                >
                  Lupa Password?
                </button>
              </div>

              {/* Submit Action */}
              <Button
                type="submit"
                variant="primary"
                size="lg"
                className="w-full font-bold shadow-md shadow-emerald-500/10 cursor-pointer mt-2"
                isLoading={isLoading}
              >
                <span>Masuk ke Akun</span>
                <ArrowRight className="w-4 h-4 ml-1" />
              </Button>
            </form>

            {/* Sandbox Demo Fast Login Section */}
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
              <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-2 uppercase tracking-wider">
                🧪 Sandbox Demo Quick Fill:
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setDemoAccount('customer@gmail.com', 'SmartPay2026!')}
                  className="px-2.5 py-1.5 rounded-lg text-xs bg-slate-100 dark:bg-slate-900 hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center gap-1.5 transition-colors cursor-pointer border border-slate-200 dark:border-slate-800"
                >
                  <UserCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                  <span className="truncate">Customer</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDemoAccount('merchant@tokoberkah.com', 'SmartPay2026!')}
                  className="px-2.5 py-1.5 rounded-lg text-xs bg-slate-100 dark:bg-slate-900 hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center gap-1.5 transition-colors cursor-pointer border border-slate-200 dark:border-slate-800"
                >
                  <Store className="w-3.5 h-3.5 text-teal-500 shrink-0" />
                  <span className="truncate">Merchant</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDemoAccount('reseller@indomedia.id', 'SmartPay2026!')}
                  className="px-2.5 py-1.5 rounded-lg text-xs bg-slate-100 dark:bg-slate-900 hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center gap-1.5 transition-colors cursor-pointer border border-slate-200 dark:border-slate-800"
                >
                  <Award className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                  <span className="truncate">Reseller</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDemoAccount('admin@smartpay.id', 'SmartPay2026!')}
                  className="px-2.5 py-1.5 rounded-lg text-xs bg-slate-100 dark:bg-slate-900 hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center gap-1.5 transition-colors cursor-pointer border border-slate-200 dark:border-slate-800"
                >
                  <Layers className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                  <span className="truncate">Admin H2H</span>
                </button>
              </div>
            </div>

            {/* Bottom Register Prompt */}
            <div className="text-center text-xs text-slate-500 dark:text-slate-400">
              Belum memiliki akun SmartPay?{' '}
              <button
                type="button"
                onClick={() => onNavigate('/auth/register')}
                className="text-emerald-600 dark:text-emerald-400 font-bold hover:underline cursor-pointer"
              >
                Daftar Sekarang
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
