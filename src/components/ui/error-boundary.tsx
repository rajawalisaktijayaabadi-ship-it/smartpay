import React, { useState } from 'react';
import { AlertTriangle, RefreshCcw } from 'lucide-react';
import { Button } from './button';

interface Props {
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

export function ErrorBoundary({ children, fallback }: Props) {
  const [hasError, setHasError] = useState(false);

  if (hasError) {
    if (fallback) return <>{fallback}</>;

    return (
      <div className="min-h-[320px] flex flex-col items-center justify-center p-6 text-center">
        <div className="w-12 h-12 rounded-2xl bg-rose-100 dark:bg-rose-950/50 text-rose-600 flex items-center justify-center mb-4">
          <AlertTriangle className="w-6 h-6" />
        </div>
        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-1">
          Terjadi Kesalahan Tampilan
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mb-5 leading-relaxed">
          Komponen ini mengalami kendala teknis sementara. Data Anda tetap aman di sistem.
        </p>
        <Button
          size="sm"
          variant="outline"
          leftIcon={<RefreshCcw className="w-4 h-4" />}
          onClick={() => setHasError(false)}
        >
          Muat Ulang Komponen
        </Button>
      </div>
    );
  }

  return <>{children}</>;
}
