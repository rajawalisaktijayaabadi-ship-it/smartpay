import React from 'react';
import { Modal } from './modal';
import { Button } from './button';
import { AlertTriangle, AlertCircle, HelpCircle, CheckCircle2 } from 'lucide-react';
import { cn } from '../../utils/cn';

export interface ConfirmDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: React.ReactNode;
  consequence?: string;
  highlightDetails?: { label: string; value: string }[];
  confirmText?: string;
  cancelText?: string;
  variant?: 'danger' | 'warning' | 'primary' | 'success';
  isLoading?: boolean;
}

export function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  consequence,
  highlightDetails,
  confirmText = 'Konfirmasi',
  cancelText = 'Batal',
  variant = 'danger',
  isLoading = false,
}: ConfirmDialogProps) {
  const icons = {
    danger: <AlertCircle className="w-6 h-6 text-rose-600 dark:text-rose-400" />,
    warning: <AlertTriangle className="w-6 h-6 text-amber-600 dark:text-amber-400" />,
    primary: <HelpCircle className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />,
    success: <CheckCircle2 className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />,
  };

  const bgIcons = {
    danger: 'bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-800',
    warning: 'bg-amber-50 dark:bg-amber-950/50 border-amber-200 dark:border-amber-800',
    primary: 'bg-indigo-50 dark:bg-indigo-950/50 border-indigo-200 dark:border-indigo-800',
    success: 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800',
  };

  const buttonVariants = {
    danger: 'destructive',
    warning: 'gold',
    primary: 'primary',
    success: 'success',
  } as const;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      maxWidth="md"
      showCloseButton={!isLoading}
      footer={
        <>
          <Button variant="outline" size="sm" onClick={onClose} disabled={isLoading}>
            {cancelText}
          </Button>
          <Button
            variant={buttonVariants[variant]}
            size="sm"
            onClick={onConfirm}
            isLoading={isLoading}
          >
            {confirmText}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="flex items-start gap-4">
          <div className={cn('p-3 rounded-2xl border shrink-0', bgIcons[variant])}>
            {icons[variant]}
          </div>
          <div className="space-y-1">
            <h4 className="text-base font-bold text-slate-900 dark:text-slate-100 tracking-tight">
              {title}
            </h4>
            <div className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              {description}
            </div>
          </div>
        </div>

        {highlightDetails && highlightDetails.length > 0 && (
          <div className="p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200/80 dark:border-slate-800 space-y-2 text-xs">
            {highlightDetails.map((item, idx) => (
              <div key={idx} className="flex justify-between items-center">
                <span className="text-slate-500 dark:text-slate-400">{item.label}</span>
                <span className="font-semibold text-slate-900 dark:text-slate-100">{item.value}</span>
              </div>
            ))}
          </div>
        )}

        {consequence && (
          <p className="text-[11px] text-rose-500 dark:text-rose-400 font-medium bg-rose-50/60 dark:bg-rose-950/30 p-2.5 rounded-lg border border-rose-200/60 dark:border-rose-900/60">
            ⚠️ {consequence}
          </p>
        )}
      </div>
    </Modal>
  );
}
