import React, { useState } from 'react';
import {
  KeyRound,
  Lock,
  Eye,
  EyeOff,
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
} from 'lucide-react';
import { Modal } from '../ui/modal';
import { Button } from '../ui/button';
import { accountSecurityService } from '../../services/security/account-security.service';

interface PinModalProps {
  userId: string;
  isConfigured: boolean;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function PinModal({
  userId,
  isConfigured,
  isOpen,
  onClose,
  onSuccess,
}: PinModalProps) {
  const [mode, setMode] = useState<'CREATE' | 'CHANGE' | 'FORGOT'>(
    isConfigured ? 'CHANGE' : 'CREATE'
  );
  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  React.useEffect(() => {
    if (isOpen) {
      setMode(isConfigured ? 'CHANGE' : 'CREATE');
      setCurrentPin('');
      setNewPin('');
      setConfirmPin('');
      setOtpCode('');
      setErrorMessage(null);
    }
  }, [isOpen, isConfigured]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    try {
      setIsLoading(true);

      if (mode === 'CREATE') {
        if (newPin.length !== 6 || confirmPin.length !== 6) {
          throw new Error('PIN harus terdiri dari 6 digit angka.');
        }
        await accountSecurityService.createPin(userId, newPin, confirmPin);
      } else if (mode === 'CHANGE') {
        if (currentPin.length !== 6 || newPin.length !== 6 || confirmPin.length !== 6) {
          throw new Error('Semua input PIN harus 6 digit angka.');
        }
        await accountSecurityService.changePin(userId, currentPin, newPin, confirmPin);
      } else if (mode === 'FORGOT') {
        if (otpCode.length !== 6 || newPin.length !== 6 || confirmPin.length !== 6) {
          throw new Error('Kode OTP dan PIN baru harus 6 digit angka.');
        }
        await accountSecurityService.resetPinWithOtp(userId, otpCode, newPin, confirmPin);
      }

      onSuccess();
      onClose();
    } catch (err: any) {
      setErrorMessage(err.message || 'Terjadi kesalahan saat memproses PIN.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        mode === 'CREATE'
          ? 'Buat PIN Transaksi 6 Digit'
          : mode === 'CHANGE'
          ? 'Ubah PIN Transaksi'
          : 'Atur Ulang PIN (Lupa PIN)'
      }
      description="PIN transaksi digunakan untuk mengotorisasi pembayaran, transfer saldo, dan perubahan data sensitif."
      maxWidth="sm"
    >
      <form onSubmit={handleSubmit} className="space-y-4 text-left">
        {errorMessage && (
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 text-rose-500 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Current PIN (Change Mode only) */}
        {mode === 'CHANGE' && (
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                PIN Transaksi Saat Ini
              </label>
              <button
                type="button"
                onClick={() => {
                  setMode('FORGOT');
                  setErrorMessage(null);
                }}
                className="text-[11px] text-indigo-600 dark:text-indigo-400 hover:underline font-semibold"
              >
                Lupa PIN?
              </button>
            </div>
            <input
              type={showPin ? 'text' : 'password'}
              maxLength={6}
              value={currentPin}
              onChange={(e) => setCurrentPin(e.target.value.replace(/\D/g, ''))}
              placeholder="••••••"
              className="w-full text-center text-xl font-mono tracking-widest px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 focus:ring-2 focus:ring-indigo-500"
              autoFocus
            />
          </div>
        )}

        {/* OTP Code (Forgot Mode only) */}
        {mode === 'FORGOT' && (
          <div className="space-y-2">
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-800 dark:text-amber-300">
              Kode verifikasi OTP 6 digit telah dikirimkan ke nomor ponsel/WhatsApp terdaftar Anda.
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Kode OTP Verifikasi (6 Digit)
              </label>
              <input
                type="text"
                maxLength={6}
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                placeholder="123456"
                className="w-full text-center text-xl font-mono tracking-widest px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>
        )}

        {/* New PIN */}
        <div>
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
            {mode === 'CREATE' ? 'Masukkan PIN 6 Digit' : 'PIN Baru (6 Digit)'}
          </label>
          <input
            type={showPin ? 'text' : 'password'}
            maxLength={6}
            value={newPin}
            onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ''))}
            placeholder="••••••"
            className="w-full text-center text-xl font-mono tracking-widest px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        {/* Confirm PIN */}
        <div>
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
            Konfirmasi PIN Baru
          </label>
          <input
            type={showPin ? 'text' : 'password'}
            maxLength={6}
            value={confirmPin}
            onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, ''))}
            placeholder="••••••"
            className="w-full text-center text-xl font-mono tracking-widest px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        {/* Toggle Show PIN & Security notice */}
        <div className="flex items-center justify-between text-xs text-slate-500">
          <button
            type="button"
            onClick={() => setShowPin(!showPin)}
            className="flex items-center gap-1 hover:text-slate-800 dark:hover:text-slate-200"
          >
            {showPin ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            <span>{showPin ? 'Sembunyikan Angka' : 'Tampilkan Angka'}</span>
          </button>
          <span>Hindari tanggal lahir & angka berurutan</span>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
          <Button type="button" variant="outline" onClick={onClose} disabled={isLoading}>
            Batal
          </Button>
          <Button
            type="submit"
            disabled={isLoading || newPin.length !== 6 || confirmPin.length !== 6}
            className="bg-indigo-600 hover:bg-indigo-500 text-white"
          >
            {isLoading ? 'Menyimpan...' : mode === 'CREATE' ? 'Buat PIN' : 'Simpan PIN'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
