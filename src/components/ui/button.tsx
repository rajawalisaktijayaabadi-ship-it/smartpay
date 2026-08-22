import React, { forwardRef } from 'react';
import { cn } from '../../utils/cn';
import { Loader2 } from 'lucide-react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'destructive' | 'success' | 'link' | 'accent' | 'gold';
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'icon';
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = 'primary',
      size = 'md',
      isLoading = false,
      leftIcon,
      rightIcon,
      children,
      disabled,
      ...props
    },
    ref
  ) => {
    const baseStyles =
      'inline-flex items-center justify-center font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none select-none rounded-xl active:scale-[0.98] tap-highlight-transparent cursor-pointer';

    const variants = {
      primary:
        'bg-slate-900 text-white hover:bg-slate-800 dark:bg-indigo-600 dark:text-white dark:hover:bg-indigo-500 shadow-xs focus-visible:ring-slate-900 dark:focus-visible:ring-indigo-500 border border-transparent',
      secondary:
        'bg-slate-100 text-slate-900 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700/80 focus-visible:ring-slate-400 border border-transparent',
      outline:
        'border border-slate-300 bg-white/50 dark:bg-slate-900/50 text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800/60 focus-visible:ring-slate-400',
      ghost:
        'bg-transparent text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800/70 focus-visible:ring-slate-400 border border-transparent',
      destructive:
        'bg-rose-600 text-white hover:bg-rose-700 shadow-xs focus-visible:ring-rose-600 border border-transparent',
      success:
        'bg-emerald-600 text-white hover:bg-emerald-700 shadow-xs focus-visible:ring-emerald-600 border border-transparent',
      accent:
        'bg-indigo-600 text-white hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-600 shadow-xs focus-visible:ring-indigo-500 border border-transparent',
      gold:
        'bg-amber-500 text-slate-950 hover:bg-amber-400 font-semibold shadow-xs focus-visible:ring-amber-500 border border-transparent',
      link:
        'bg-transparent text-indigo-600 dark:text-indigo-400 hover:underline p-0 h-auto font-medium focus-visible:ring-0',
    };

    const sizes = {
      xs: 'text-xs px-2.5 py-1 gap-1 rounded-lg min-h-[32px]',
      sm: 'text-xs px-3 py-1.5 gap-1.5 rounded-lg min-h-[36px]',
      md: 'text-sm px-4 py-2 gap-2 min-h-[42px]',
      lg: 'text-base px-5 py-2.5 gap-2.5 min-h-[48px]',
      xl: 'text-base font-semibold px-6 py-3.5 gap-3 min-h-[54px] rounded-2xl',
      icon: 'p-2.5 min-h-[40px] min-w-[40px] aspect-square',
    };

    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={cn(baseStyles, variants[variant], sizes[size], className)}
        {...props}
      >
        {isLoading ? (
          <Loader2 className="w-4 h-4 animate-spin text-current shrink-0" />
        ) : (
          leftIcon && <span className="shrink-0">{leftIcon}</span>
        )}
        {children && <span className="truncate">{children}</span>}
        {!isLoading && rightIcon && <span className="shrink-0">{rightIcon}</span>}
      </button>
    );
  }
);

Button.displayName = 'Button';
