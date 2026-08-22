import React, { forwardRef } from 'react';
import { cn } from '../../utils/cn';
import { Check } from 'lucide-react';

export interface CheckboxProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: React.ReactNode;
  description?: string;
  error?: string;
}

export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(
  ({ className, label, description, error, disabled, checked, id, onChange, ...props }, ref) => {
    const inputId = id || (typeof label === 'string' ? `chk-${label.toLowerCase().replace(/\s+/g, '-')}` : undefined);

    return (
      <div className="flex items-start gap-2.5 select-none">
        <div className="relative flex items-center justify-center pt-0.5">
          <input
            id={inputId}
            ref={ref}
            type="checkbox"
            disabled={disabled}
            checked={checked}
            onChange={onChange}
            className="peer sr-only"
            {...props}
          />
          <label
            htmlFor={inputId}
            className={cn(
              'w-5 h-5 rounded-md border flex items-center justify-center transition-all duration-150 cursor-pointer',
              'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900',
              'peer-checked:bg-indigo-600 peer-checked:border-indigo-600 dark:peer-checked:bg-indigo-600 text-white',
              'peer-focus-visible:ring-2 peer-focus-visible:ring-indigo-500/30 peer-focus-visible:ring-offset-1',
              error && 'border-rose-400 dark:border-rose-600',
              disabled && 'opacity-50 cursor-not-allowed bg-slate-100 dark:bg-slate-800',
              className
            )}
          >
            {checked && <Check className="w-3.5 h-3.5 stroke-[3]" />}
          </label>
        </div>

        {(label || description) && (
          <div className="space-y-0.5">
            {label && (
              <label
                htmlFor={inputId}
                className={cn(
                  'text-xs font-medium text-slate-800 dark:text-slate-200 cursor-pointer block',
                  disabled && 'opacity-50 cursor-not-allowed'
                )}
              >
                {label}
              </label>
            )}
            {description && (
              <p className="text-[11px] text-slate-500 dark:text-slate-400">{description}</p>
            )}
            {error && <p className="text-xs text-rose-500 font-medium">{error}</p>}
          </div>
        )}
      </div>
    );
  }
);
Checkbox.displayName = 'Checkbox';
