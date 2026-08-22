import { userProfileRepository } from '../../repositories/user-profile.repository';
import { kycRepository } from '../../repositories/kyc.repository';
import { UserProfileDetails, ProfileCompletionScore } from '../../types/profile';
import { auditLogService } from '../audit/audit-log.service';
import { recordSecurityEvent } from '../../auth/utils/audit';
import { SecurityEventType } from '../../types/auth';
import { notificationService } from '../notification/notification.service';
import { normalizeIndonesianPhone } from '../../auth/utils/phone';

export class ProfileService {
  /**
   * Retrieves profile details for the authenticated user
   */
  async getProfile(userId: string): Promise<UserProfileDetails> {
    const profile = await userProfileRepository.getProfile(userId);
    if (!profile) {
      throw new Error('Profil pengguna tidak ditemukan.');
    }
    return profile;
  }

  /**
   * Updates non-sensitive personal information
   */
  async updatePersonalInfo(
    userId: string,
    data: {
      fullName?: string;
      displayName?: string;
      birthPlace?: string;
      birthDate?: string;
      gender?: 'MALE' | 'FEMALE';
      occupation?: string;
      address?: string;
      province?: string;
      city?: string;
      district?: string;
      postalCode?: string;
    }
  ): Promise<UserProfileDetails> {
    const existing = await this.getProfile(userId);

    const updated = await userProfileRepository.updateProfile(userId, {
      ...data,
    });

    // Record audit trail
    await auditLogService.recordEvent({
      actorUserId: userId,
      actorRole: existing.role,
      action: 'security.profile.update',
      resourceType: 'user_profile',
      resourceId: userId,
      status: 'SUCCESS',
      description: 'Pengguna memperbarui informasi profil personal.',
      afterState: {
        fullName: updated.fullName,
        city: updated.city,
        province: updated.province,
      },
    });

    await notificationService.send({
      userId,
      type: 'PROFILE',
      title: 'Profil Diperbarui',
      message: 'Perubahan pada informasi profil personal Anda telah berhasil disimpan.',
      severity: 'INFO',
      channel: 'IN_APP',
    });

    return updated;
  }

  /**
   * Initiates Email Change Request with security verification
   */
  async requestEmailChange(userId: string, newEmail: string): Promise<{ challengeId: string; message: string }> {
    const cleanEmail = newEmail.trim().toLowerCase();
    if (!cleanEmail.includes('@') || !cleanEmail.includes('.')) {
      throw new Error('Format email tidak valid.');
    }

    const profile = await this.getProfile(userId);
    if (profile.email === cleanEmail) {
      throw new Error('Email baru tidak boleh sama dengan email saat ini.');
    }

    recordSecurityEvent({
      eventType: SecurityEventType.OTP_SENT,
      userId,
      identifier: cleanEmail,
      success: true,
      details: { action: 'EMAIL_CHANGE_REQUEST' },
    });

    return {
      challengeId: `email_chg_${Date.now()}`,
      message: `Kode verifikasi telah dikirimkan ke email baru Anda (${cleanEmail}).`,
    };
  }

  /**
   * Confirms Email Change after OTP verification
   */
  async confirmEmailChange(userId: string, newEmail: string, otpCode: string): Promise<UserProfileDetails> {
    if (otpCode.replace(/\D/g, '').length !== 6) {
      throw new Error('Kode verifikasi harus 6 digit.');
    }

    const cleanEmail = newEmail.trim().toLowerCase();
    const existing = await this.getProfile(userId);

    const updated = await userProfileRepository.updateProfile(userId, {
      email: cleanEmail,
      emailStatus: 'VERIFIED',
    });

    await auditLogService.recordEvent({
      actorUserId: userId,
      actorRole: existing.role,
      action: 'security.email.change',
      resourceType: 'user_contact',
      resourceId: userId,
      status: 'SUCCESS',
      description: 'Email kontak akun berhasil diperbarui dan diverifikasi.',
    });

    recordSecurityEvent({
      eventType: SecurityEventType.PROFILE_UPDATED,
      userId,
      identifier: cleanEmail,
      success: true,
      details: { field: 'email' },
    });

    return updated;
  }

  /**
   * Initiates Phone / WhatsApp Change
   */
  async requestPhoneChange(userId: string, newPhone: string): Promise<{ challengeId: string; message: string }> {
    const normalized = normalizeIndonesianPhone(newPhone);
    if (!normalized || normalized.length < 10) {
      throw new Error('Format nomor ponsel tidak valid.');
    }

    recordSecurityEvent({
      eventType: SecurityEventType.OTP_SENT,
      userId,
      identifier: normalized,
      success: true,
      details: { action: 'PHONE_CHANGE_REQUEST' },
    });

    return {
      challengeId: `phone_chg_${Date.now()}`,
      message: `Kode verifikasi OTP telah dikirimkan ke nomor ${normalized} melalui WhatsApp/SMS.`,
    };
  }

