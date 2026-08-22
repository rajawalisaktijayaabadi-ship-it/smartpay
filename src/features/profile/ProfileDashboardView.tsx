import React, { useState, useEffect } from 'react';
import {
  User,
  Shield,
  KeyRound,
  FileCheck,
  Lock,
  Phone,
  Mail,
  MapPin,
  Building,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Sparkles,
  Camera,
  Smartphone,
  Save,
  ArrowRight,
  ShieldAlert,
} from 'lucide-react';
import { UserProfileDetails, ProfileCompletionScore } from '../../types/profile';
import {
  KycProfile,
  KycDocument,
  KycLevel,
  KycApplicationStatus,
  IndonesiaDocumentType,
} from '../../types/kyc';
import { profileService } from '../../services/profile/profile.service';
import { kycService } from '../../services/kyc/kyc.service';
import { accountSecurityService } from '../../services/security/account-security.service';
import { VerificationBadges } from '../../components/profile/VerificationBadges';
import { ProfileCompletionBar } from '../../components/profile/ProfileCompletionBar';
import { DocumentUploader } from '../../components/kyc/DocumentUploader';
import { DocumentPreviewModal } from '../../components/kyc/DocumentPreviewModal';
import { PinModal } from '../../components/security/PinModal';
import { TwoFactorSetupModal } from '../../components/security/TwoFactorSetupModal';
import { DeviceManagementCard } from '../../components/security/DeviceManagementCard';
import { LoginHistoryTable } from '../../components/security/LoginHistoryTable';
import { Button } from '../../components/ui/button';
import { KycRequirementService } from '../../services/kyc/kyc-requirement.service';

interface ProfileDashboardViewProps {
  currentUserId?: string;
  initialTab?: 'overview' | 'personal' | 'contact' | 'security' | 'kyc';
}

