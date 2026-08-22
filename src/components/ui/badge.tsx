import React from 'react';
import { cn } from '../../utils/cn';
import { CheckCircle2, Clock, AlertTriangle, XCircle, RefreshCcw, Sparkles, Ban } from 'lucide-react';

export interface BadgeProps {
  children?: React.ReactNode;
  className?: string;
  variant?: 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'premium' | 'ai' | 'outline';
  size?: 'sm' | 'md' | 'lg';
  dot?: boolean;
  style?: React.CSSProperties;
  onClick?: () => void;
}

export function Badge({
  className,
  variant = 'neutral',
  size = 'md',
  dot = false,
  children,
  style,
  onClick,
}: BadgeProps) {
  const variants = {
    neutral:
      'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700',
    success:
      'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
    warning:
      'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 border-amber-200 dark:border-amber-800',
    danger:
      'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border-rose-200 dark:border-rose-800',
    info:
      'bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300 border-sky-200 dark:border-sky-800',
    premium:
      'bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-300 border-amber-300 dark:border-amber-700 font-semibold',
    ai:
      'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800',
    outline:
      'bg-transparent text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700',
  };

  const dotColors = {
    neutral: 'bg-slate-500',
    success: 'bg-emerald-500',
    warning: 'bg-amber-500',
    danger: 'bg-rose-500',
    info: 'bg-sky-500',
    premium: 'bg-amber-500',
    ai: 'bg-indigo-500',
    outline: 'bg-slate-400',
  };

  const sizes = {
    sm: 'text-[10px] px-2 py-0.5 gap-1',
    md: 'text-xs px-2.5 py-0.5 gap-1.5',
    lg: 'text-xs px-3 py-1 gap-2 font-semibold',
  };

  return (
    <span
      style={style}
      onClick={onClick}
      className={cn(
        'inline-flex items-center rounded-full font-medium border transition-colors select-none',
        variants[variant],
        sizes[size],
        className
      )}
    >
      {dot && (
        <span
          className={cn(
            'w-1.5 h-1.5 rounded-full shrink-0 animate-pulse',
            dotColors[variant]
          )}
        />
      )}
      {children}
    </span>
  );
}

export type TransactionStatusType =
  | 'PENDING'
  | 'UNPAID'
  | 'PROCESSING'
  | 'INITIATED'
  | 'SUCCESS'
  | 'PAID'
  | 'COMPLETED'
  | 'FAILED'
  | 'REJECTED'
  | 'EXPIRED'
  | 'CANCELLED'
  | 'REFUNDED';

export function StatusBadge({ status, size = 'md' }: { status: string; size?: 'sm' | 'md' | 'lg' }) {
  const norm = status.toUpperCase();

  switch (norm) {
    case 'SUCCESS':
    case 'PAID':
    case 'COMPLETED':
      return (
        <Badge variant="success" size={size}>
          <CheckCircle2 className="w-3 h-3 shrink-0" />
          <span>Berhasil</span>
        </Badge>
      );
    case 'PENDING':
    case 'UNPAID':
      return (
        <Badge variant="warning" size={size}>
          <Clock className="w-3 h-3 shrink-0" />
          <span>Menunggu</span>
        </Badge>
      );
    case 'PROCESSING':
    case 'INITIATED':
      return (
        <Badge variant="info" size={size}>
          <RefreshCcw className="w-3 h-3 shrink-0 animate-spin" />
          <span>Diproses</span>
        </Badge>
      );
    case 'FAILED':
    case 'REJECTED':
      return (
        <Badge variant="danger" size={size}>
          <XCircle className="w-3 h-3 shrink-0" />
          <span>Gagal</span>
        </Badge>
      );
    case 'EXPIRED':
      return (
        <Badge variant="neutral" size={size}>
          <AlertTriangle className="w-3 h-3 shrink-0" />
          <span>Kadaluarsa</span>
        </Badge>
      );
    case 'CANCELLED':
      return (
        <Badge variant="outline" size={size}>
          <Ban className="w-3 h-3 shrink-0" />
          <span>Dibatalkan</span>
        </Badge>
      );
    case 'REFUNDED':
      return (
        <Badge variant="ai" size={size}>
          <RefreshCcw className="w-3 h-3 shrink-0" />
          <span>Refund</span>
        </Badge>
      );
    default:
      return (
        <Badge variant="neutral" size={size}>
          <span>{status}</span>
        </Badge>
      );
  }
}
