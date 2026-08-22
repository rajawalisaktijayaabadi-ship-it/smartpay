import React from 'react';
import {
  ShieldCheck,
  Mail,
  Phone,
  KeyRound,
  Lock,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { UserProfileDetails } from '../../types/profile';
import { Badge } from '../ui/badge';
import { Tooltip } from '../ui/tooltip';

interface VerificationBadgesProps {
  profile: UserProfileDetails;
}

export function VerificationBadges({ profile }: VerificationBadgesProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {/* Email Verification */}
      <Tooltip content={profile.emailStatus === 'VERIFIED' ? 'Email terverifikasi' : 'Email belum diverifikasi'}>
        <div
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border transition-all ${
            profile.emailStatus === 'VERIFIED'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
              : 'bg-amber-500/10 border-amber-500/30 text-amber-700 dark:text-amber-300'
          }`}
        >
          <Mail className="w-3.5 h-3.5" />
          <span>{profile.emailStatus === 'VERIFIED' ? 'Email Verified' : 'Email Unverified'}</span>
        </div>
      </Tooltip>

      {/* Phone Verification */}
      <Tooltip content={profile.phoneStatus === 'VERIFIED' ? 'Nomor ponsel & WhatsApp terverifikasi' : 'Nomor belum diverifikasi'}>
        <div
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border transition-all ${
            profile.phoneStatus === 'VERIFIED'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
              : 'bg-amber-500/10 border-amber-500/30 text-amber-700 dark:text-amber-300'
          }`}
        >
          <Phone className="w-3.5 h-3.5" />
          <span>{profile.phoneStatus === 'VERIFIED' ? 'Phone Verified' : 'Phone Unverified'}</span>
        </div>
      </Tooltip>

      {/* KYC Status */}
      <Tooltip content={`Tingkat Verifikasi: ${profile.kycLevel}`}>
        <div
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border transition-all ${
            profile.kycStatus === 'APPROVED'
              ? 'bg-indigo-500/10 border-indigo-500/30 text-indigo-700 dark:text-indigo-300'
              : profile.kycStatus === 'SUBMITTED' || profile.kycStatus === 'UNDER_REVIEW'
              ? 'bg-amber-500/10 border-amber-500/30 text-amber-700 dark:text-amber-300'
              : 'bg-slate-500/10 border-slate-500/30 text-slate-700 dark:text-slate-300'
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>
            {profile.kycStatus === 'APPROVED'
              ? `KYC ${profile.kycLevel}`
              : profile.kycStatus === 'SUBMITTED' || profile.kycStatus === 'UNDER_REVIEW'
              ? 'KYC Under Review'
              : 'KYC Basic'}
          </span>
        </div>
      </Tooltip>

      {/* 2FA Status */}
      <Tooltip content={profile.twoFactorState === 'ENABLED' ? '2FA Authenticator Aktif' : '2FA Belum Aktif'}>
        <div
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border transition-all ${
            profile.twoFactorState === 'ENABLED'
              ? 'bg-purple-500/10 border-purple-500/30 text-purple-700 dark:text-purple-300'
              : 'bg-slate-500/10 border-slate-500/30 text-slate-600 dark:text-slate-400'
          }`}
        >
          <Lock className="w-3.5 h-3.5" />
          <span>{profile.twoFactorState === 'ENABLED' ? '2FA Active' : '2FA Inactive'}</span>
        </div>
      </Tooltip>

      {/* PIN Status */}
      <Tooltip content={profile.pinConfigured ? 'PIN Transaksi 6 Digit Aktif' : 'PIN Transaksi Belum Dibuat'}>
        <div
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border transition-all ${
            profile.pinConfigured
              ? 'bg-cyan-500/10 border-cyan-500/30 text-cyan-700 dark:text-cyan-300'
              : 'bg-rose-500/10 border-rose-500/30 text-rose-700 dark:text-rose-300'
          }`}
        >
          <KeyRound className="w-3.5 h-3.5" />
          <span>{profile.pinConfigured ? 'PIN Set' : 'PIN Required'}</span>
        </div>
      </Tooltip>
    </div>
  );
}