export function ProfileDashboardView({
  currentUserId = 'usr_cust_01',
  initialTab = 'overview',
}: ProfileDashboardViewProps) {
  const [activeTab, setActiveTab] = useState<'overview' | 'personal' | 'contact' | 'security' | 'kyc'>(
    initialTab
  );
  const [profile, setProfile] = useState<UserProfileDetails | null>(null);
  const [kycProfile, setKycProfile] = useState<KycProfile | null>(null);
  const [completionScore, setCompletionScore] = useState<ProfileCompletionScore | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [previewDoc, setPreviewDoc] = useState<KycDocument | null>(null);

  // Security Modals
  const [isPinModalOpen, setIsPinModalOpen] = useState(false);
  const [is2FaModalOpen, setIs2FaModalOpen] = useState(false);
  const [isDisabling2Fa, setIsDisabling2Fa] = useState(false);
  const [twoFaDisableCode, setTwoFaDisableCode] = useState('');

  // Personal Info Form State
  const [personalForm, setPersonalForm] = useState({
    fullName: '',
    displayName: '',
    birthPlace: '',
    birthDate: '',
    gender: 'MALE' as 'MALE' | 'FEMALE',
    occupation: '',
    address: '',
    province: '',
    city: '',
    district: '',
    postalCode: '',
  });
  const [isSavingPersonal, setIsSavingPersonal] = useState(false);
  const [personalSaveSuccess, setPersonalSaveSuccess] = useState(false);

  // Contact Form States
  const [emailInput, setEmailInput] = useState('');
  const [phoneInput, setPhoneInput] = useState('');
  const [emailOtp, setEmailOtp] = useState('');
  const [phoneOtp, setPhoneOtp] = useState('');
  const [emailChallenge, setEmailChallenge] = useState<string | null>(null);
  const [phoneChallenge, setPhoneChallenge] = useState<string | null>(null);
  const [contactMessage, setContactMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  // KYC Submit State
  const [isSubmittingKyc, setIsSubmittingKyc] = useState(false);
  const [kycSubmitError, setKycSubmitError] = useState<string | null>(null);
  const [kycSubmitSuccess, setKycSubmitSuccess] = useState(false);

  const loadData = async () => {
    try {
      setIsLoading(true);
      const [profData, kycData, compData] = await Promise.all([
        profileService.getProfile(currentUserId),
        kycService.getKycProfile(currentUserId),
        profileService.getProfileCompletion(currentUserId),
      ]);

      setProfile(profData);
      setKycProfile(kycData);
      setCompletionScore(compData);

      setPersonalForm({
        fullName: profData.fullName || '',
        displayName: profData.displayName || '',
        birthPlace: profData.birthPlace || '',
        birthDate: profData.birthDate || '',
        gender: (profData.gender as any) || 'MALE',
        occupation: profData.occupation || '',
        address: profData.address || '',
        province: profData.province || '',
        city: profData.city || '',
        district: profData.district || '',
        postalCode: profData.postalCode || '',
      });

      setEmailInput(profData.email);
      setPhoneInput(profData.phone || '');
    } catch (err) {
      console.error('Failed to load profile data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [currentUserId]);

  const handleSavePersonal = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setIsSavingPersonal(true);
      setPersonalSaveSuccess(false);
      const updated = await profileService.updatePersonalInfo(currentUserId, personalForm);
      setProfile(updated);
      setPersonalSaveSuccess(true);
      const newScore = await profileService.getProfileCompletion(currentUserId);
      setCompletionScore(newScore);
      setTimeout(() => setPersonalSaveSuccess(false), 4000);
    } catch (err: any) {
      alert(err?.message || 'Gagal menyimpan data personal.');
    } finally {
      setIsSavingPersonal(false);
    }
  };

  const handleRequestEmailChange = async () => {
    try {
      setContactMessage(null);
      const res = await profileService.requestEmailChange(currentUserId, emailInput);
      setEmailChallenge(res.challengeId);
      setContactMessage({ text: res.message, type: 'success' });
    } catch (err: any) {
      setContactMessage({ text: err?.message || 'Gagal meminta perubahan email.', type: 'error' });
    }
  };

  const handleConfirmEmailChange = async () => {
    try {
      setContactMessage(null);
      const updated = await profileService.confirmEmailChange(currentUserId, emailInput, emailOtp);
      setProfile(updated);
      setEmailChallenge(null);
      setEmailOtp('');
      setContactMessage({ text: 'Email berhasil diperbarui dan diverifikasi!', type: 'success' });
      loadData();
    } catch (err: any) {
      setContactMessage({ text: err?.message || 'Kode OTP salah.', type: 'error' });
    }
  };

  const handleRequestPhoneChange = async () => {
    try {
      setContactMessage(null);
      const res = await profileService.requestPhoneChange(currentUserId, phoneInput);
      setPhoneChallenge(res.challengeId);
      setContactMessage({ text: res.message, type: 'success' });
    } catch (err: any) {
      setContactMessage({ text: err?.message || 'Gagal meminta perubahan nomor.', type: 'error' });
    }
  };

  const handleConfirmPhoneChange = async () => {
    try {
      setContactMessage(null);
      const updated = await profileService.confirmPhoneChange(currentUserId, phoneInput, phoneOtp);
      setProfile(updated);
      setPhoneChallenge(null);
      setPhoneOtp('');
      setContactMessage({ text: 'Nomor telepon/WhatsApp berhasil diperbarui!', type: 'success' });
      loadData();
    } catch (err: any) {
      setContactMessage({ text: err?.message || 'Kode OTP salah.', type: 'error' });
    }
  };

  const handleDocumentUploaded = (newDoc: KycDocument) => {
    if (kycProfile) {
      const existingIdx = kycProfile.documents.findIndex((d) => d.documentType === newDoc.documentType);
      const updatedDocs = [...kycProfile.documents];
      if (existingIdx >= 0) {
        updatedDocs[existingIdx] = newDoc;
      } else {
        updatedDocs.unshift(newDoc);
      }
      setKycProfile({ ...kycProfile, documents: updatedDocs });
    }
    loadData();
  };

  const handleSubmitKyc = async () => {
    if (!kycProfile) return;
    try {
      setIsSubmittingKyc(true);
      setKycSubmitError(null);
      const updated = await kycService.submitKycApplication(currentUserId, kycProfile.id, {
        nik: personalForm.fullName ? '3273011508920002' : undefined,
        birthPlace: personalForm.birthPlace,
        birthDate: personalForm.birthDate,
        gender: personalForm.gender,
        address: personalForm.address,
        province: personalForm.province,
        city: personalForm.city,
        district: personalForm.district,
        postalCode: personalForm.postalCode,
        occupation: personalForm.occupation,
      });
      setKycProfile(updated);
      setKycSubmitSuccess(true);
      loadData();
    } catch (err: any) {
      setKycSubmitError(err?.message || 'Gagal mengirimkan pengajuan KYC.');
    } finally {
      setIsSubmittingKyc(false);
    }
  };

  const handleDisable2FaConfirm = async () => {
    try {
      await accountSecurityService.disable2Fa(currentUserId, twoFaDisableCode);
      setIsDisabling2Fa(false);
      setTwoFaDisableCode('');
      loadData();
      alert('2FA berhasil dinonaktifkan.');
    } catch (err: any) {
      alert(err?.message || 'Gagal menonaktifkan 2FA.');
    }
  };

  if (isLoading || !profile) {
    return (
      <div className="p-8 text-center space-y-3">
        <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto" />
        <div className="text-xs text-slate-500 font-medium">Memuat profil dan pengaturan keamanan...</div>
      </div>
    );
  }

  const kycRule = KycRequirementService.getRequirement(
    profile.accountType,
    profile.kycLevel
  );

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-12">
      {/* 1. TOP HEADER & HERO CARD */}
      <div className="p-6 md:p-8 rounded-3xl bg-gradient-to-br from-slate-900 via-slate-800 to-indigo-950 text-white shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
        
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-4 sm:gap-6">
            <div className="relative">
              <img
                src={profile.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=400&auto=format&fit=crop&q=80'}
                alt={profile.fullName}
                referrerPolicy="no-referrer"
                className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl object-cover border-2 border-white/20 shadow-lg"
              />
              <div className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-emerald-500 border-2 border-slate-900 flex items-center justify-center text-white shadow-xs">
                <CheckCircle2 className="w-3.5 h-3.5" />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                  {profile.fullName || profile.displayName || 'Pengguna SmartPay'}
                </h1>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-black tracking-wider uppercase bg-indigo-500/30 text-indigo-200 border border-indigo-400/30">
                  {profile.role}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-300 font-mono">
                {profile.email} • {profile.phone || 'Nomor HP belum diatur'}
              </p>
              <div className="pt-1">
                <VerificationBadges profile={profile} />
              </div>
            </div>
          </div>

          <div className="flex md:flex-col items-end justify-between md:justify-center gap-2 border-t md:border-t-0 border-white/10 pt-3 md:pt-0">
            <div className="text-left md:text-right">
              <div className="text-[11px] text-slate-400">Limit Transaksi Harian:</div>
              <div className="text-lg font-black text-emerald-400 font-mono">
                Rp {kycRule.dailyTransactionLimitRp.toLocaleString('id-ID')}
              </div>
            </div>
            <div className="text-left md:text-right text-[11px] text-slate-400">
              Maks Saldo: Rp {kycRule.maxWalletBalanceRp.toLocaleString('id-ID')}
            </div>
          </div>
        </div>
      </div>

      {/* 2. PROFILE COMPLETION PROGRESS BAR */}
      {completionScore && (
        <ProfileCompletionBar
          score={completionScore}
          onNavigate={(route) => {
            if (route.includes('verification')) setActiveTab('kyc');
            else if (route.includes('security')) setActiveTab('security');
            else setActiveTab('personal');
          }}
        />
      )}

      {/* 3. NAVIGATION TABS */}
      <div className="flex items-center gap-1 border-b border-slate-200 dark:border-slate-800 overflow-x-auto pb-px">
        {[
          { id: 'overview', label: 'Ringkasan Akun', icon: <Sparkles className="w-4 h-4" /> },
          { id: 'personal', label: 'Data Personal', icon: <User className="w-4 h-4" /> },
          { id: 'contact', label: 'Kontak & Verifikasi', icon: <Phone className="w-4 h-4" /> },
          { id: 'security', label: 'Pusat Keamanan & 2FA', icon: <Lock className="w-4 h-4" /> },
          { id: 'kyc', label: 'Verifikasi Identitas (KYC)', icon: <FileCheck className="w-4 h-4" /> },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex items-center gap-2 px-4 py-3 text-xs sm:text-sm font-bold transition-all border-b-2 whitespace-nowrap cursor-pointer ${
              activeTab === tab.id
                ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400 bg-indigo-50/50 dark:bg-indigo-950/30 rounded-t-xl'
                : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:border-slate-300'
            }`}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </div>

      {/* 4. TAB CONTENTS */}

      {/* TAB 1: OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Account Security Card */}
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Shield className="w-5 h-5 text-indigo-500" />
              Perlindungan & Keamanan Akun
            </h3>
            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60">
                <div>
                  <div className="font-bold text-slate-800 dark:text-slate-200">Autentikasi Dua Faktor (2FA)</div>
                  <div className="text-slate-400 mt-0.5">Google / Microsoft Authenticator</div>
                </div>
                <span className={`font-bold px-2.5 py-1 rounded-full text-[11px] ${
                  profile.twoFactorState === 'ENABLED'
                    ? 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20'
                    : 'bg-rose-500/10 text-rose-600 border border-rose-500/20'
                }`}>
                  {profile.twoFactorState === 'ENABLED' ? 'Aktif' : 'Nonaktif'}
                </span>
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60">
                <div>
                  <div className="font-bold text-slate-800 dark:text-slate-200">PIN Transaksi 6 Digit</div>
                  <div className="text-slate-400 mt-0.5">Otorisasi transfer & penarikan dana</div>
                </div>
                <span className={`font-bold px-2.5 py-1 rounded-full text-[11px] ${
                  profile.pinConfigured
                    ? 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20'
                    : 'bg-rose-500/10 text-rose-600 border border-rose-500/20'
                }`}>
                  {profile.pinConfigured ? 'Telah Diatur' : 'Belum Diatur'}
                </span>
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60">
                <div>
                  <div className="font-bold text-slate-800 dark:text-slate-200">Status Verifikasi Identitas (KYC)</div>
                  <div className="text-slate-400 mt-0.5">Regulasi Bank Indonesia & OJK</div>
                </div>
                <span className="font-bold px-2.5 py-1 rounded-full text-[11px] bg-indigo-500/10 text-indigo-600 border border-indigo-500/20">
                  {profile.kycStatus} ({profile.kycLevel})
                </span>
              </div>
            </div>

            <Button
              onClick={() => setActiveTab('security')}
              className="w-full bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 text-white text-xs"
              rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
            >
              Buka Pengaturan Keamanan Lengkap
            </Button>
          </div>

          {/* Account Limits & Benefits Card */}
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-amber-500" />
              Tingkat Akun & Batas Transaksi
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {kycRule.description}
            </p>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60">
                <span className="text-[10px] text-slate-400 font-bold block uppercase tracking-wider">
                  Limit Transaksi Harian
                </span>
                <span className="text-sm font-black text-slate-900 dark:text-slate-100 font-mono">
                  Rp {kycRule.dailyTransactionLimitRp.toLocaleString('id-ID')}
                </span>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60">
                <span className="text-[10px] text-slate-400 font-bold block uppercase tracking-wider">
                  Limit Bulanan
                </span>
                <span className="text-sm font-black text-slate-900 dark:text-slate-100 font-mono">
                  Rp {kycRule.monthlyTransactionLimitRp.toLocaleString('id-ID')}
                </span>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60">
                <span className="text-[10px] text-slate-400 font-bold block uppercase tracking-wider">
                  Maks Saldo Dompet
                </span>
                <span className="text-sm font-black text-slate-900 dark:text-slate-100 font-mono">
                  Rp {kycRule.maxWalletBalanceRp.toLocaleString('id-ID')}
                </span>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60">
                <span className="text-[10px] text-slate-400 font-bold block uppercase tracking-wider">
                  Tipe Akun
                </span>
                <span className="text-sm font-black text-indigo-600 dark:text-indigo-400 font-mono">
                  {profile.accountType}
                </span>
              </div>
            </div>

            <Button
              variant="outline"
              onClick={() => setActiveTab('kyc')}
              className="w-full text-xs"
              rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
            >
              Tingkatkan Limit via Upgrade KYC
            </Button>
          </div>
        </div>
      )}

      {/* TAB 2: PERSONAL INFORMATION */}
      {activeTab === 'personal' && (
        <form onSubmit={handleSavePersonal} className="p-6 md:p-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Informasi Personal & Identitas
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Data resmi kependudukan sesuai dengan dokumen kartu identitas Anda.
              </p>
            </div>
            {personalSaveSuccess && (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-3 py-1 rounded-full border border-emerald-500/20">
                <CheckCircle2 className="w-3.5 h-3.5" /> Tersimpan Sukses!
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                Nama Lengkap (Sesuai KTP) *
              </label>
              <input
                type="text"
                required
                value={personalForm.fullName}
                onChange={(e) => setPersonalForm({ ...personalForm, fullName: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                Nama Panggilan / Display Name
              </label>
              <input
                type="text"
                value={personalForm.displayName}
                onChange={(e) => setPersonalForm({ ...personalForm, displayName: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                Tempat Lahir
              </label>
              <input
                type="text"
                value={personalForm.birthPlace}
                onChange={(e) => setPersonalForm({ ...personalForm, birthPlace: e.target.value })}
                placeholder="Contoh: Bandung"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                Tanggal Lahir
              </label>
              <input
                type="date"
                value={personalForm.birthDate}
                onChange={(e) => setPersonalForm({ ...personalForm, birthDate: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                Jenis Kelamin
              </label>
              <select
                value={personalForm.gender}
                onChange={(e) => setPersonalForm({ ...personalForm, gender: e.target.value as any })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500"
              >
                <option value="MALE">Laki-Laki</option>
                <option value="FEMALE">Perempuan</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                Pekerjaan / Bidang Usaha
              </label>
              <input
                type="text"
                value={personalForm.occupation}
                onChange={(e) => setPersonalForm({ ...personalForm, occupation: e.target.value })}
                placeholder="Contoh: Karyawan Swasta / Agen Pulsa"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div className="space-y-4 pt-2 border-t border-slate-200 dark:border-slate-800">
            <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200">
              Alamat Domisili
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="sm:col-span-2">
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Alamat Lengkap (Jalan, RT/RW, No. Rumah)
                </label>
                <input
                  type="text"
                  value={personalForm.address}
                  onChange={(e) => setPersonalForm({ ...personalForm, address: e.target.value })}
                  placeholder="Jl. Asia Afrika No. 142, Braga"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Provinsi
                </label>
                <input
                  type="text"
                  value={personalForm.province}
                  onChange={(e) => setPersonalForm({ ...personalForm, province: e.target.value })}
                  placeholder="Jawa Barat"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Kota / Kabupaten
                </label>
                <input
                  type="text"
                  value={personalForm.city}
                  onChange={(e) => setPersonalForm({ ...personalForm, city: e.target.value })}
                  placeholder="Kota Bandung"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Kecamatan
                </label>
                <input
                  type="text"
                  value={personalForm.district}
                  onChange={(e) => setPersonalForm({ ...personalForm, district: e.target.value })}
                  placeholder="Sumur Bandung"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Kode Pos
                </label>
                <input
                  type="text"
                  value={personalForm.postalCode}
                  onChange={(e) => setPersonalForm({ ...personalForm, postalCode: e.target.value })}
                  placeholder="40111"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-4 border-t border-slate-200 dark:border-slate-800">
            <Button
              type="submit"
              disabled={isSavingPersonal}
              className="bg-indigo-600 hover:bg-indigo-500 text-white"
              leftIcon={<Save className="w-4 h-4" />}
            >
              {isSavingPersonal ? 'Menyimpan...' : 'Simpan Perubahan Personal'}
            </Button>
          </div>
        </form>
      )}

      {/* TAB 3: CONTACT INFORMATION & VERIFICATION */}
      {activeTab === 'contact' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Email Management */}
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <Mail className="w-5 h-5 text-indigo-500" />
                Alamat Email Kontak
              </h3>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
                {profile.emailStatus}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Digunakan untuk notifikasi transaksi, laporan mutasi, dan autentikasi login.
            </p>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Email Terdaftar
                </label>
                <input
                  type="email"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-mono"
                />
              </div>

              {emailChallenge ? (
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 space-y-2">
                  <label className="block font-bold text-slate-700 dark:text-slate-300">
                    Masukkan 6 Digit OTP Email Baru
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      maxLength={6}
                      value={emailOtp}
                      onChange={(e) => setEmailOtp(e.target.value.replace(/\D/g, ''))}
                      placeholder="123456"
                      className="w-full text-center font-mono font-bold tracking-widest px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700"
                    />
                    <Button size="sm" onClick={handleConfirmEmailChange} className="bg-indigo-600 text-white">
                      Verifikasi
                    </Button>
                  </div>
                </div>
              ) : (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleRequestEmailChange}
                  className="w-full text-xs"
                >
                  Ubah & Verifikasi Email Baru
                </Button>
              )}
            </div>
          </div>

          {/* Phone Management */}
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <Phone className="w-5 h-5 text-indigo-500" />
                Nomor Ponsel & WhatsApp
              </h3>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
                {profile.phoneStatus}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Menerima kode verifikasi OTP transaksi, pemulihan PIN, dan alert keamanan kritis.
            </p>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Nomor Ponsel (Format Indonesia: 08xxx)
                </label>
                <input
                  type="text"
                  value={phoneInput}
                  onChange={(e) => setPhoneInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-mono"
                />
              </div>

              {phoneChallenge ? (
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 space-y-2">
                  <label className="block font-bold text-slate-700 dark:text-slate-300">
                    Masukkan 6 Digit OTP WhatsApp
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      maxLength={6}
                      value={phoneOtp}
                      onChange={(e) => setPhoneOtp(e.target.value.replace(/\D/g, ''))}
                      placeholder="123456"
                      className="w-full text-center font-mono font-bold tracking-widest px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700"
                    />
                    <Button size="sm" onClick={handleConfirmPhoneChange} className="bg-indigo-600 text-white">
                      Verifikasi
                    </Button>
                  </div>
                </div>
              ) : (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleRequestPhoneChange}
                  className="w-full text-xs"
                >
                  Ubah & Verifikasi Nomor Baru
                </Button>
              )}
            </div>
          </div>

          {contactMessage && (
            <div
              className={`md:col-span-2 p-3 rounded-xl border text-xs font-semibold ${
                contactMessage.type === 'success'
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                  : 'bg-rose-500/10 border-rose-500/30 text-rose-700 dark:text-rose-300'
              }`}
            >
              {contactMessage.text}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: SECURITY CENTER & 2FA */}
      {activeTab === 'security' && (
        <div className="space-y-6">
          {/* Top Security Controls: PIN & 2FA */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* PIN Card */}
            <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 flex items-center justify-center">
                    <KeyRound className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                      PIN Transaksi 6 Digit
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {profile.pinConfigured ? 'PIN transaksi Anda aktif.' : 'PIN transaksi belum dibuat.'}
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60 text-xs text-slate-600 dark:text-slate-400 space-y-1">
                <div className="flex items-center justify-between">
                  <span>Status Keamanan PIN:</span>
                  <span className="font-bold text-emerald-600">Enkripsi SHA-256 + Salt</span>
                </div>
                {profile.lastPinChangedAt && (
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span>Terakhir diubah:</span>
                    <span>{new Date(profile.lastPinChangedAt).toLocaleDateString('id-ID')}</span>
                  </div>
                )}
              </div>

              <Button
                onClick={() => setIsPinModalOpen(true)}
                className="w-full bg-cyan-600 hover:bg-cyan-500 text-white text-xs"
              >
                {profile.pinConfigured ? 'Ubah PIN Transaksi' : 'Buat PIN Transaksi Sekarang'}
              </Button>
            </div>

            {/* 2FA Card */}
            <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center">
                    <Lock className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                      2FA Authenticator (TOTP)
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Standar keamanan RFC 6238.
                    </p>
                  </div>
                </div>
                <span className={`font-bold px-2.5 py-0.5 rounded-full text-xs ${
                  profile.twoFactorState === 'ENABLED'
                    ? 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20'
                    : 'bg-slate-500/10 text-slate-600 border border-slate-500/20'
                }`}>
                  {profile.twoFactorState}
                </span>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60 text-xs text-slate-600 dark:text-slate-400 space-y-1">
                <div className="flex items-center justify-between">
                  <span>Kode Cadangan Pemulihan:</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">
                    {profile.backupCodesRemaining} Kode Tersedia
                  </span>
                </div>
              </div>

              {profile.twoFactorState === 'ENABLED' ? (
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    onClick={() => setIsDisabling2Fa(!isDisabling2Fa)}
                    className="w-full text-xs text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-900 hover:bg-rose-50"
                  >
                    Nonaktifkan 2FA
                  </Button>
                </div>
              ) : (
                <Button
                  onClick={() => setIs2FaModalOpen(true)}
                  className="w-full bg-purple-600 hover:bg-purple-500 text-white text-xs"
                >
                  Aktifkan 2FA Authenticator
                </Button>
              )}

              {/* Disable 2FA prompt if open */}
              {isDisabling2Fa && (
                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs space-y-2">
                  <div className="font-bold text-rose-800 dark:text-rose-300">
                    Masukkan kode 2FA saat ini untuk konfirmasi pembatalan:
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      maxLength={6}
                      value={twoFaDisableCode}
                      onChange={(e) => setTwoFaDisableCode(e.target.value.replace(/\D/g, ''))}
                      placeholder="123456"
                      className="w-full text-center font-mono font-bold tracking-widest px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700"
                    />
                    <Button size="sm" onClick={handleDisable2FaConfirm} className="bg-rose-600 text-white">
                      Konfirmasi
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Active Devices & Sessions */}
          <DeviceManagementCard userId={currentUserId} />

          {/* Login Activity History */}
          <LoginHistoryTable userId={currentUserId} />
        </div>
      )}

      {/* TAB 5: KYC IDENTIFICATION & DOCUMENTS */}
      {activeTab === 'kyc' && kycProfile && (
        <div className="space-y-6">
          {/* KYC Status Banner */}
          <div className={`p-6 rounded-2xl border ${
            kycProfile.status === 'APPROVED'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-900 dark:text-emerald-200'
              : kycProfile.status === 'UNDER_REVIEW' || kycProfile.status === 'SUBMITTED'
              ? 'bg-amber-500/10 border-amber-500/30 text-amber-900 dark:text-amber-200'
              : kycProfile.status === 'NEEDS_CORRECTION'
              ? 'bg-rose-500/10 border-rose-500/30 text-rose-900 dark:text-rose-200'
              : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800'
          }`}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-white dark:bg-slate-800 flex items-center justify-center shrink-0 shadow-xs">
                  {kycProfile.status === 'APPROVED' ? (
                    <CheckCircle2 className="w-6 h-6 text-emerald-500" />
                  ) : kycProfile.status === 'NEEDS_CORRECTION' ? (
                    <AlertTriangle className="w-6 h-6 text-rose-500" />
                  ) : (
                    <Clock className="w-6 h-6 text-amber-500" />
                  )}
                </div>
                <div>
                  <h3 className="text-base font-bold">
                    Status Verifikasi: {kycProfile.status} ({kycProfile.kycLevel})
                  </h3>
                  <p className="text-xs opacity-80 mt-0.5">
                    {kycProfile.status === 'APPROVED'
                      ? 'Identitas Anda telah disetujui penuh oleh Tim Compliance SmartPay. Semua fitur finansial aktif.'
                      : kycProfile.status === 'NEEDS_CORRECTION'
                      ? `Revisi Diperlukan: ${kycProfile.correctionRequestNotes}`
                      : kycProfile.status === 'UNDER_REVIEW' || kycProfile.status === 'SUBMITTED'
                      ? 'Dokumen Anda sedang dalam antrean verifikasi manual oleh petugas compliance.'
                      : 'Lengkapi dokumen identitas di bawah untuk membuka limit penuh transaksi finansial.'}
                  </p>
                </div>
              </div>

              {kycProfile.status === 'APPROVED' && (
                <span className="px-3 py-1 rounded-full text-xs font-black bg-emerald-500 text-white shadow-xs self-start sm:self-auto">
                  Terverifikasi
                </span>
              )}
            </div>
          </div>

          {/* Document Uploaders Grid */}
          <div className="space-y-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <FileCheck className="w-5 h-5 text-indigo-500" />
              Dokumen Persyaratan Identitas
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* KTP */}
              <DocumentUploader
                documentType="KTP"
                existingDocument={kycProfile.documents.find((d) => d.documentType === 'KTP')}
                kycProfileId={kycProfile.id}
                userId={currentUserId}
                isReadOnly={kycProfile.status === 'APPROVED' || kycProfile.status === 'UNDER_REVIEW'}
                onUploadSuccess={handleDocumentUploaded}
                onPreview={(doc) => setPreviewDoc(doc)}
              />

              {/* SELFIE WITH ID */}
              <DocumentUploader
                documentType="SELFIE_WITH_ID"
                existingDocument={kycProfile.documents.find((d) => d.documentType === 'SELFIE_WITH_ID')}
                kycProfileId={kycProfile.id}
                userId={currentUserId}
                isReadOnly={kycProfile.status === 'APPROVED' || kycProfile.status === 'UNDER_REVIEW'}
                onUploadSuccess={handleDocumentUploaded}
                onPreview={(doc) => setPreviewDoc(doc)}
              />

              {/* NPWP (Optional or required for merchant/reseller) */}
              {(profile.accountType === 'MERCHANT' || profile.accountType === 'RESELLER' || profile.accountType === 'BUSINESS') && (
                <DocumentUploader
                  documentType="NPWP"
                  existingDocument={kycProfile.documents.find((d) => d.documentType === 'NPWP')}
                  kycProfileId={kycProfile.id}
                  userId={currentUserId}
                  isReadOnly={kycProfile.status === 'APPROVED' || kycProfile.status === 'UNDER_REVIEW'}
                  onUploadSuccess={handleDocumentUploaded}
                  onPreview={(doc) => setPreviewDoc(doc)}
                />
              )}
            </div>
          </div>

          {/* Submission Button if not already approved / under review */}
          {kycProfile.status !== 'APPROVED' && kycProfile.status !== 'UNDER_REVIEW' && kycProfile.status !== 'SUBMITTED' && (
            <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
              <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
                <Shield className="w-4 h-4 text-emerald-500" />
                <span>
                  Dengan mengirimkan permohonan KYC, Anda menyatakan bahwa seluruh data dan dokumen yang dilampirkan adalah benar dan sah sesuai hukum Republik Indonesia.
                </span>
              </div>

              {kycSubmitError && (
                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-700 dark:text-rose-300">
                  {kycSubmitError}
                </div>
              )}

              {kycSubmitSuccess && (
                <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-700 dark:text-emerald-300">
                  Pengajuan verifikasi berhasil dikirimkan ke Tim Compliance!
                </div>
              )}

              <Button
                onClick={handleSubmitKyc}
                disabled={isSubmittingKyc}
                className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-3 text-sm"
              >
                {isSubmittingKyc ? 'Mengirimkan Pengajuan...' : 'Ajukan Verifikasi Identitas (Kirim ke Reviewer)'}
              </Button>
            </div>
          )}
        </div>
      )}

      {/* PIN MODAL */}
      <PinModal
        userId={currentUserId}
        isConfigured={profile.pinConfigured}
        isOpen={isPinModalOpen}
        onClose={() => setIsPinModalOpen(false)}
        onSuccess={() => {
          loadData();
          alert('PIN transaksi berhasil disimpan!');
        }}
      />

      {/* 2FA SETUP MODAL */}
      <TwoFactorSetupModal
        userId={currentUserId}
        isOpen={is2FaModalOpen}
        onClose={() => setIs2FaModalOpen(false)}
        onSuccess={() => {
          loadData();
        }}
      />

      {/* DOCUMENT PREVIEW MODAL */}
      <DocumentPreviewModal
        document={previewDoc}
        isOpen={!!previewDoc}
        onClose={() => setPreviewDoc(null)}
      />
    </div>
  );
}
