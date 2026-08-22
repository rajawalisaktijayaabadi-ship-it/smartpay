import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../../components/ui/button';
import { ShieldAlert, Headphones, LogOut } from 'lucide-react';

export interface SuspendedAccountViewProps {
  onNavigate: (route: string) => void;
}

export function SuspendedAccountView({ onNavigate }: SuspendedAccountViewProps) {
  const { logout, user } = useAuth();

  const handleLogout = async () => {
    await logout();
    onNavigate('/auth/login');
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center py-6 px-3 sm:px-6 max-w-lg mx-auto">
      <div className="w-full bg-white dark:bg-slate-950 rounded-2xl sm:rounded-3xl border border-rose-200 dark:border-rose-900/50 shadow-xl p-6 sm:p-10 text-center space-y-6">
        {/* Warning Icon */}
        <div className="w-16 h-16 rounded-2xl bg-rose-50 dark:bg-rose-950/80 border border-rose-200 dark:border-rose-800/80 flex items-center justify-center mx-auto text-rose-600 dark:text-rose-400 shadow-xs">
          <ShieldAlert className="w-8 h-8" />
        </div>

        <div className="space-y-2">
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Akun Sementara Dinonaktifkan
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-sm mx-auto leading-relaxed">
            Demi alasan keamanan kepatuhan finansial atau aktivitas mencurigakan, akses akun{' '}
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              {user?.email || 'Anda'}
            </span>{' '}
            telah dibatasi.
          </p>
        </div>

        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 text-left text-xs space-y-2 text-slate-600 dark:text-slate-400">
          <p className="font-semibold text-slate-800 dark:text-slate-200">
            Mengapa ini terjadi?
          </p>
          <ul className="list-disc list-inside space-y-1 pl-1">
            <li>Terlalu banyak percobaan autentikasi atau PIN yang salah.</li>
            <li>Pemeriksaan regulasi Anti-Money Laundering (AML) / KYC.</li>
            <li>Permintaan penonaktifan darurat oleh pemilik akun.</li>
          </ul>
        </div>

        <div className="space-y-3">
          <Button
            type="button"
            variant="primary"
            size="lg"
            onClick={() => onNavigate('/customer/ai-assistant')}
            className="w-full font-bold gap-2 cursor-pointer"
          >
            <Headphones className="w-4 h-4" />
            <span>Hubungi Customer Support SmartPay</span>
          </Button>

          <Button
            type="button"
            variant="outline"
            size="md"
            onClick={handleLogout}
            className="w-full text-xs gap-1.5 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Keluar & Masuk dengan Akun Lain</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
