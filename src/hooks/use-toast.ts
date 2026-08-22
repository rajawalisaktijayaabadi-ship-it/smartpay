import { useState, useCallback } from 'react';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  type: ToastType;
}

let toastListeners: Array<(toast: ToastItem) => void> = [];

export function emitToast(toast: Omit<ToastItem, 'id'>) {
  const item: ToastItem = {
    ...toast,
    id: `toast_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
  };
  toastListeners.forEach((listener) => listener(item));
}

export function useToast() {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const addToast = useCallback((toast: ToastItem) => {
    setToasts((prev) => [...prev, toast]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== toast.id));
    }, 4000);
  }, []);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return {
    toasts,
    addToast,
    removeToast,
    toast: (opts: Omit<ToastItem, 'id'>) => emitToast(opts),
  };
}
