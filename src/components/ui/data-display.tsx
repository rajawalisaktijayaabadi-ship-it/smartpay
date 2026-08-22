import React from 'react';
import { cn } from '../../utils/cn';
import { CheckCircle2, Clock, XCircle, RefreshCw, AlertCircle, Circle } from 'lucide-react';

export function KeyValue({
  label,
  value,
  copyable,
  className,
}: {
  label: React.ReactNode;
  value: React.ReactNode;
  copyable?: boolean;
  className?: string;
}) {
  return (
    <div className={cn('flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-800/80 text-xs', className)}>
      <span className="text-slate-500 dark:text-slate-400 font-medium">{label}</span>
      <span className="font-semibold text-slate-900 dark:text-slate-100 text-right">{value}</span>
    </div>
  );
}

export function DescriptionList({
  items,
  columns = 2,
  className,
}: {
  items: { label: string; value: React.ReactNode }[];
  columns?: 1 | 2 | 3;
  className?: string;
}) {
  const colClasses = {
    1: 'grid-cols-1',
    2: 'grid-cols-1 sm:grid-cols-2',
    3: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
  };

  return (
    <div className={cn('grid gap-4', colClasses[columns], className)}>
      {items.map((item, idx) => (
        <div key={idx} className="space-y-1">
          <div className="text-[11px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
            {item.label}
          </div>
          <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
            {item.value}
          </div>
        </div>
      ))}
    </div>
  );
}

export interface TimelineItem {
  id: string;
  title: string;
  description?: string;
  timestamp: string;
  status?: 'completed' | 'current' | 'failed' | 'pending';
  icon?: React.ReactNode;
}

export function Timeline({
  items,
  className,
}: {
  items: TimelineItem[];
  className?: string;
}) {
  const statusIcons = {
    completed: <CheckCircle2 className="w-4 h-4 text-emerald-500" />,
    current: <RefreshCw className="w-4 h-4 text-indigo-600 animate-spin" />,
    failed: <XCircle className="w-4 h-4 text-rose-500" />,
    pending: <Circle className="w-3.5 h-3.5 text-slate-300 dark:text-slate-600" />,
  };

  return (
    <div className={cn('space-y-4 relative before:absolute before:inset-0 before:left-3.5 before:w-0.5 before:bg-slate-200 dark:before:bg-slate-800', className)}>
      {items.map((item, idx) => {
        const status = item.status || 'completed';
        return (
          <div key={item.id || idx} className="relative flex items-start gap-4 pl-1">
            <div className="w-6 h-6 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-center shrink-0 z-10">
              {item.icon || statusIcons[status]}
            </div>
            <div className="flex-1 min-w-0 pt-0.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                <p className="text-xs font-bold text-slate-900 dark:text-slate-100 tracking-tight">
                  {item.title}
                </p>
                <time className="text-[11px] text-slate-400 font-mono shrink-0">
                  {item.timestamp}
                </time>
              </div>
              {item.description && (
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                  {item.description}
                </p>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function ActivityFeed({
  activities,
  className,
}: {
  activities: {
    id: string;
    actor: string;
    action: string;
    target?: string;
    time: string;
    avatarUrl?: string;
  }[];
  className?: string;
}) {
  return (
    <div className={cn('divide-y divide-slate-100 dark:divide-slate-800', className)}>
      {activities.map((act) => (
        <div key={act.id} className="py-3 flex items-center justify-between text-xs gap-3">
          <div className="flex items-center gap-2.5 truncate">
            <span className="font-semibold text-slate-900 dark:text-slate-100">{act.actor}</span>
            <span className="text-slate-500 dark:text-slate-400">{act.action}</span>
            {act.target && <span className="font-medium text-indigo-600 dark:text-indigo-400 truncate">{act.target}</span>}
          </div>
          <span className="text-[11px] text-slate-400 shrink-0 font-mono">{act.time}</span>
        </div>
      ))}
    </div>
  );
}
