import React from 'react';
import { cn } from '../../utils/cn';

export interface SkeletonProps {
  className?: string;
  variant?: 'rectangular' | 'circular' | 'rounded' | 'text';
  width?: string | number;
  height?: string | number;
  style?: React.CSSProperties;
  key?: React.Key;
}

export function Skeleton({
  className,
  variant = 'rounded',
  width,
  height,
  style,
}: SkeletonProps) {
  const variants = {
    rectangular: 'rounded-none',
    circular: 'rounded-full',
    rounded: 'rounded-xl',
    text: 'rounded-md h-4 w-full',
  };

  return (
    <div
      className={cn(
        'animate-pulse bg-slate-200/80 dark:bg-slate-800/80 shrink-0',
        variants[variant],
        className
      )}
      style={{
        width,
        height,
        ...style,
      }}
    />
  );
}

export function SkeletonCard({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4',
        className
      )}
    >
      <div className="flex items-center justify-between">
        <Skeleton variant="rounded" width="40%" height={16} />
        <Skeleton variant="circular" width={28} height={28} />
      </div>
      <Skeleton variant="rounded" width="70%" height={28} />
      <div className="flex items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
        <Skeleton variant="circular" width={16} height={16} />
        <Skeleton variant="text" width="50%" height={12} />
      </div>
    </div>
  );
}

export function SkeletonTable({ rows = 5, cols = 4 }: { rows?: number; cols?: number }) {
  return (
    <div className="w-full rounded-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden bg-white dark:bg-slate-900">
      <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
        <Skeleton width={180} height={20} />
        <Skeleton width={120} height={32} />
      </div>
      <div className="divide-y divide-slate-100 dark:divide-slate-800/60 p-4 space-y-3">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="flex items-center justify-between gap-4 py-2">
            {Array.from({ length: cols }).map((_, j) => (
              <Skeleton
                key={j}
                className={j === 0 ? 'w-1/4' : 'w-1/6'}
                height={16}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function SkeletonChart({ height = 240 }: { height?: number }) {
  return (
    <div className="p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <Skeleton width={160} height={18} />
          <Skeleton width={220} height={12} />
        </div>
        <Skeleton width={80} height={28} />
      </div>
      <div className="flex items-end gap-2 pt-4 justify-between" style={{ height }}>
        {Array.from({ length: 12 }).map((_, i) => {
          const barHeight = Math.max(20, Math.floor(Math.sin((i / 12) * Math.PI) * 80 + 20));
          return (
            <Skeleton
              key={i}
              className="w-full"
              style={{ height: `${barHeight}%` }}
            />
          );
        })}
      </div>
    </div>
  );
}

export function SkeletonList({ items = 4 }: { items?: number }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: items }).map((_, i) => (
        <div
          key={i}
          className="p-3.5 rounded-xl border border-slate-200/60 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-3 w-full">
            <Skeleton variant="rounded" width={40} height={40} />
            <div className="space-y-1.5 flex-1">
              <Skeleton width="45%" height={14} />
              <Skeleton width="25%" height={10} />
            </div>
          </div>
          <Skeleton width={60} height={16} />
        </div>
      ))}
    </div>
  );
}

export const TableSkeleton = SkeletonTable;
export const ChartSkeleton = SkeletonChart;
export const CardSkeleton = SkeletonCard;

