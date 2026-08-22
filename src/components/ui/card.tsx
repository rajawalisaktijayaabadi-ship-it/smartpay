import React, { useState } from 'react';
import { cn } from '../../utils/cn';
import { TrendingUp, TrendingDown, Eye, EyeOff, Plus, ArrowUpRight, ArrowDownLeft, ShieldCheck, Zap } from 'lucide-react';
import { formatRupiah } from '../../utils/formatting/currency';
import { Badge } from './badge';
import { Button } from './button';

export function Card({
  className,
  children,
  variant = 'default',
  ...props
}: React.HTMLAttributes<HTMLDivElement> & { variant?: 'default' | 'elevated' | 'subtle' | 'gradient' | 'interactive' }) {
  const variants = {
    default: 'bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800/90 shadow-xs',
    elevated: 'bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-md',
    subtle: 'bg-slate-50/80 dark:bg-slate-900/50 border border-slate-200/60 dark:border-slate-800/50',
    gradient: 'bg-gradient-to-br from-slate-900 via-slate-800 to-indigo-950 text-white border border-slate-800 shadow-lg',
    interactive: 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs hover:border-indigo-500/50 dark:hover:border-indigo-500/50 hover:shadow-sm transition-all duration-200 cursor-pointer',
  };

  return (
    <div
      className={cn(
        'rounded-2xl transition-all duration-150 overflow-hidden',
        variants[variant],
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({ className, children, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn('p-5 sm:p-6 border-b border-slate-100 dark:border-slate-800/80', className)} {...props}>
      {children}
    </div>
  );
}

export function CardTitle({ className, children, ...props }: React.HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3 className={cn('text-base font-semibold text-slate-900 dark:text-slate-100 tracking-tight', className)} {...props}>
      {children}
    </h3>
  );
}

export function CardDescription({ className, children, ...props }: React.HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p className={cn('text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed', className)} {...props}>
      {children}
    </p>
  );
}

export function CardContent({ className, children, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn('p-5 sm:p-6', className)} {...props}>
      {children}
    </div>
  );
}

export function CardFooter({ className, children, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn('p-4 px-5 sm:px-6 bg-slate-50/60 dark:bg-slate-800/30 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between', className)} {...props}>
      {children}
    </div>
  );
}

/* Luxury Stat Card for Fintech Dashboards */
export interface StatCardProps {
  title: string;
  value: string | number;
  change?: string | number;
  trend?: 'up' | 'down' | 'neutral';
  timeframe?: string;
  icon?: React.ReactNode;
  description?: string;
  isLoading?: boolean;
  className?: string;
}

export function StatCard({
  title,
  value,
  change,
  trend = 'neutral',
  timeframe,
  icon,
  description,
  isLoading,
  className,
}: StatCardProps) {
  if (isLoading) {
    return (
      <Card className={cn('p-5 space-y-3', className)}>
        <div className="flex justify-between items-center">
          <div className="w-24 h-3 bg-slate-200 dark:bg-slate-800 rounded animate-pulse" />
          <div className="w-8 h-8 bg-slate-200 dark:bg-slate-800 rounded-lg animate-pulse" />
        </div>
        <div className="w-32 h-7 bg-slate-200 dark:bg-slate-800 rounded animate-pulse" />
        <div className="w-20 h-3 bg-slate-200 dark:bg-slate-800 rounded animate-pulse" />
      </Card>
    );
  }

  return (
    <Card className={cn('p-5 flex flex-col justify-between hover:shadow-sm transition-shadow', className)}>
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
          {title}
        </span>
        {icon && (
          <div className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 shrink-0">
            {icon}
          </div>
        )}
      </div>

      <div className="mt-3">
        <div className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          {value}
        </div>

        {(change !== undefined || description) && (
          <div className="mt-2 flex items-center gap-2 flex-wrap">
            {change !== undefined && (
              <span
                className={cn(
                  'inline-flex items-center text-xs font-semibold px-2 py-0.5 rounded-full',
                  trend === 'up' && 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400',
                  trend === 'down' && 'bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400',
                  trend === 'neutral' && 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                )}
              >
                {trend === 'up' && <TrendingUp className="w-3 h-3 mr-1" />}
                {trend === 'down' && <TrendingDown className="w-3 h-3 mr-1" />}
                {change}
              </span>
            )}
            {timeframe && (
              <span className="text-[11px] text-slate-400 dark:text-slate-500">
                {timeframe}
              </span>
            )}
            {description && !timeframe && (
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {description}
              </span>
            )}
          </div>
        )}
      </div>
    </Card>
  );
}

/* Dedicated Luxury Fintech Wallet Card */
export interface WalletCardProps {
  balance: number;
  pendingBalance?: number;
  currency?: string;
  walletNumber?: string;
  onTopUp?: () => void;
  onWithdraw?: () => void;
  onTransfer?: () => void;
  className?: string;
}

