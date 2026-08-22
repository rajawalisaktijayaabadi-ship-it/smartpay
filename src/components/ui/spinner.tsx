import React from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '../../utils/cn';

export interface SpinnerProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  label?: string;
}

export function Spinner({ size = 'md', className, label }: SpinnerProps) {
  const sizes = {
    sm: 'w-4 h-4',
    md: 'w-6 h-6',
    lg: 'w-8 h-8',
    xl: 'w-12 h-12',
  };

  return (
    <div className="inline-flex flex-col items-center justify-center gap-2">
      <Loader2 className={cn('animate-spin text-indigo-600 dark:text-indigo-400', sizes[size], className)} />
      {label && <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">{label}</p>}
    </div>
  );
}

export function LoadingOverlay({ message = 'Memproses transaksi...' }: { message?: string }) {
  return (
    <div className="fixed inset-0 z-[1600] bg-slate-950/60 backdrop-blur-xs flex flex-col items-center justify-center p-4">
      <div className="p-6 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 flex flex-col items-center gap-3 max-w-xs text-center animate-in zoom-in-95">
        <Spinner size="lg" />
        <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{message}</p>
        <p className="text-xs text-slate-500 dark:text-slate-400">Harap jangan menutup atau menyegarkan halaman ini.</p>
      </div>
    </div>
  );
}
