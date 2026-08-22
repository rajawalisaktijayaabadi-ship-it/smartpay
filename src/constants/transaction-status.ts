export enum TransactionStatus {
  INITIATED = 'INITIATED',
  PENDING = 'PENDING',
  PROCESSING = 'PROCESSING',
  SUCCESS = 'SUCCESS',
  FAILED = 'FAILED',
  EXPIRED = 'EXPIRED',
  CANCELLED = 'CANCELLED',
  REFUNDED = 'REFUNDED',
  PARTIALLY_REFUNDED = 'PARTIALLY_REFUNDED',
}

export const TRANSACTION_STATUS_LABELS: Record<TransactionStatus, string> = {
  [TransactionStatus.INITIATED]: 'Diinisiasi',
  [TransactionStatus.PENDING]: 'Menunggu Pembayaran',
  [TransactionStatus.PROCESSING]: 'Sedang Diproses',
  [TransactionStatus.SUCCESS]: 'Berhasil',
  [TransactionStatus.FAILED]: 'Gagal',
  [TransactionStatus.EXPIRED]: 'Kedaluwarsa',
  [TransactionStatus.CANCELLED]: 'Dibatalkan',
  [TransactionStatus.REFUNDED]: 'Dikembalikan (Refund)',
  [TransactionStatus.PARTIALLY_REFUNDED]: 'Refund Sebagian',
};

export const TRANSACTION_STATUS_COLORS: Record<TransactionStatus, { bg: string; text: string; border: string }> = {
  [TransactionStatus.INITIATED]: { bg: 'bg-slate-100 dark:bg-slate-800', text: 'text-slate-700 dark:text-slate-300', border: 'border-slate-300 dark:border-slate-700' },
  [TransactionStatus.PENDING]: { bg: 'bg-amber-50 dark:bg-amber-950/40', text: 'text-amber-700 dark:text-amber-400', border: 'border-amber-200 dark:border-amber-800' },
  [TransactionStatus.PROCESSING]: { bg: 'bg-blue-50 dark:bg-blue-950/40', text: 'text-blue-700 dark:text-blue-400', border: 'border-blue-200 dark:border-blue-800' },
  [TransactionStatus.SUCCESS]: { bg: 'bg-emerald-50 dark:bg-emerald-950/40', text: 'text-emerald-700 dark:text-emerald-400', border: 'border-emerald-200 dark:border-emerald-800' },
  [TransactionStatus.FAILED]: { bg: 'bg-rose-50 dark:bg-rose-950/40', text: 'text-rose-700 dark:text-rose-400', border: 'border-rose-200 dark:border-rose-800' },
  [TransactionStatus.EXPIRED]: { bg: 'bg-zinc-100 dark:bg-zinc-800', text: 'text-zinc-600 dark:text-zinc-400', border: 'border-zinc-300 dark:border-zinc-700' },
  [TransactionStatus.CANCELLED]: { bg: 'bg-gray-100 dark:bg-gray-800', text: 'text-gray-600 dark:text-gray-400', border: 'border-gray-300 dark:border-gray-700' },
  [TransactionStatus.REFUNDED]: { bg: 'bg-purple-50 dark:bg-purple-950/40', text: 'text-purple-700 dark:text-purple-400', border: 'border-purple-200 dark:border-purple-800' },
  [TransactionStatus.PARTIALLY_REFUNDED]: { bg: 'bg-violet-50 dark:bg-violet-950/40', text: 'text-violet-700 dark:text-violet-400', border: 'border-violet-200 dark:border-violet-800' },
};
