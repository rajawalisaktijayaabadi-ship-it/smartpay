import React, { useState } from 'react';
import { Eye, EyeOff, Copy, Check } from 'lucide-react';
import { maskSecret } from '../../utils/security/secret-mask';
import { emitToast } from '../../hooks/use-toast';

interface SecretMaskProps {
  secret?: string;
  label?: string;
  canReveal?: boolean;
  className?: string;
}

export function SecretMask({ secret = 'iak_live_sec_9918239019238', label, canReveal = false, className = '' }: SecretMaskProps) {
  const [isRevealed, setIsRevealed] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    if (!secret) return;
    navigator.clipboard.writeText(secret);
    setCopied(true);
    emitToast({
      title: 'Kredensial Disalin',
      description: 'API Secret disalin ke clipboard.',
      type: 'info',
    });
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className={`inline-flex items-center gap-2 p-2 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 font-mono text-xs ${className}`}>
      {label && <span className="text-slate-500 font-sans text-[11px] font-medium">{label}:</span>}
      <span className="text-slate-900 dark:text-slate-100 tracking-wider">
        {isRevealed ? secret : maskSecret(secret)}
      </span>

      <div className="flex items-center gap-1 ml-auto">
        {canReveal && (
          <button
            type="button"
            onClick={() => setIsRevealed(!isRevealed)}
            className="p-1 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition-colors"
            title={isRevealed ? 'Sembunyikan' : 'Tampilkan Secret'}
          >
            {isRevealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
          </button>
        )}
        <button
          type="button"
          onClick={handleCopy}
          className="p-1 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition-colors"
          title="Salin ke Clipboard"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
        </button>
      </div>
    </div>
  );
}
