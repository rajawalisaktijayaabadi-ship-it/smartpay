import React from 'react';
import { cn } from '../../utils/cn';
import { CheckCircle2, ArrowRight } from 'lucide-react';
import { Button } from './button';

export interface SuccessStateProps {
  title?: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  secondaryActionLabel?: string;
  onSecondaryAction?: () => void;
  className?: string;
  children?: React.ReactNode;
}

export function SuccessState({
  title = 'Transaksi Berhasil!',
  description = 'Permintaan Anda telah berhasil diproses oleh sistem.',
  actionLabel,
  onAction,
  secondaryActionLabel,
  onSecondaryAction,
  className,
  children,
}: SuccessStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center p-8 sm:p-12 text-center rounded-2xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/30 dark:bg-emerald-950/20',
        className
      )}
    >
      <div className="w-14 h-14 rounded-2xl bg-emerald-100 dark:bg-emerald-900/50 flex items-center justify-center text-emerald-600 dark:text-emerald-400 mb-4 animate-in zoom-in-75">
        <CheckCircle2 className="w-8 h-8" />
      </div>
      <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 tracking-tight">
        {title}
      </h3>
      <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 max-w-sm leading-relaxed">
        {description}
      </p>

      {children && <div className="w-full max-w-md my-5 text-left">{children}</div>}

      <div className="flex flex-wrap items-center justify-center gap-3 mt-5">
        {secondaryActionLabel && onSecondaryAction && (
          <Button variant="outline" size="sm" onClick={onSecondaryAction}>
            {secondaryActionLabel}
          </Button>
        )}
        {actionLabel && onAction && (
          <Button
            size="sm"
            onClick={onAction}
            rightIcon={<ArrowRight className="w-4 h-4" />}
          >
            {actionLabel}
          </Button>
        )}
      </div>
    </div>
  );
}
