import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { PasswordField } from '../../components/auth/PasswordField';
import { PasswordStrengthIndicator } from '../../components/auth/PasswordStrengthIndicator';
import { Button } from '../../components/ui/button';
import { validateRegister } from '../../auth/schemas/auth.schema';
import { ShieldCheck, ArrowRight, AlertCircle, CheckCircle2, Lock } from 'lucide-react';
import { UserRole } from '../../constants/roles';

export interface RegisterViewProps {
  onNavigate: (route: string) => void;
  onSuccess?: () => void;
}

export function RegisterView({ onNavigate, onSuccess }: RegisterViewProps) {
  const { register, isLoading } = useAuth();

  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    agreeTerms: false,
    agreePrivacy: false,
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [generalError, setGeneralError] = useState<string | null>(null);

  const handleChange = (field: string, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setGeneralError(null);

    const validation = validateRegister(formData);
    if (!validation.isValid) {
      setErrors(validation.errors as Record<string, string>);
      return;
    }

    const result = await register({
      ...formData,
      role: UserRole.CUSTOMER, // Always defaults to standard Customer
    });

    if (!result.success) {
      setGeneralError(result.error?.message || 'Pendaftaran gagal. Silakan periksa kembali formulir.');
    } else {
      if (result.requiresPhoneVerification || result.requiresOtp) {
        onNavigate('/auth/verify-otp');
      } else if (result.requiresEmailVerification) {
        onNavigate('/auth/verify-email');
      } else {
        if (onSuccess) onSuccess();
        else onNavigate('/customer');
      }
    }
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center py-6 px-3 sm:px-6 max-w-4xl mx-auto">
      <div className="w-full bg-white dark:bg-slate-950 rounded-2xl sm:rounded-3xl border border-slate-200/90 dark:border-slate-800 shadow-xl p-6 sm:p-10">
        <div className="max-w-xl mx-auto space-y-6">
          {/* Header */}
          <div className="text-center space-y-1.5">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 text-xs font-semibold border border-emerald-200 dark:border-emerald-800">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Registrasi Akun Baru</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              Buka Akun SmartPay
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              Nikmati kemudahan transaksi multi-agregator, PPOB, QRIS, dan agen dalam satu ekosistem.
            </p>
          </div>

          {/* General Error Banner */}
          {generalError && (
            <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/80 flex items-start gap-2.5 text-xs text-rose-800 dark:text-rose-200 animate-in fade-in duration-200">
              <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
              <span className="leading-relaxed">{generalError}</span>
            </div>
          )}

          {/* Registration Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Full Name */}
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Nama Lengkap Sesuai KTP
              </label>
              <input
                type="text"
                value={formData.fullName}
                onChange={(e) => handleChange('fullName', e.target.value)}
                placeholder="Contoh: Ahmad Fauzi Pratama"
                className={`w-full px-3.5 py-2.5 bg-white dark:bg-slate-900 border rounded-xl text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-hidden transition-all ${
                  errors.fullName
                    ? 'border-rose-500 ring-2 ring-rose-500/20'
                    : 'border-slate-300 dark:border-slate-700 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20'
                }`}
                required
              />
              {errors.fullName && <p className="text-xs text-rose-600 dark:text-rose-400">{errors.fullName}</p>}
            </div>

            {/* Email and Phone Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Alamat Email Aktif
                </label>
                <input
                  type="email"
                  autoComplete="email"
                  value={formData.email}
                  onChange={(e) => handleChange('email', e.target.value)}
                  placeholder="nama@email.com"
                  className={`w-full px-3.5 py-2.5 bg-white dark:bg-slate-900 border rounded-xl text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-hidden transition-all ${
                    errors.email
                      ? 'border-rose-500 ring-2 ring-rose-500/20'
                      : 'border-slate-300 dark:border-slate-700 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20'
                  }`}
                  required
                />
                {errors.email && <p className="text-xs text-rose-600 dark:text-rose-400">{errors.email}</p>}
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Nomor Handphone (WhatsApp)
                </label>
                <input
                  type="tel"
                  autoComplete="tel"
                  value={formData.phone}
                  onChange={(e) => handleChange('phone', e.target.value)}
                  placeholder="081234567890"
                  className={`w-full px-3.5 py-2.5 bg-white dark:bg-slate-900 border rounded-xl text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-hidden transition-all ${
                    errors.phone
                      ? 'border-rose-500 ring-2 ring-rose-500/20'
                      : 'border-slate-300 dark:border-slate-700 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20'
                  }`}
                  required
                />
                {errors.phone && <p className="text-xs text-rose-600 dark:text-rose-400">{errors.phone}</p>}
              </div>
            </div>

            {/* Password Field + Strength Meter */}
            <div className="space-y-1.5">
              <PasswordField
                label="Kata Sandi (Password)"
                id="register-password"
                autoComplete="new-password"
                value={formData.password}
                onChange={(e) => handleChange('password', e.target.value)}
                placeholder="Minimal 8 karakter unik"
                error={errors.password}
                required
              />
              <PasswordStrengthIndicator password={formData.password} />
            </div>

            {/* Confirm Password */}
            <div className="space-y-1.5">
              <PasswordField
                label="Konfirmasi Kata Sandi"
                id="register-confirm-password"
                autoComplete="new-password"
                value={formData.confirmPassword}
                onChange={(e) => handleChange('confirmPassword', e.target.value)}
                placeholder="Ulangi kata sandi di atas"
                error={errors.confirmPassword}
                required
              />
            </div>

            {/* Terms and Privacy Policy Consent */}
            <div className="space-y-2 pt-2 text-xs text-slate-600 dark:text-slate-300 border-t border-slate-200 dark:border-slate-800">
              <label className="flex items-start gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={formData.agreeTerms}
                  onChange={(e) => handleChange('agreeTerms', e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 border-slate-300 dark:border-slate-700 shrink-0"
                />
                <span>
                  Saya menyetujui{' '}
                  <span className="text-emerald-600 dark:text-emerald-400 font-semibold underline">
                    Syarat & Ketentuan Layanan
                  </span>{' '}
                  SmartPay Indonesia.
                </span>
              </label>
              {errors.agreeTerms && <p className="text-xs text-rose-600 dark:text-rose-400 pl-6">{errors.agreeTerms}</p>}

              <label className="flex items-start gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={formData.agreePrivacy}
                  onChange={(e) => handleChange('agreePrivacy', e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 border-slate-300 dark:border-slate-700 shrink-0"
                />
                <span>
                  Saya menyetujui{' '}
                  <span className="text-emerald-600 dark:text-emerald-400 font-semibold underline">
                    Kebijakan Privasi
                  </span>{' '}
                  dan pemrosesan data identitas.
                </span>
              </label>
              {errors.agreePrivacy && <p className="text-xs text-rose-600 dark:text-rose-400 pl-6">{errors.agreePrivacy}</p>}
            </div>

            {/* Submit Button */}
            <Button
              type="submit"
              variant="primary"
              size="lg"
              className="w-full font-bold shadow-md shadow-emerald-500/10 cursor-pointer pt-3"
              isLoading={isLoading}
            >
              <span>Daftar Sekarang</span>
              <ArrowRight className="w-4 h-4 ml-1" />
            </Button>
          </form>

          {/* Login Prompt */}
          <div className="text-center text-xs text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-200 dark:border-slate-800">
            Sudah memiliki akun?{' '}
            <button
              type="button"
              onClick={() => onNavigate('/auth/login')}
              className="text-emerald-600 dark:text-emerald-400 font-bold hover:underline cursor-pointer"
            >
              Masuk ke Akun
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
