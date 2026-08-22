import React, { useState } from 'react';
import { Modal } from '../ui/modal';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { AlertTriangle, ShieldAlert } from 'lucide-react';

interface DangerousActionDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  title: string;
  description: string;
  confirmText?: string;
  expectedConfirmationPhrase?: string;
  isLoading?: boolean;
  children?: React.ReactNode;
}

export function DangerousActionDialog({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  confirmText = 'Konfirmasi & Eksekusi',
  expectedConfirmationPhrase,
  isLoading = false,
  children,
}: DangerousActionDialogProps) {
  const [typedPhrase, setTypedPhrase] = useState('');

  const isConfirmationValid = expectedConfirmationPhrase
    ? typedPhrase.trim().toLowerCase() === expectedConfirmationPhrase.trim().toLowerCase()
    : true;

  const handleConfirm = async () => {
    if (!isConfirmationValid) return;
    await onConfirm();
    setTypedPhrase('');
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => {
        if (!isLoading) {
          setTypedPhrase('');
          onClose();
        }
      }}
      title={title}
      description="Operasi berisiko tinggi memerlukan otorisasi eksplisit"
      maxWidth="sm"
    >
      <div className="space-y-4 text-left">
        <div className="flex items-start gap-3 p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-300 text-xs">
          <ShieldAlert className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div className="font-bold">Peringatan Keamanan Kritis</div>
            <div>{description}</div>
            <div className="text-[11px] opacity-80 pt-1">
              Aktivitas ini akan dicatat secara permanen di Immutable Audit Logs.
            </div>
          </div>
        </div>

        {children}

        {expectedConfirmationPhrase && (
          <div className="space-y-2">
            <label className="text-xs text-slate-600 dark:text-slate-400">
              Ketik <span className="font-mono font-bold text-rose-600 dark:text-rose-400">{expectedConfirmationPhrase}</span> untuk mengonfirmasi:
            </label>
            <Input
              value={typedPhrase}
              onChange={(e) => setTypedPhrase(e.target.value)}
              placeholder={`Ketik "${expectedConfirmationPhrase}"`}
              disabled={isLoading}
            />
          </div>
        )}

        <div className="flex items-center gap-2 pt-2">
          <Button
            variant="outline"
            className="w-1/2"
            onClick={() => {
              setTypedPhrase('');
              onClose();
            }}
            disabled={isLoading}
          >
            Batalkan
          </Button>
          <Button
            className="w-1/2 bg-rose-600 hover:bg-rose-500 text-white"
            onClick={handleConfirm}
            isLoading={isLoading}
            disabled={!isConfirmationValid || isLoading}
            leftIcon={<AlertTriangle className="w-4 h-4" />}
          >
            {confirmText}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
