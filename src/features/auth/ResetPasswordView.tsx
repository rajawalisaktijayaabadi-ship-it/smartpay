import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { PasswordField } from '../../components/auth/PasswordField';
import { PasswordStrengthIndicator } from '../../components/auth/PasswordStrengthIndicator';
import { Button } from '../../components/ui/button';
import { validateResetPassword } from '../../auth/schemas/auth.schema';
import { Lock, CheckCircle2, ArrowRight, AlertCircle } from 'lucide-react';

export interface ResetPasswordViewProps {
  onNavigate: (route: string) => void;
}

export function ResetPasswordView({ onNavigate }: ResetPasswordViewProps) {
  const { resetPassword, isLoading } = useAuth();

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setGeneralError(null);

    const validation = validateResetPassword({ newPassword, confirmPassword });
    if (!validation.isValid) {
      setErrors(validation.errors as Record<string, string>);
      return;
    }

    const res = await resetPassword({
      newPassword,
      confirmPassword,
    });

    if (!res.success) {
      setGeneralError(res.error || 'Gagal memperbarui password.');
    } else {
      setIsSuccess(true);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center py-6 px-3 sm:px-6 max-w-md mx-auto">
      <div className="w-full bg-white dark:bg-slate-950 rounded-2xl sm:rounded-3xl border border-slate-200/90 dark:border-slate-800 shadow-xl p-6 sm:p-10 space-y-6">
        {/* Icon & Title */}
        <div className="w-14 h-14 rounded-2xl bg-emerald-50 dark:bg-emerald-950/80 border border-emerald-200 dark:border-emerald-800/80 flex items-center justify-center mx-auto text-emerald-600 dark:text-emerald-400 shadow-xs">
          <Lock className="w-7 h-7" />
        </div>

        <div className="text-center space-y-1.5">
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Atur Ulang Kata Sandi
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Buat kata sandi baru yang kuat dan belum pernah digunakan sebelumnya.
          </p>
        </div>

        {/* Error Alert */}
        {generalError && (
          <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/80 flex items-start gap-2.5 text-xs text-rose-800 dark:text-rose-200 animate-in fade-in duration-200">
            <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
            <span>{generalError}</span>
          </div>
        )}

        {/* Success State */}
        {isSuccess ? (
          <div className="space-y-5 text-center animate-in fade-in duration-200">
            <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-900 dark:text-emerald-200 space-y-2">
              <CheckCircle2 className="w-8 h-8 text-emerald-600 dark:text-emerald-400 mx-auto" />
              <p className="font-bold text-sm">Kata Sandi Berhasil Diperbarui</p>
              <p className="leading-relaxed">
                Anda sekarang dapat masuk ke akun SmartPay dengan kata sandi baru Anda.
              </p>
            </div>

            <Button
              type="button"
              variant="primary"
              size="lg"
              onClick={() => onNavigate('/auth/login')}
              className="w-full font-bold cursor-pointer"
            >
              <span>Masuk Sekarang</span>
              <ArrowRight className="w-4 h-4 ml-1" />
            </Button>
          </div>
        ) : (
          /* Form */
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <PasswordField
                label="Kata Sandi Baru"
                id="reset-new-password"
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => {
                  setNewPassword(e.target.value);
                  if (errors.newPassword) setErrors((prev) => ({ ...prev, newPassword: '' }));
                }}
                placeholder="Minimal 8 karakter unik"
                error={errors.newPassword}
                required
              />
              <PasswordStrengthIndicator password={newPassword} />
            </div>

            <div className="space-y-1.5">
              <PasswordField
                label="Konfirmasi Kata Sandi Baru"
                id="reset-confirm-password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  if (errors.confirmPassword) setErrors((prev) => ({ ...prev, confirmPassword: '' }));
                }}
                placeholder="Ulangi kata sandi baru"
                error={errors.confirmPassword}
                required
              />
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              className="w-full font-bold shadow-md shadow-emerald-500/10 cursor-pointer pt-2"
              isLoading={isLoading}
            >
              <span>Perbarui Kata Sandi</span>
              <ArrowRight className="w-4 h-4 ml-1" />
            </Button>

            <div className="text-center pt-1">
              <button
                type="button"
                onClick={() => onNavigate('/auth/login')}
                className="text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 underline cursor-pointer"
              >
                Batal dan kembali ke Login
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
