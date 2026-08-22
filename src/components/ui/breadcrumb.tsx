import React from 'react';
import { ChevronRight, Home } from 'lucide-react';
import { cn } from '../../utils/cn';

export interface BreadcrumbItem {
  label: string;
  href?: string;
  onClick?: () => void;
  icon?: React.ReactNode;
}

export interface BreadcrumbProps {
  items: BreadcrumbItem[];
  homeHref?: string;
  className?: string;
}

export function Breadcrumb({ items, homeHref = '/', className }: BreadcrumbProps) {
  return (
    <nav aria-label="Breadcrumb" className={cn('flex items-center space-x-1.5 text-xs text-slate-500 select-none', className)}>
      <div className="flex items-center">
        <span className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors">
          <Home className="w-3.5 h-3.5" />
        </span>
      </div>

      {items.map((item, idx) => {
        const isLast = idx === items.length - 1;

        return (
          <div key={idx} className="flex items-center space-x-1.5">
            <ChevronRight className="w-3 h-3 text-slate-400 shrink-0" />
            {isLast ? (
              <span className="font-semibold text-slate-900 dark:text-slate-100 truncate max-w-[160px] sm:max-w-none">
                {item.label}
              </span>
            ) : (
              <button
                type="button"
                onClick={item.onClick}
                className="hover:text-slate-900 dark:hover:text-slate-200 transition-colors truncate max-w-[120px] sm:max-w-none cursor-pointer"
              >
                {item.label}
              </button>
            )}
          </div>
        );
      })}
    </nav>
  );
}
