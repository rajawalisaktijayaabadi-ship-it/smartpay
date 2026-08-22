import React from 'react';
import {
  CheckCircle2,
  Clock,
  AlertCircle,
  XCircle,
  FileCheck,
  RefreshCw,
} from 'lucide-react';
import { DocumentStatus } from '../../types/kyc';

interface DocumentStatusBadgeProps {
  status: DocumentStatus;
  size?: 'sm' | 'md';
}

export function DocumentStatusBadge({ status, size = 'md' }: DocumentStatusBadgeProps) {
  switch (status) {
    case 'APPROVED':
      return (
        <span
          className={`inline-flex items-center gap-1.5 font-bold rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 ${
            size === 'sm' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'
          }`}
        >
          <CheckCircle2 className="w-3.5 h-3.5" />
          Disetujui
        </span>
      );
    case 'UNDER_REVIEW':
    case 'UPLOADED':
    case 'PENDING_SCAN':
      return (
        <span
          className={`inline-flex items-center gap-1.5 font-bold rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-400 ${
            size === 'sm' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'
          }`}
        >
          <Clock className="w-3.5 h-3.5 animate-pulse" />
          Sedang Ditinjau
        </span>
      );
    case 'REJECTED':
      return (
        <span
          className={`inline-flex items-center gap-1.5 font-bold rounded-full bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 ${
            size === 'sm' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'
          }`}
        >
          <XCircle className="w-3.5 h-3.5" />
          Ditolak / Perlu Revisi
        </span>
      );
    case 'REPLACED':
      return (
        <span
          className={`inline-flex items-center gap-1.5 font-bold rounded-full bg-slate-500/10 border border-slate-500/30 text-slate-600 dark:text-slate-400 ${
            size === 'sm' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'
          }`}
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Digantikan (Versi Lama)
        </span>
      );
    default:
      return (
        <span
          className={`inline-flex items-center gap-1.5 font-bold rounded-full bg-slate-500/10 border border-slate-500/30 text-slate-600 dark:text-slate-400 ${
            size === 'sm' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'
          }`}
        >
          <AlertCircle className="w-3.5 h-3.5" />
          {status}
        </span>
      );
  }
}
