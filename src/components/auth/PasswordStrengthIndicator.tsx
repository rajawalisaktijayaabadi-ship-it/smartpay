import React from 'react';
import { evaluatePasswordStrength } from '../../auth/utils/password';
import { Check, X, ShieldCheck } from 'lucide-react';

export interface PasswordStrengthIndicatorProps {
  password?: string;
  showFeedback?: boolean;
}

export function PasswordStrengthIndicator({ password = '', showFeedback = true }: PasswordStrengthIndicatorProps) {
  if (!password) return null;

  const result = evaluatePasswordStrength(password);

  const getScoreColor = () => {
    switch (result.score) {
      case 4:
        return 'bg-emerald-500';
      case 3:
        return 'bg-teal-500';
      case 2:
        return 'bg-amber-500';
      case 1:
      default:
        return 'bg-rose-500';
    }
  };

  const getRatingLabel = () => {
    switch (result.rating) {
      case 'STRONG':
        return { text: 'Sangat Kuat', color: 'text-emerald-600 dark:text-emerald-400' };
      case 'GOOD':
        return { text: 'Kuat', color: 'text-teal-600 dark:text-teal-400' };
      case 'FAIR':
        return { text: 'Sedang', color: 'text-amber-600 dark:text-amber-400' };
      case 'WEAK':
      default:
        return { text: 'Lemah', color: 'text-rose-600 dark:text-rose-400' };
    }
  };

  const label = getRatingLabel();

  return (
    <div className="space-y-2 pt-1 animate-in fade-in duration-200">
      {/* 4-Segment Progress Bar */}
      <div className="flex items-center justify-between text-[11px] font-semibold">
        <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1">
          <ShieldCheck className="w-3.5 h-3.5" />
          Kekuatan Password:
        </span>
        <span className={`font-bold ${label.color}`}>{label.text}</span>
      </div>

      <div className="grid grid-cols-4 gap-1.5 h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden p-0.5">
        {[1, 2, 3, 4].map((step) => (
          <div
            key={step}
            className={`h-full rounded-full transition-all duration-300 ${
              step <= result.score ? getScoreColor() : 'bg-transparent'
            }`}
          />
        ))}
      </div>

      {/* Rules Criteria Check */}
      {showFeedback && (
        <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-[10px] text-slate-500 dark:text-slate-400 pt-1">
          <div className="flex items-center gap-1">
            {result.hasMinLength ? (
              <Check className="w-3 h-3 text-emerald-500 shrink-0" />
            ) : (
              <X className="w-3 h-3 text-slate-400 shrink-0" />
            )}
            <span>Min. 8 karakter</span>
          </div>

          <div className="flex items-center gap-1">
            {result.hasUppercase && result.hasLowercase ? (
              <Check className="w-3 h-3 text-emerald-500 shrink-0" />
            ) : (
              <X className="w-3 h-3 text-slate-400 shrink-0" />
            )}
            <span>Huruf besar & kecil</span>
          </div>

          <div className="flex items-center gap-1">
            {result.hasNumber ? (
              <Check className="w-3 h-3 text-emerald-500 shrink-0" />
            ) : (
              <X className="w-3 h-3 text-slate-400 shrink-0" />
            )}
            <span>Mengandung angka</span>
          </div>

          <div className="flex items-center gap-1">
            {result.hasSpecialChar ? (
              <Check className="w-3 h-3 text-emerald-500 shrink-0" />
            ) : (
              <X className="w-3 h-3 text-slate-400 shrink-0" />
            )}
            <span>Simbol / karakter khusus</span>
          </div>
        </div>
      )}
    </div>
  );
}
