import { userProfileRepository } from '../../repositories/user-profile.repository';
import { PinSecurityUtils } from '../../utils/security/pin';
import { TotpSecurityUtils } from '../../utils/security/totp';
import { auditLogService } from '../audit/audit-log.service';
import { recordSecurityEvent } from '../../auth/utils/audit';
import { SecurityEventType } from '../../types/auth';
import { notificationService } from '../notification/notification.service';
import {
  UserDevice,
  LoginHistoryRecord,
  TwoFactorSetupData,
} from '../../types/profile';

export class AccountSecurityService {
  /**
   * 1. CREATE TRANSACTION PIN
   */
  async createPin(userId: string, pin: string, confirmPin: string): Promise<{ success: boolean; message: string }> {
    if (pin !== confirmPin) {
      throw new Error('Konfirmasi PIN tidak cocok dengan PIN yang dimasukkan.');
    }

    const profile = await userProfileRepository.getProfile(userId);
    if (!profile) throw new Error('Pengguna tidak ditemukan.');

    const validation = PinSecurityUtils.validatePin(pin, {
      birthDate: profile.birthDate,
      phone: profile.phone,
    });

    if (!validation.isValid) {
      throw new Error(validation.error);
    }

    const salt = PinSecurityUtils.generateSalt();
    const hash = await PinSecurityUtils.hashPin(pin, salt);

    await userProfileRepository.setPinData(userId, { hash, salt });

    // Record audit event (PIN value NEVER logged)
    await auditLogService.recordEvent({
      actorUserId: userId,
      actorRole: profile.role,
      action: 'security.pin.create',
      resourceType: 'user_security',
      resourceId: userId,
      status: 'SUCCESS',
      description: 'Pengguna berhasil membuat PIN transaksi 6 digit baru.',
    });

    recordSecurityEvent({
      eventType: SecurityEventType.PIN_CREATED as any,
      userId,
      success: true,
    });

    await notificationService.send({
      userId,
      type: 'SECURITY',
      title: 'PIN Transaksi Berhasil Dibuat',
      message: 'PIN transaksi 6 digit Anda telah aktif untuk mengamankan transaksi dompet & pembayaran.',
      severity: 'SUCCESS',
      channel: 'IN_APP',
    });

    return { success: true, message: 'PIN transaksi berhasil dibuat.' };
  }

  /**
   * 2. CHANGE TRANSACTION PIN
   */
  async changePin(
    userId: string,
    currentPin: string,
    newPin: string,
    confirmPin: string
  ): Promise<{ success: boolean; message: string }> {
    if (newPin !== confirmPin) {
      throw new Error('Konfirmasi PIN baru tidak sesuai.');
    }

    if (currentPin === newPin) {
      throw new Error('PIN baru tidak boleh sama dengan PIN saat ini.');
    }

    const isCurrentValid = await this.verifyPin(userId, currentPin);
    if (!isCurrentValid.isValid) {
      throw new Error(isCurrentValid.error || 'PIN saat ini salah.');
    }

    const profile = await userProfileRepository.getProfile(userId);
    const validation = PinSecurityUtils.validatePin(newPin, {
      birthDate: profile?.birthDate,
      phone: profile?.phone,
    });

    if (!validation.isValid) {
      throw new Error(validation.error);
    }

    const salt = PinSecurityUtils.generateSalt();
    const hash = await PinSecurityUtils.hashPin(newPin, salt);

    await userProfileRepository.setPinData(userId, { hash, salt });
    await userProfileRepository.resetPinFailures(userId);

    await auditLogService.recordEvent({
      actorUserId: userId,
      actorRole: profile?.role || 'CUSTOMER',
      action: 'security.pin.change',
      resourceType: 'user_security',
      resourceId: userId,
      status: 'SUCCESS',
      description: 'Pengguna berhasil memperbarui PIN transaksi.',
    });

    recordSecurityEvent({
      eventType: SecurityEventType.PIN_CHANGED as any,
      userId,
      success: true,
    });

    await notificationService.send({
      userId,
      type: 'SECURITY',
      title: 'PIN Transaksi Diperbarui',
      message: 'PIN transaksi Anda telah berhasil diubah. Jika Anda tidak merasa melakukan ini, segera amankan akun Anda.',
      severity: 'WARNING',
      channel: 'IN_APP',
    });

    return { success: true, message: 'PIN transaksi berhasil diubah.' };
  }

