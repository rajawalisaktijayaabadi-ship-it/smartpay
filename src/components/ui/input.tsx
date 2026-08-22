import React, { forwardRef, useState, useRef } from 'react';
import { cn } from '../../utils/cn';
import { Eye, EyeOff, Search, AlertCircle, CheckCircle2 } from 'lucide-react';
import { formatRupiah } from '../../utils/formatting/currency';

export interface BaseInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  isSuccess?: boolean;
}

export const Input = forwardRef<HTMLInputElement, BaseInputProps>(
  (
    {
      className,
      label,
      error,
      helperText,
      leftIcon,
      rightIcon,
      isSuccess,
      disabled,
      required,
      id,
      ...props
    },
    ref
  ) => {
    const inputId = id || (label ? `input-${label.toLowerCase().replace(/\s+/g, '-')}` : undefined);

    return (
      <div className="w-full space-y-1.5">
        {label && (
          <div className="flex items-center justify-between">
            <label
              htmlFor={inputId}
              className="text-xs font-semibold text-slate-700 dark:text-slate-300 tracking-tight"
            >
              {label} {required && <span className="text-rose-500">*</span>}
            </label>
          </div>
        )}

        <div className="relative flex items-center">
          {leftIcon && (
            <div className="absolute left-3.5 text-slate-400 dark:text-slate-500 pointer-events-none flex items-center">
              {leftIcon}
            </div>
          )}

          <input
            id={inputId}
            ref={ref}
            disabled={disabled}
            className={cn(
              'w-full min-h-[42px] px-3.5 py-2 text-sm bg-white dark:bg-slate-900 border rounded-xl transition-all duration-150',
              'text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500',
              'focus:outline-none focus:ring-2 focus:ring-offset-1',
              leftIcon ? 'pl-10' : '',
              rightIcon || error || isSuccess ? 'pr-10' : '',
              error
                ? 'border-rose-300 dark:border-rose-800 focus:border-rose-500 focus:ring-rose-500/20'
                : isSuccess
                ? 'border-emerald-400 dark:border-emerald-700 focus:border-emerald-500 focus:ring-emerald-500/20'
                : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 focus:border-slate-900 dark:focus:border-indigo-500 focus:ring-slate-900/10 dark:focus:ring-indigo-500/20',
              disabled && 'bg-slate-100 dark:bg-slate-800/60 opacity-60 cursor-not-allowed',
              className
            )}
            {...props}
          />

          <div className="absolute right-3.5 flex items-center text-slate-400 dark:text-slate-500 pointer-events-none">
            {error ? (
              <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
            ) : isSuccess ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
            ) : (
              rightIcon
            )}
          </div>
        </div>

        {error && (
          <p className="text-xs text-rose-500 dark:text-rose-400 flex items-center gap-1 font-medium animate-in fade-in">
            {error}
          </p>
        )}
        {!error && helperText && (
          <p className="text-xs text-slate-500 dark:text-slate-400">{helperText}</p>
        )}
      </div>
    );
  }
);
Input.displayName = 'Input';

export const PasswordInput = forwardRef<HTMLInputElement, BaseInputProps>(
  ({ className, ...props }, ref) => {
    const [showPassword, setShowPassword] = useState(false);

    return (
      <div className="relative">
        <Input
          ref={ref}
          type={showPassword ? 'text' : 'password'}
          className={cn('pr-10', className)}
          {...props}
        />
        <button
          type="button"
          tabIndex={-1}
          onClick={() => setShowPassword(!showPassword)}
          className="absolute right-3 top-[34px] -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
        >
          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      </div>
    );
  }
);
PasswordInput.displayName = 'PasswordInput';

export const SearchInput = forwardRef<HTMLInputElement, BaseInputProps>(
  ({ className, placeholder = 'Cari transaksi, produk, atau layanan...', ...props }, ref) => {
    return (
      <Input
        ref={ref}
        type="search"
        leftIcon={<Search className="w-4 h-4" />}
        placeholder={placeholder}
        className={cn('rounded-full bg-slate-50 dark:bg-slate-900', className)}
        {...props}
      />
    );
  }
);
SearchInput.displayName = 'SearchInput';

export interface CurrencyInputProps extends Omit<BaseInputProps, 'onChange'> {
  value: number;
  onValueChange: (val: number) => void;
}

export const CurrencyInput = forwardRef<HTMLInputElement, CurrencyInputProps>(
  ({ value, onValueChange, className, ...props }, ref) => {
    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const raw = e.target.value.replace(/[^0-9]/g, '');
      const parsed = parseInt(raw, 10) || 0;
      onValueChange(parsed);
    };

    return (
      <Input
        ref={ref}
        type="text"
        inputMode="numeric"
        value={value > 0 ? formatRupiah(value) : ''}
        onChange={handleChange}
        placeholder="Rp 0"
        className={cn('font-semibold text-slate-900 dark:text-slate-100', className)}
        {...props}
      />
    );
  }
);
CurrencyInput.displayName = 'CurrencyInput';

