import React, { useState } from 'react';
import { AlertTriangle, Info, X, ChevronRight } from 'lucide-react';
import { Button } from '../ui/button';

export interface MaintenanceBannerProps {
  title?: string;
  message?: string;
  type?: 'warning' | 'info' | 'critical';
  dismissible?: boolean;
  actionLabel?: string;
  onAction?: () => void;
}

export function MaintenanceBanner({
  title = 'Jadwal Pemeliharaan Server Agregator H2H',
  message = 'Sistem agregator IAK akan melakukan maintenance pada pukul 23:00 - 01:00 WIB. Transaksi akan otomatis dialihkan (failover) ke Digiflazz & Tripay.',
  type = 'info',
  dismissible = true,
  actionLabel = 'Lihat Status SLA',
  onAction,
}: MaintenanceBannerProps) {
  const [isVisible, setIsVisible] = useState(true);

  if (!isVisible) return null;

  const styles = {
    info: 'bg-indigo-50 dark:bg-indigo-950/70 border-indigo-200 dark:border-indigo-800 text-indigo-900 dark:text-indigo-200',
    warning: 'bg-amber-50 dark:bg-amber-950/70 border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200',
    critical: 'bg-rose-50 dark:bg-rose-950/70 border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-200',
  };

  const iconColors = {
    info: 'text-indigo-600 dark:text-indigo-400',
    warning: 'text-amber-600 dark:text-amber-400',
    critical: 'text-rose-600 dark:text-rose-400',
  };

  return (
    <div
      className={`w-full border-b px-4 py-2.5 flex items-center justify-between gap-3 text-xs transition-all ${styles[type]}`}
      role="alert"
    >
      <div className="flex items-center gap-2.5 max-w-5xl mx-auto flex-1">
        <div className={`shrink-0 ${iconColors[type]}`}>
          {type === 'critical' ? (
            <AlertTriangle className="w-4 h-4" />
          ) : (
            <Info className="w-4 h-4" />
          )}
        </div>
        <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2">
          <span className="font-bold">{title}:</span>
          <span className="text-slate-600 dark:text-slate-300 line-clamp-1">{message}</span>
        </div>
        {actionLabel && (
          <button
            type="button"
            onClick={onAction}
            className="text-[11px] font-bold underline hover:opacity-80 ml-auto shrink-0 cursor-pointer hidden sm:inline"
          >
            {actionLabel}
          </button>
        )}
      </div>

      {dismissible && (
        <button
          type="button"
          onClick={() => setIsVisible(false)}
          className="p-1 hover:bg-black/5 dark:hover:bg-white/5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
          aria-label="Tutup Banner"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
}
