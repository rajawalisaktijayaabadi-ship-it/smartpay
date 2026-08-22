import React, { createContext, useContext, forwardRef } from 'react';
import { cn } from '../../utils/cn';

interface RadioGroupContextType {
  name?: string;
  value?: string;
  onChange?: (val: string) => void;
  disabled?: boolean;
}

const RadioGroupContext = createContext<RadioGroupContextType | null>(null);

export interface RadioGroupProps {
  name?: string;
  value?: string;
  onChange?: (val: string) => void;
  disabled?: boolean;
  className?: string;
  children: React.ReactNode;
  label?: string;
}

export function RadioGroup({ name, value, onChange, disabled, className, children, label }: RadioGroupProps) {
  return (
    <RadioGroupContext.Provider value={{ name, value, onChange, disabled }}>
      <div className={cn('space-y-2', className)}>
        {label && <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">{label}</p>}
        {children}
      </div>
    </RadioGroupContext.Provider>
  );
}

export interface RadioProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  value: string;
  label?: React.ReactNode;
  description?: string;
}

export const Radio = forwardRef<HTMLInputElement, RadioProps>(
  ({ className, label, description, value, disabled, id, ...props }, ref) => {
    const group = useContext(RadioGroupContext);
    const isChecked = group?.value === value;
    const isDisabled = disabled || group?.disabled;
    const inputId = id || (typeof label === 'string' ? `rad-${label.toLowerCase().replace(/\s+/g, '-')}` : `rad-${value}`);

    const handleChange = () => {
      if (group?.onChange) group.onChange(value);
    };

    return (
      <div className="flex items-start gap-2.5 select-none">
        <div className="relative flex items-center justify-center pt-0.5">
          <input
            id={inputId}
            ref={ref}
            type="radio"
            name={group?.name}
            value={value}
            checked={isChecked}
            disabled={isDisabled}
            onChange={handleChange}
            className="peer sr-only"
            {...props}
          />
          <label
            htmlFor={inputId}
            className={cn(
              'w-5 h-5 rounded-full border flex items-center justify-center transition-all duration-150 cursor-pointer',
              'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900',
              'peer-checked:border-indigo-600 dark:peer-checked:border-indigo-500',
              'peer-focus-visible:ring-2 peer-focus-visible:ring-indigo-500/30',
              isDisabled && 'opacity-50 cursor-not-allowed bg-slate-100 dark:bg-slate-800',
              className
            )}
          >
            {isChecked && <div className="w-2.5 h-2.5 rounded-full bg-indigo-600 dark:bg-indigo-500" />}
          </label>
        </div>

        {(label || description) && (
          <div className="space-y-0.5">
            {label && (
              <label
                htmlFor={inputId}
                className={cn(
                  'text-xs font-medium text-slate-800 dark:text-slate-200 cursor-pointer block',
                  isDisabled && 'opacity-50 cursor-not-allowed'
                )}
              >
                {label}
              </label>
            )}
            {description && (
              <p className="text-[11px] text-slate-500 dark:text-slate-400">{description}</p>
            )}
          </div>
        )}
      </div>
    );
  }
);
Radio.displayName = 'Radio';