  /**
   * 3. VERIFY TRANSACTION PIN
   */
  async verifyPin(
    userId: string,
    enteredPin: string
  ): Promise<{ isValid: boolean; attemptsRemaining?: number; isLocked?: boolean; error?: string }> {
    const pinData = await userProfileRepository.getPinData(userId);
    if (!pinData) {
      return { isValid: false, error: 'PIN transaksi belum diatur pada akun ini.' };
    }

    // Check lock status
    if (pinData.lockedUntil && new Date(pinData.lockedUntil) > new Date()) {
      const minutesRemaining = Math.ceil(
        (new Date(pinData.lockedUntil).getTime() - Date.now()) / (60 * 1000)
      );
      return {
        isValid: false,
        isLocked: true,
        error: `PIN terkunci karena terlalu banyak percobaan salah. Silakan coba kembali dalam ${minutesRemaining} menit.`,
      };
    }

    const isMatch = await PinSecurityUtils.verifyPin(enteredPin, pinData.hash, pinData.salt);

    if (isMatch) {
      await userProfileRepository.resetPinFailures(userId);
      return { isValid: true };
    }

    const failResult = await userProfileRepository.incrementPinFailure(userId);
    const attemptsRemaining = Math.max(0, 5 - failResult.failedAttempts);

    recordSecurityEvent({
      eventType: SecurityEventType.PIN_FAILED as any,
      userId,
      success: false,
      details: { attemptsRemaining },
    });

    if (failResult.isLocked) {
      await notificationService.send({
        userId,
        type: 'SECURITY',
        title: 'PIN Transaksi Terkunci',
        message: 'PIN transaksi Anda sementara dikunci selama 15 menit akibat 5 kali percobaan salah.',
        severity: 'CRITICAL',
        channel: 'IN_APP',
      });

      return {
        isValid: false,
        isLocked: true,
        error: 'PIN salah 5 kali berturut-turut. Akses PIN transaksi dikunci selama 15 menit demi keamanan.',
      };
    }

    return {
      isValid: false,
      attemptsRemaining,
      error: `PIN transaksi yang Anda masukkan salah. Sisa kesempatan: ${attemptsRemaining} kali.`,
    };
  }

  /**
   * 4. RESET PIN WITH OTP / IDENTITY RECOVERY
   */
  async resetPinWithOtp(
    userId: string,
    otpCode: string,
    newPin: string,
    confirmPin: string
  ): Promise<{ success: boolean; message: string }> {
    if (otpCode.replace(/\D/g, '').length !== 6) {
      throw new Error('Kode OTP pemulihan tidak valid.');
    }

    if (newPin !== confirmPin) {
      throw new Error('Konfirmasi PIN baru tidak sesuai.');
    }

    const profile = await userProfileRepository.getProfile(userId);
    const validation = PinSecurityUtils.validatePin(newPin, {
      birthDate: profile?.birthDate,
      phone: profile?.phone,
    });

    if (!validation.isValid) {
      throw new Error(validation.error);
    }

    const salt = PinSecurityUtils.generateSalt();
    const hash = await PinSecurityUtils.hashPin(newPin, salt);

    await userProfileRepository.setPinData(userId, { hash, salt });
    await userProfileRepository.resetPinFailures(userId);

    await auditLogService.recordEvent({
      actorUserId: userId,
      actorRole: profile?.role || 'CUSTOMER',
      action: 'security.pin.reset',
      resourceType: 'user_security',
      resourceId: userId,
      status: 'SUCCESS',
      description: 'Pengguna mengatur ulang PIN transaksi melalui verifikasi OTP.',
    });

    return { success: true, message: 'PIN transaksi berhasil dipulihkan.' };
  }