export function WalletCard({
  balance,
  pendingBalance = 0,
  currency = 'IDR',
  walletNumber = 'WAL-8839-2049',
  onTopUp,
  onWithdraw,
  onTransfer,
  className,
}: WalletCardProps) {
  const [isVisible, setIsVisible] = useState(true);

  return (
    <div
      className={cn(
        'relative rounded-2xl sm:rounded-3xl p-6 sm:p-7 text-white shadow-xl overflow-hidden',
        'bg-gradient-to-br from-slate-900 via-slate-800 to-indigo-950 border border-slate-700/60',
        className
      )}
    >
      {/* Subtle Pattern Background */}
      <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 rounded-full bg-indigo-500/10 blur-2xl pointer-events-none" />
      <div className="absolute bottom-0 left-0 -ml-16 -mb-16 w-48 h-48 rounded-full bg-emerald-500/10 blur-2xl pointer-events-none" />

      <div className="relative z-10 flex flex-col justify-between h-full space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-white/10 flex items-center justify-center backdrop-blur-xs">
              <Zap className="w-4 h-4 text-emerald-400" />
            </div>
            <div>
              <div className="text-xs font-semibold tracking-wider text-slate-300 uppercase">
                SmartPay Balance
              </div>
              <div className="text-[10px] text-slate-400 font-mono">{walletNumber}</div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsVisible(!isVisible)}
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-slate-300 transition-colors cursor-pointer"
            title={isVisible ? 'Sembunyikan Saldo' : 'Tampilkan Saldo'}
          >
            {isVisible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>

        <div>
          <div className="text-xs text-slate-400 font-medium">Saldo Utama Tersedia</div>
          <div className="text-3xl sm:text-4xl font-extrabold tracking-tight mt-1">
            {isVisible ? formatRupiah(balance) : '••••••••••••'}
          </div>

          {pendingBalance > 0 && (
            <div className="mt-1 text-xs text-amber-300/90 font-medium flex items-center gap-1.5">
              <span>Tertahan (Settlement):</span>
              <span>{isVisible ? formatRupiah(pendingBalance) : '••••••'}</span>
            </div>
          )}
        </div>

        {/* Quick Action Buttons */}
        <div className="flex items-center gap-2 sm:gap-3 pt-2">
          {onTopUp && (
            <Button
              size="sm"
              onClick={onTopUp}
              className="bg-white text-slate-900 hover:bg-slate-100 font-semibold shadow-xs flex-1"
              leftIcon={<Plus className="w-3.5 h-3.5" />}
            >
              Tambah Saldo
            </Button>
          )}
          {onWithdraw && (
            <Button
              size="sm"
              variant="outline"
              onClick={onWithdraw}
              className="border-white/20 text-white hover:bg-white/10 flex-1"
              leftIcon={<ArrowDownLeft className="w-3.5 h-3.5" />}
            >
              Tarik Dana
            </Button>
          )}
          {onTransfer && (
            <Button
              size="sm"
              variant="ghost"
              onClick={onTransfer}
              className="text-white hover:bg-white/10 hidden sm:inline-flex"
              leftIcon={<ArrowUpRight className="w-3.5 h-3.5" />}
            >
              Transfer
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

/* Mobile-Friendly Standardized Transaction Card */
export interface TransactionCardProps {
  title: string;
  targetNumber?: string;
  amount: number;
  status: 'SUCCESS' | 'PENDING' | 'FAILED' | 'PROCESSING' | 'REFUNDED';
  date: string;
  icon?: React.ReactNode;
  onClick?: () => void;
  className?: string;
}

export function TransactionCard({
  title,
  targetNumber,
  amount,
  status,
  date,
  icon,
  onClick,
  className,
}: TransactionCardProps) {
  const statusBadgeVariants: Record<string, 'success' | 'warning' | 'danger' | 'info' | 'neutral'> = {
    SUCCESS: 'success',
    PENDING: 'warning',
    PROCESSING: 'info',
    FAILED: 'danger',
    REFUNDED: 'neutral',
  };

  return (
    <div
      onClick={onClick}
      className={cn(
        'p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 flex items-center justify-between gap-3',
        'hover:border-slate-300 dark:hover:border-slate-700 transition-all duration-150',
        onClick && 'cursor-pointer active:scale-[0.99]',
        className
      )}
    >
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-300 shrink-0">
          {icon || <Zap className="w-5 h-5 text-indigo-500" />}
        </div>
        <div className="min-w-0">
          <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
            {title}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
            {targetNumber ? `${targetNumber} • ` : ''}
            {date}
          </div>
        </div>
      </div>

      <div className="text-right shrink-0">
        <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
          {formatRupiah(amount)}
        </div>
        <div className="mt-1">
          <Badge variant={statusBadgeVariants[status] || 'neutral'} size="sm">
            {status}
          </Badge>
        </div>
      </div>
    </div>
  );
}
