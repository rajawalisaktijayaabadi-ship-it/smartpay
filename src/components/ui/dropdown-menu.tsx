import React, { useState, useRef, useEffect } from 'react';
import { cn } from '../../utils/cn';
import { ChevronRight } from 'lucide-react';

export interface DropdownMenuItem {
  label: string;
  icon?: React.ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  destructive?: boolean;
  badge?: React.ReactNode;
  divider?: boolean;
}

export interface DropdownMenuProps {
  trigger: React.ReactNode;
  items: (DropdownMenuItem | { divider: true })[];
  align?: 'start' | 'center' | 'end';
  className?: string;
}

export function DropdownMenu({ trigger, items, align = 'end', className }: DropdownMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  const alignments = {
    start: 'left-0',
    center: 'left-1/2 -translate-x-1/2',
    end: 'right-0',
  };

  return (
    <div className="relative inline-block" ref={containerRef}>
      <div onClick={() => setIsOpen(!isOpen)} className="cursor-pointer">
        {trigger}
      </div>

      {isOpen && (
        <div
          className={cn(
            'absolute top-full mt-2 z-[1500] w-56 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl p-1.5 overflow-hidden animate-in fade-in zoom-in-95',
            alignments[align],
            className
          )}
        >
          {items.map((item, idx) => {
            if ('divider' in item && item.divider && !('label' in item)) {
              return <div key={idx} className="my-1 border-t border-slate-100 dark:border-slate-800" />;
            }

            const menuItem = item as DropdownMenuItem;

            return (
              <button
                key={idx}
                type="button"
                disabled={menuItem.disabled}
                onClick={() => {
                  if (menuItem.onClick && !menuItem.disabled) {
                    menuItem.onClick();
                    setIsOpen(false);
                  }
                }}
                className={cn(
                  'w-full px-3 py-2 text-left rounded-lg text-xs font-medium flex items-center justify-between transition-colors cursor-pointer',
                  menuItem.destructive
                    ? 'text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40'
                    : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800',
                  menuItem.disabled && 'opacity-50 cursor-not-allowed'
                )}
              >
                <div className="flex items-center gap-2.5">
                  {menuItem.icon && <span className="text-slate-400 dark:text-slate-500 shrink-0">{menuItem.icon}</span>}
                  <span>{menuItem.label}</span>
                </div>
                {menuItem.badge}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