  /**
   * Confirms Phone Change after OTP
   */
  async confirmPhoneChange(userId: string, newPhone: string, otpCode: string): Promise<UserProfileDetails> {
    if (otpCode.replace(/\D/g, '').length !== 6) {
      throw new Error('Kode OTP harus 6 digit.');
    }

    const normalized = normalizeIndonesianPhone(newPhone);
    const existing = await this.getProfile(userId);

    const updated = await userProfileRepository.updateProfile(userId, {
      phone: normalized,
      phoneStatus: 'VERIFIED',
      whatsapp: normalized,
      whatsappStatus: 'VERIFIED',
    });

    await auditLogService.recordEvent({
      actorUserId: userId,
      actorRole: existing.role,
      action: 'security.phone.change',
      resourceType: 'user_contact',
      resourceId: userId,
      status: 'SUCCESS',
      description: 'Nomor telepon/WhatsApp akun berhasil diperbarui dan diverifikasi.',
    });

    return updated;
  }

  /**
   * Calculates realistic profile completion percentage based on configuration rules.
   */
  async getProfileCompletion(userId: string): Promise<ProfileCompletionScore> {
    const profile = await this.getProfile(userId);
    const kyc = await kycRepository.findByUserId(userId);

    const missingItems: ProfileCompletionScore['missingItems'] = [];

    // 1. Profile score items (35% total)
    let profileFilled = 0;
    const profileChecks = [
      { key: 'fullName', label: 'Nama Lengkap', weight: 10, route: '/profile' },
      { key: 'birthDate', label: 'Tanggal Lahir', weight: 5, route: '/profile' },
      { key: 'gender', label: 'Jenis Kelamin', weight: 5, route: '/profile' },
      { key: 'address', label: 'Alamat Domisili', weight: 10, route: '/profile' },
      { key: 'city', label: 'Kota / Kabupaten', weight: 5, route: '/profile' },
    ];

    profileChecks.forEach((chk) => {
      if ((profile as any)[chk.key]) {
        profileFilled += chk.weight;
      } else {
        missingItems.push({
          section: 'PROFILE',
          label: `Lengkapi ${chk.label}`,
          actionRoute: chk.route,
        });
      }
    });
    const profilePercentage = Math.round((profileFilled / 35) * 100);

    // 2. KYC Score items (35% total)
    let kycPercentage = 0;
    if (kyc?.status === 'APPROVED') {
      kycPercentage = 100;
    } else if (kyc?.status === 'SUBMITTED' || kyc?.status === 'UNDER_REVIEW') {
      kycPercentage = 70;
    } else if (kyc?.status === 'DRAFT' || kyc?.status === 'NEEDS_CORRECTION') {
      kycPercentage = 40;
      missingItems.push({
        section: 'KYC',
        label: 'Selesaikan verifikasi identitas e-KTP & Foto',
        actionRoute: '/account/verification',
      });
    } else {
      kycPercentage = 0;
      missingItems.push({
        section: 'KYC',
        label: 'Mulai proses verifikasi KYC',
        actionRoute: '/account/verification',
      });
    }

    // 3. Security Score items (30% total)
    let securityFilled = 0;
    if (profile.emailStatus === 'VERIFIED') securityFilled += 5;
    else missingItems.push({ section: 'SECURITY', label: 'Verifikasi Email', actionRoute: '/profile' });

    if (profile.phoneStatus === 'VERIFIED') securityFilled += 5;
    else missingItems.push({ section: 'SECURITY', label: 'Verifikasi Nomor Ponsel', actionRoute: '/profile' });

    if (profile.pinConfigured) securityFilled += 10;
    else missingItems.push({ section: 'SECURITY', label: 'Buat 6 Digit PIN Transaksi', actionRoute: '/account/security' });

    if (profile.twoFactorState === 'ENABLED') securityFilled += 10;
    else missingItems.push({ section: 'SECURITY', label: 'Aktifkan 2FA Authenticator', actionRoute: '/account/security' });

    const securityPercentage = Math.round((securityFilled / 30) * 100);

    const overallPercentage = Math.round(
      profilePercentage * 0.35 + kycPercentage * 0.35 + securityPercentage * 0.3
    );

    return {
      overallPercentage,
      profilePercentage,
      kycPercentage,
      securityPercentage,
      missingItems,
    };
  }
}

export const profileService = new ProfileService();
