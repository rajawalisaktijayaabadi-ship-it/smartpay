import React from 'react';
import { cn } from '../../utils/cn';
import { Filter, X, RotateCcw } from 'lucide-react';
import { Button } from './button';
import { Badge } from './badge';

export interface FilterChipProps {
  label: string;
  value: string;
  onRemove: () => void;
}

export function FilterChip({ label, value, onRemove }: FilterChipProps) {
  return (
    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800/80 text-xs font-medium">
      <span className="text-slate-500 dark:text-slate-400">{label}:</span>
      <span className="font-semibold">{value}</span>
      <button
        type="button"
        onClick={onRemove}
        className="p-0.5 hover:bg-indigo-200/50 dark:hover:bg-indigo-800/50 rounded-md transition-colors cursor-pointer"
      >
        <X className="w-3 h-3" />
      </button>
    </div>
  );
}

export interface FilterBarProps {
  children?: React.ReactNode;
  activeFiltersCount?: number;
  onReset?: () => void;
  className?: string;
}

export function FilterBar({
  children,
  activeFiltersCount = 0,
  onReset,
  className,
}: FilterBarProps) {
  return (
    <div
      className={cn(
        'p-3 sm:p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3',
        className
      )}
    >
      <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-0">{children}</div>

      {activeFiltersCount > 0 && onReset && (
        <Button
          variant="ghost"
          size="sm"
          onClick={onReset}
          className="text-xs text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
          leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
        >
          Reset Filter ({activeFiltersCount})
        </Button>
      )}
    </div>
  );
}
