import React from 'react';
import { RefreshCw, MoreVertical, AlertTriangle, Inbox } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../ui/card';
import { Button } from '../ui/button';
import { Skeleton } from '../ui/skeleton';

export interface DashboardWidgetProps {
  title: string;
  description?: string;
  badge?: React.ReactNode;
  actions?: React.ReactNode;
  onRefresh?: () => void;
  isLoading?: boolean;
  error?: string | null;
  isEmpty?: boolean;
  emptyMessage?: string;
  children: React.ReactNode;
  className?: string;
  contentClassName?: string;
}

export function DashboardWidget({
  title,
  description,
  badge,
  actions,
  onRefresh,
  isLoading = false,
  error = null,
  isEmpty = false,
  emptyMessage = 'Tidak ada data untuk ditampilkan',
  children,
  className = '',
  contentClassName = '',
}: DashboardWidgetProps) {
  return (
    <Card className={`overflow-hidden transition-all ${className}`}>
      {/* Header */}
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
        <div className="space-y-1 min-w-0 pr-2">
          <div className="flex items-center gap-2">
            <CardTitle className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 truncate">
              {title}
            </CardTitle>
            {badge}
          </div>
          {description && (
            <CardDescription className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
              {description}
            </CardDescription>
          )}
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-1.5 shrink-0">
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              title="Perbarui Data"
              aria-label="Perbarui Data Widget"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            </button>
          )}
          {actions}
        </div>
      </CardHeader>

      {/* Body Content */}
      <CardContent className={`pt-0 ${contentClassName}`}>
        {isLoading ? (
          <div className="space-y-3 py-2">
            <Skeleton height={24} width="60%" />
            <Skeleton height={80} width="100%" />
            <Skeleton height={20} width="40%" />
          </div>
        ) : error ? (
          <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 text-center my-2">
            <AlertTriangle className="w-6 h-6 text-rose-500 mx-auto mb-1.5" />
            <p className="text-xs font-semibold text-rose-800 dark:text-rose-200">{error}</p>
            {onRefresh && (
              <Button
                variant="outline"
                size="sm"
                className="mt-3 text-xs"
                onClick={onRefresh}
              >
                Coba Lagi
              </Button>
            )}
          </div>
        ) : isEmpty ? (
          <div className="p-6 text-center text-slate-400">
            <Inbox className="w-8 h-8 mx-auto mb-2 text-slate-300 dark:text-slate-600" />
            <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
              {emptyMessage}
            </p>
          </div>
        ) : (
          children
        )}
      </CardContent>
    </Card>
  );
}
