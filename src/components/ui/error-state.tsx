import React from 'react';
import { cn } from '../../utils/cn';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { Button } from './button';

export interface ErrorStateProps {
  title?: string;
  description?: string;
  onRetry?: () => void;
  retryLabel?: string;
  className?: string;
  icon?: React.ReactNode;
}

export function ErrorState({
  title = 'Data Gagal Dimuat',
  description = 'Terjadi kesalahan saat memproses data. Silakan periksa koneksi internet Anda dan coba beberapa saat lagi.',
  onRetry,
  retryLabel = 'Coba Lagi',
  className,
  icon,
}: ErrorStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center p-8 sm:p-12 text-center rounded-2xl border border-rose-200/80 dark:border-rose-900/60 bg-rose-50/40 dark:bg-rose-950/20',
        className
      )}
    >
      <div className="w-12 h-12 rounded-2xl bg-rose-100 dark:bg-rose-900/50 flex items-center justify-center text-rose-600 dark:text-rose-400 mb-4">
        {icon || <AlertTriangle className="w-6 h-6" />}
      </div>
      <h4 className="text-base font-bold text-slate-900 dark:text-slate-100 tracking-tight">
        {title}
      </h4>
      <p className="text-xs text-slate-600 dark:text-slate-400 mt-1.5 max-w-md leading-relaxed">
        {description}
      </p>
      {onRetry && (
        <div className="mt-5">
          <Button
            size="sm"
            variant="outline"
            onClick={onRetry}
            leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
          >
            {retryLabel}
          </Button>
        </div>
      )}
    </div>
  );
}
