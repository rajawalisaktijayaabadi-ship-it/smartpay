import React from 'react';
import { ArrowRight, CheckCircle2, AlertTriangle, Shield, Sparkles } from 'lucide-react';
import { ProfileCompletionScore } from '../../types/profile';
import { Button } from '../ui/button';

interface ProfileCompletionBarProps {
  score: ProfileCompletionScore;
  onNavigate: (route: string) => void;
}

export function ProfileCompletionBar({ score, onNavigate }: ProfileCompletionBarProps) {
  const getScoreColor = (percent: number) => {
    if (percent >= 80) return 'from-emerald-500 to-teal-500';
    if (percent >= 50) return 'from-amber-500 to-orange-500';
    return 'from-rose-500 to-red-500';
  };

  return (
    <div className="p-5 md:p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Kelengkapan Akun & Keamanan
            </h3>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
              {score.overallPercentage}% Selesai
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Lengkapi data profil, verifikasi KYC, dan aktifkan 2FA untuk memaksimalkan limit transaksi Anda.
          </p>
        </div>

        {score.overallPercentage < 100 && score.missingItems.length > 0 && (
          <Button
            size="sm"
            onClick={() => onNavigate(score.missingItems[0].actionRoute)}
            className="bg-indigo-600 hover:bg-indigo-500 text-white shrink-0"
            rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
          >
            Lengkapi Sekarang
          </Button>
        )}
      </div>

      {/* Main Progress Bar */}
      <div className="h-3 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden p-0.5">
        <div
          className={`h-full rounded-full bg-gradient-to-r ${getScoreColor(score.overallPercentage)} transition-all duration-700 ease-out`}
          style={{ width: `${score.overallPercentage}%` }}
        />
      </div>

      {/* Sub-breakdown: Profile, KYC, Security */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
        <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-500 dark:text-slate-400 font-medium">Profil Personal</span>
            <span className="font-bold text-slate-900 dark:text-slate-100 font-mono">{score.profilePercentage}%</span>
          </div>
          <div className="h-1.5 w-full bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden mt-2">
            <div
              className="h-full bg-blue-500 rounded-full transition-all duration-500"
              style={{ width: `${score.profilePercentage}%` }}
            />
          </div>
        </div>

        <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-500 dark:text-slate-400 font-medium">Verifikasi KYC</span>
            <span className="font-bold text-slate-900 dark:text-slate-100 font-mono">{score.kycPercentage}%</span>
          </div>
          <div className="h-1.5 w-full bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden mt-2">
            <div
              className="h-full bg-indigo-500 rounded-full transition-all duration-500"
              style={{ width: `${score.kycPercentage}%` }}
            />
          </div>
        </div>

        <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-500 dark:text-slate-400 font-medium">Keamanan & 2FA</span>
            <span className="font-bold text-slate-900 dark:text-slate-100 font-mono">{score.securityPercentage}%</span>
          </div>
          <div className="h-1.5 w-full bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden mt-2">
            <div
              className="h-full bg-emerald-500 rounded-full transition-all duration-500"
              style={{ width: `${score.securityPercentage}%` }}
            />
          </div>
        </div>
      </div>

      {/* Missing items checklist */}
      {score.missingItems.length > 0 && (
        <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80">
          <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
            Langkah yang direkomendasikan selanjutnya:
          </div>
          <div className="space-y-1.5">
            {score.missingItems.slice(0, 3).map((item, idx) => (
              <button
                key={idx}
                onClick={() => onNavigate(item.actionRoute)}
                className="w-full flex items-center justify-between p-2 rounded-xl bg-slate-50/80 dark:bg-slate-800/40 hover:bg-slate-100 dark:hover:bg-slate-800 text-left text-xs transition-colors cursor-pointer border border-transparent hover:border-slate-200 dark:hover:border-slate-700"
              >
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                  <span className="text-slate-700 dark:text-slate-300">{item.label}</span>
                </div>
                <ArrowRight className="w-3 h-3 text-slate-400" />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