export interface PhoneInputProps extends BaseInputProps {
  countryCode?: string;
}

export const PhoneInput = forwardRef<HTMLInputElement, PhoneInputProps>(
  ({ countryCode = '+62', className, ...props }, ref) => {
    return (
      <div className="w-full">
        <Input
          ref={ref}
          type="tel"
          inputMode="tel"
          leftIcon={
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 select-none">
              {countryCode}
            </span>
          }
          className={cn('font-mono', className)}
          placeholder="812-3456-7890"
          {...props}
        />
      </div>
    );
  }
);
PhoneInput.displayName = 'PhoneInput';

export interface OtpInputProps {
  length?: number;
  value: string;
  onChange: (val: string) => void;
  label?: string;
  error?: string;
  disabled?: boolean;
}

export function OtpInput({
  length = 6,
  value,
  onChange,
  label = 'Masukkan Kode OTP / PIN Transaksi',
  error,
  disabled,
}: OtpInputProps) {
  const inputsRef = useRef<(HTMLInputElement | null)[]>([]);

  const handleCharChange = (index: number, char: string) => {
    const clean = char.replace(/[^0-9]/g, '');
    const chars = value.split('');
    chars[index] = clean.slice(-1);
    const newVal = chars.join('').slice(0, length);
    onChange(newVal);

    if (clean && index < length - 1) {
      inputsRef.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !value[index] && index > 0) {
      inputsRef.current[index - 1]?.focus();
    }
  };

  return (
    <div className="space-y-2">
      {label && (
        <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block text-center">
          {label}
        </label>
      )}
      <div className="flex items-center justify-center gap-2 sm:gap-3">
        {Array.from({ length }).map((_, idx) => (
          <input
            key={idx}
            ref={(el) => { inputsRef.current[idx] = el; }}
            type="password"
            inputMode="numeric"
            maxLength={1}
            disabled={disabled}
            value={value[idx] || ''}
            onChange={(e) => handleCharChange(idx, e.target.value)}
            onKeyDown={(e) => handleKeyDown(idx, e)}
            className={cn(
              'w-11 h-12 sm:w-12 sm:h-14 text-center text-lg sm:text-xl font-bold rounded-xl border bg-white dark:bg-slate-900',
              'text-slate-900 dark:text-slate-100 transition-all duration-150',
              'focus:outline-none focus:ring-2 focus:ring-offset-1',
              error
                ? 'border-rose-300 dark:border-rose-800 focus:border-rose-500 focus:ring-rose-500/20'
                : 'border-slate-200 dark:border-slate-800 focus:border-slate-900 dark:focus:border-indigo-500 focus:ring-slate-900/10 dark:focus:ring-indigo-500/20',
              disabled && 'opacity-50 cursor-not-allowed'
            )}
          />
        ))}
      </div>
      {error && <p className="text-xs text-rose-500 text-center font-medium">{error}</p>}
    </div>
  );
}

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  helperText?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, label, error, helperText, disabled, required, id, rows = 3, ...props }, ref) => {
    const areaId = id || (label ? `area-${label.toLowerCase().replace(/\s+/g, '-')}` : undefined);

    return (
      <div className="w-full space-y-1.5">
        {label && (
          <label
            htmlFor={areaId}
            className="text-xs font-semibold text-slate-700 dark:text-slate-300 tracking-tight"
          >
            {label} {required && <span className="text-rose-500">*</span>}
          </label>
        )}
        <textarea
          id={areaId}
          ref={ref}
          rows={rows}
          disabled={disabled}
          className={cn(
            'w-full px-3.5 py-2 text-sm bg-white dark:bg-slate-900 border rounded-xl transition-all duration-150',
            'text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500',
            'focus:outline-none focus:ring-2 focus:ring-offset-1',
            error
              ? 'border-rose-300 dark:border-rose-800 focus:border-rose-500 focus:ring-rose-500/20'
              : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 focus:border-slate-900 dark:focus:border-indigo-500 focus:ring-slate-900/10 dark:focus:ring-indigo-500/20',
            disabled && 'bg-slate-100 dark:bg-slate-800/60 opacity-60 cursor-not-allowed',
            className
          )}
          {...props}
        />
        {error && <p className="text-xs text-rose-500 font-medium">{error}</p>}
        {!error && helperText && (
          <p className="text-xs text-slate-500 dark:text-slate-400">{helperText}</p>
        )}
      </div>
    );
  }
);
Textarea.displayName = 'Textarea';