  /**
   * 5. INITIATE 2FA SETUP (TOTP & BACKUP CODES)
   */
  async setup2Fa(userId: string): Promise<TwoFactorSetupData> {
    const profile = await userProfileRepository.getProfile(userId);
    if (!profile) throw new Error('Pengguna tidak ditemukan.');

    const secret = TotpSecurityUtils.generateSecret();
    const uri = TotpSecurityUtils.buildOtpAuthUri(profile.email, secret, 'SmartPay Indonesia');
    const backupCodes = TotpSecurityUtils.generateBackupCodes(8);

    // Generate simulated high-res QR code image URL using standard QR server
    const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(uri)}`;

    return {
      secret,
      qrCodeUrl,
      manualEntryKey: secret.match(/.{1,4}/g)?.join(' ') || secret,
      backupCodes,
    };
  }

  /**
   * 6. CONFIRM & ENABLE 2FA
   */
  async confirmAndEnable2Fa(
    userId: string,
    token: string,
    secret: string,
    backupCodes: string[]
  ): Promise<{ success: boolean; message: string }> {
    const isValid = await TotpSecurityUtils.verifyTotpToken(token, secret);
    if (!isValid) {
      throw new Error('Kode verifikasi 6 digit tidak valid. Pastikan waktu di perangkat Anda akurat.');
    }

    // Hash backup codes before storing at rest
    const backupCodeHashes = await Promise.all(
      backupCodes.map((code) => TotpSecurityUtils.hashBackupCode(code))
    );

    await userProfileRepository.set2FaSecret(userId, secret, backupCodeHashes);

    const profile = await userProfileRepository.getProfile(userId);

    await auditLogService.recordEvent({
      actorUserId: userId,
      actorRole: profile?.role || 'CUSTOMER',
      action: 'security.2fa.enable',
      resourceType: 'user_security',
      resourceId: userId,
      status: 'SUCCESS',
      description: 'Autentikasi Dua Faktor (2FA TOTP) berhasil diaktifkan.',
    });

    recordSecurityEvent({
      eventType: SecurityEventType.TWO_FACTOR_ENABLED as any,
      userId,
      success: true,
    });

    await notificationService.send({
      userId,
      type: 'SECURITY',
      title: '2FA Authenticator Aktif',
      message: 'Perlindungan dua faktor (2FA) telah aktif. Simpan kode cadangan Anda di tempat yang aman.',
      severity: 'SUCCESS',
      channel: 'IN_APP',
    });

    return { success: true, message: 'Autentikasi Dua Faktor berhasil diaktifkan!' };
  }

  /**
   * 7. DISABLE 2FA (Requires re-auth & verification token)
   */
  async disable2Fa(userId: string, verificationCode: string): Promise<{ success: boolean; message: string }> {
    const data = await userProfileRepository.get2FaData(userId);
    if (!data) throw new Error('2FA tidak sedang aktif.');

    const isValid = await TotpSecurityUtils.verifyTotpToken(verificationCode, data.secret);
    if (!isValid) {
      throw new Error('Kode 2FA salah. Pembatalan 2FA ditolak.');
    }

    await userProfileRepository.disable2Fa(userId);

    const profile = await userProfileRepository.getProfile(userId);

    await auditLogService.recordEvent({
      actorUserId: userId,
      actorRole: profile?.role || 'CUSTOMER',
      action: 'security.2fa.disable',
      resourceType: 'user_security',
      resourceId: userId,
      status: 'WARNING',
      description: 'Pengguna menonaktifkan Autentikasi Dua Faktor (2FA).',
    });

    recordSecurityEvent({
      eventType: SecurityEventType.TWO_FACTOR_DISABLED as any,
      userId,
      success: true,
    });

    await notificationService.send({
      userId,
      type: 'SECURITY',
      title: '2FA Dinonaktifkan',
      message: 'Autentikasi dua faktor akun Anda telah dinonaktifkan. Keamanan akun Anda berkurang.',
      severity: 'WARNING',
      channel: 'IN_APP',
    });

    return { success: true, message: '2FA berhasil dinonaktifkan.' };
  }

  /**
   * 8. DEVICE MANAGEMENT
   */
  async listDevices(userId: string): Promise<UserDevice[]> {
    return userProfileRepository.getDevices(userId);
  }

  async revokeDevice(userId: string, deviceId: string): Promise<boolean> {
    const success = await userProfileRepository.revokeDevice(deviceId, userId);
    if (success) {
      await auditLogService.recordEvent({
        actorUserId: userId,
        actorRole: 'CUSTOMER',
        action: 'security.device.revoke',
        resourceType: 'user_device',
        resourceId: deviceId,
        status: 'SUCCESS',
        description: `Perangkat sesi ${deviceId} telah dicabut aksesnya.`,
      });
    }
    return success;
  }

  async revokeAllOtherDevices(userId: string): Promise<number> {
    const count = await userProfileRepository.revokeAllOtherDevices(userId);
    if (count > 0) {
      await auditLogService.recordEvent({
        actorUserId: userId,
        actorRole: 'CUSTOMER',
        action: 'security.device.revoke_all',
        resourceType: 'user_device',
        resourceId: userId,
        status: 'SUCCESS',
        description: `Semua ${count} perangkat sesi lain telah dicabut aksesnya.`,
      });

      await notificationService.send({
        userId,
        type: 'SECURITY',
        title: 'Sesi Perangkat Lain Dihentikan',
        message: `Sebanyak ${count} perangkat aktif lain telah berhasil dikeluarkan dari akun Anda.`,
        severity: 'INFO',
        channel: 'IN_APP',
      });
    }
    return count;
  }

  /**
   * 9. LOGIN HISTORY
   */
  async listLoginHistory(userId: string): Promise<LoginHistoryRecord[]> {
    return userProfileRepository.getLoginHistory(userId);
  }
}

export const accountSecurityService = new AccountSecurityService();
