import React, { useState } from 'react';
import { cn } from '../../utils/cn';
import { Calendar as CalendarIcon, ChevronDown, Check } from 'lucide-react';
import { Popover } from './popover';
import { Button } from './button';

export interface DateRange {
  from: string; // YYYY-MM-DD
  to: string; // YYYY-MM-DD
}

export interface DatePickerProps {
  label?: string;
  value?: string;
  onChange: (date: string) => void;
  className?: string;
}

export function DatePicker({ label, value, onChange, className }: DatePickerProps) {
  return (
    <div className={cn('space-y-1.5', className)}>
      {label && <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">{label}</label>}
      <div className="relative">
        <input
          type="date"
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          className={cn(
            'w-full min-h-[42px] px-3.5 py-2 text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl',
            'text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-slate-900/10 dark:focus:ring-indigo-500/20'
          )}
        />
      </div>
    </div>
  );
}

export interface DateRangePickerProps {
  label?: string;
  range: DateRange;
  onRangeChange: (range: DateRange) => void;
  className?: string;
}

export function DateRangePicker({
  label,
  range,
  onRangeChange,
  className,
}: DateRangePickerProps) {
  const [isOpen, setIsOpen] = useState(false);

  const presets = [
    { label: 'Hari Ini', getRange: () => {
      const today = new Date().toISOString().split('T')[0];
      return { from: today, to: today };
    }},
    { label: 'Kemarin', getRange: () => {
      const d = new Date();
      d.setDate(d.getDate() - 1);
      const str = d.toISOString().split('T')[0];
      return { from: str, to: str };
    }},
    { label: '7 Hari Terakhir', getRange: () => {
      const to = new Date().toISOString().split('T')[0];
      const d = new Date();
      d.setDate(d.getDate() - 7);
      const from = d.toISOString().split('T')[0];
      return { from, to };
    }},
    { label: '30 Hari Terakhir', getRange: () => {
      const to = new Date().toISOString().split('T')[0];
      const d = new Date();
      d.setDate(d.getDate() - 30);
      const from = d.toISOString().split('T')[0];
      return { from, to };
    }},
    { label: 'Bulan Ini', getRange: () => {
      const now = new Date();
      const firstDay = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
      const today = now.toISOString().split('T')[0];
      return { from: firstDay, to: today };
    }},
  ];

  return (
    <div className={cn('space-y-1.5', className)}>
      {label && (
        <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">{label}</label>
      )}

      <Popover
        isOpen={isOpen}
        onOpenChange={setIsOpen}
        align="start"
        trigger={
          <button
            type="button"
            className="w-full min-h-[42px] px-3.5 py-2 flex items-center justify-between text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
          >
            <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
              <CalendarIcon className="w-4 h-4 text-slate-400" />
              <span className="font-medium">
                {range.from} s/d {range.to}
              </span>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
          </button>
        }
        content={
          <div className="space-y-3 w-64">
            <div className="text-xs font-bold text-slate-900 dark:text-slate-100 border-b border-slate-100 dark:border-slate-800 pb-2">
              Pilih Rentang Waktu
            </div>

            <div className="space-y-1">
              {presets.map((p, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    onRangeChange(p.getRange());
                    setIsOpen(false);
                  }}
                  className="w-full px-2.5 py-1.5 text-left text-xs rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium transition-colors cursor-pointer"
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div className="border-t border-slate-100 dark:border-slate-800 pt-2 space-y-2">
              <div className="text-[11px] font-semibold text-slate-500">Kustom Tanggal:</div>
              <div className="space-y-1.5">
                <input
                  type="date"
                  value={range.from}
                  onChange={(e) => onRangeChange({ ...range, from: e.target.value })}
                  className="w-full text-xs p-1.5 border rounded-lg dark:bg-slate-800 dark:border-slate-700"
                />
                <input
                  type="date"
                  value={range.to}
                  onChange={(e) => onRangeChange({ ...range, to: e.target.value })}
                  className="w-full text-xs p-1.5 border rounded-lg dark:bg-slate-800 dark:border-slate-700"
                />
              </div>
            </div>
          </div>
        }
      />
    </div>
  );
}
