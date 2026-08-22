import React, { useState } from 'react';
import {
  ShieldCheck,
  Smartphone,
  Copy,
  Check,
  Download,
  AlertTriangle,
  Lock,
  ArrowRight,
  RefreshCw,
} from 'lucide-react';
import { Modal } from '../ui/modal';
import { Button } from '../ui/button';
import { TwoFactorSetupData } from '../../types/profile';
import { accountSecurityService } from '../../services/security/account-security.service';

interface TwoFactorSetupModalProps {
  userId: string;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function TwoFactorSetupModal({ userId, isOpen, onClose, onSuccess }: TwoFactorSetupModalProps) {
  const [step, setStep] = useState<'LOADING' | 'SCAN' | 'VERIFY' | 'BACKUP_CODES'>('SCAN');
  const [setupData, setSetupData] = useState<TwoFactorSetupData | null>(null);
  const [verificationToken, setVerificationToken] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState(false);
  const [copiedBackup, setCopiedBackup] = useState(false);

  // Initialize 2FA payload when opened
  React.useEffect(() => {
    if (isOpen) {
      setStep('LOADING');
      setErrorMessage(null);
      accountSecurityService
        .setup2Fa(userId)
        .then((data) => {
          setSetupData(data);
          setStep('SCAN');
        })
        .catch((err) => {
          setErrorMessage(err.message || 'Gagal menyiapkan data 2FA.');
        });
    }
  }, [isOpen, userId]);

  const handleCopyKey = () => {
    if (setupData?.manualEntryKey) {
      navigator.clipboard.writeText(setupData.manualEntryKey.replace(/\s+/g, ''));
      setCopiedKey(true);
      setTimeout(() => setCopiedKey(false), 2000);
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!setupData) return;
    setErrorMessage(null);

    const cleanToken = verificationToken.replace(/\D/g, '');
    if (cleanToken.length !== 6) {
      setErrorMessage('Kode verifikasi harus 6 digit angka.');
      return;
    }

    try {
      setIsLoading(true);
      await accountSecurityService.confirmAndEnable2Fa(
        userId,
        cleanToken,
        setupData.secret,
        setupData.backupCodes
      );
      setStep('BACKUP_CODES');
    } catch (err: any) {
      setErrorMessage(err.message || 'Kode verifikasi tidak cocok.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDownloadBackupCodes = () => {
    if (!setupData) return;
    const content = `SMARTPAY INDONESIA - EMERGENCY 2FA BACKUP RECOVERY CODES\nTanggal Dibuat: ${new Date().toLocaleString(
      'id-ID'
    )}\n\nPERINGATAN: Simpan kode ini di tempat yang aman. Setiap kode hanya dapat digunakan 1 kali jika Anda kehilangan akses ke aplikasi authenticator.\n\n${setupData.backupCodes
      .map((c, i) => `${i + 1}. ${c}`)
      .join('\n')}\n`;

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `smartpay-2fa-backup-codes-${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyBackupCodes = () => {
    if (!setupData) return;
    navigator.clipboard.writeText(setupData.backupCodes.join('\n'));
    setCopiedBackup(true);
    setTimeout(() => setCopiedBackup(false), 2000);
  };

  const handleFinish = () => {
    onSuccess();
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Autentikasi Dua Faktor (2FA TOTP)"
      description="Tingkatkan keamanan akun Anda dengan verifikasi berbasis waktu (Google Authenticator, Microsoft Authenticator, atau 1Password)."
      maxWidth="md"
    >
      <div className="space-y-4 text-left">
        {errorMessage && (
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 text-rose-500" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* STEP 1 & 2: SCAN & VERIFY */}
        {(step === 'SCAN' || step === 'VERIFY') && setupData && (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-center space-y-3">
              <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                1. Pindai kode QR ini menggunakan aplikasi Authenticator Anda:
              </div>

              <div className="p-3 bg-white rounded-xl inline-block shadow-md mx-auto">
                <img
                  src={setupData.qrCodeUrl}
                  alt="2FA QR Code"
                  className="w-48 h-48 mx-auto"
                />
              </div>

              <div className="text-xs text-slate-500 dark:text-slate-400">
                Tidak bisa scan QR? Masukkan kode rahasia secara manual:
              </div>

              <div className="flex items-center justify-center gap-2">
                <code className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-mono font-bold text-xs tracking-wider text-indigo-600 dark:text-indigo-400 select-all">
                  {setupData.manualEntryKey}
                </code>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleCopyKey}
                  leftIcon={copiedKey ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                  className="text-xs"
                >
                  {copiedKey ? 'Disalin' : 'Salin'}
                </Button>
              </div>
            </div>

            <form onSubmit={handleVerify} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  2. Masukkan 6 Digit Kode dari Aplikasi Authenticator
                </label>
                <input
                  type="text"
                  maxLength={6}
                  value={verificationToken}
                  onChange={(e) => setVerificationToken(e.target.value.replace(/\D/g, ''))}
                  placeholder="Contoh: 849201"
                  className="w-full text-center text-2xl font-mono font-black tracking-widest px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 focus:ring-2 focus:ring-indigo-500 text-slate-900 dark:text-slate-100"
                  autoFocus
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={onClose} disabled={isLoading}>
                  Batal
                </Button>
                <Button
                  type="submit"
                  disabled={isLoading || verificationToken.length !== 6}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white"
                >
                  {isLoading ? 'Memverifikasi...' : 'Aktifkan 2FA'}
                </Button>
              </div>
            </form>
          </div>
        )}

        {/* STEP 3: BACKUP CODES DOWNLOAD */}
        {step === 'BACKUP_CODES' && setupData && (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-800 dark:text-emerald-300 flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
              <div>
                <div className="font-bold text-sm">2FA Berhasil Diaktifkan!</div>
                <p className="mt-0.5">
                  Simpan 8 kode pemulihan darurat ini di tempat aman (password manager atau cetak fisik). Setiap kode hanya berlaku untuk satu kali pemulihan jika Anda kehilangan HP.
                </p>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-slate-900 text-white border border-slate-800 font-mono text-sm">
              <div className="grid grid-cols-2 gap-2 text-center">
                {setupData.backupCodes.map((code, idx) => (
                  <div key={idx} className="p-2 rounded-lg bg-slate-800/80 border border-slate-700/60 font-bold tracking-widest text-emerald-400 text-xs sm:text-sm">
                    {code}
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleDownloadBackupCodes}
                  leftIcon={<Download className="w-3.5 h-3.5" />}
                  className="text-xs"
                >
                  Download TXT
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleCopyBackupCodes}
                  leftIcon={copiedBackup ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                  className="text-xs"
                >
                  {copiedBackup ? 'Disalin' : 'Salin Semua'}
                </Button>
              </div>

              <Button
                onClick={handleFinish}
                className="bg-emerald-600 hover:bg-emerald-500 text-white"
              >
                Selesai & Tutup
              </Button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
