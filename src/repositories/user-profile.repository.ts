import {
  UserProfileDetails,
  UserDevice,
  LoginHistoryRecord,
  TwoFactorSetupData,
  PinConfiguration,
} from '../types/profile';
import { UserRole } from '../constants/roles';
import { KycLevel, KycApplicationStatus } from '../types/kyc';

export class UserProfileRepository {
  private profiles: Map<string, UserProfileDetails> = new Map([
    [
      'usr_cust_01',
      {
        id: 'prof_cust_01',
        userId: 'usr_cust_01',
        avatarUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=400&auto=format&fit=crop&q=80',
        fullName: 'Ahmad Fauzi Pratama',
        displayName: 'Ahmad Fauzi',
        username: 'ahmadfauzi',
        role: UserRole.CUSTOMER,
        accountType: 'INDIVIDUAL',
        accountStatus: 'ACTIVE',
        nikMasked: '3273011508920002',
        birthPlace: 'Bandung',
        birthDate: '1992-08-15',
        gender: 'MALE',
        nationality: 'Indonesia (WNI)',
        occupation: 'Karyawan Swasta',
        address: 'Jl. Asia Afrika No. 142, Braga, Sumur Bandung',
        province: 'Jawa Barat',
        city: 'Kota Bandung',
        district: 'Sumur Bandung',
        postalCode: '40111',
        country: 'Indonesia',
        email: 'customer@gmail.com',
        emailStatus: 'VERIFIED',
        phone: '081234567890',
        phoneStatus: 'VERIFIED',
        whatsapp: '081234567890',
        whatsappStatus: 'VERIFIED',
        kycLevel: KycLevel.LEVEL_1,
        kycStatus: KycApplicationStatus.APPROVED,
        pinConfigured: true,
        twoFactorState: 'ENABLED',
        twoFactorType: 'TOTP',
        backupCodesRemaining: 8,
        registeredAt: new Date(Date.now() - 3600 * 1000 * 24 * 45).toISOString(),
        lastLoginAt: new Date().toISOString(),
        lastPasswordChangedAt: new Date(Date.now() - 3600 * 1000 * 24 * 14).toISOString(),
        lastPinChangedAt: new Date(Date.now() - 3600 * 1000 * 24 * 30).toISOString(),
        lastSecurityAuditAt: new Date().toISOString(),
        createdAt: new Date(Date.now() - 3600 * 1000 * 24 * 45).toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ],
    [
      'usr_merchant_01',
      {
        id: 'prof_merch_01',
        userId: 'usr_merchant_01',
        avatarUrl: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=400&auto=format&fit=crop&q=80',
        fullName: 'Budi Santoso',
        displayName: 'Budi (PT Berkah)',
        username: 'ptberkahdigital',
        role: UserRole.MERCHANT,
        accountType: 'MERCHANT',
        accountStatus: 'ACTIVE',
        nikMasked: '3174052011880004',
        birthPlace: 'Jakarta',
        birthDate: '1988-11-20',
        gender: 'MALE',
        nationality: 'Indonesia (WNI)',
        occupation: 'Direktur Utama',
        businessName: 'PT Berkah Digital Nusantara',
        businessType: 'Perseroan Terbatas',
        address: 'Jl. Sudirman Kav 28, Setiabudi',
        province: 'DKI Jakarta',
        city: 'Jakarta Selatan',
        district: 'Setiabudi',
        postalCode: '12920',
        country: 'Indonesia',
        email: 'merchant@tokoberkah.com',
        emailStatus: 'VERIFIED',
        phone: '081398765432',
        phoneStatus: 'VERIFIED',
        whatsapp: '081398765432',
        whatsappStatus: 'VERIFIED',
        kycLevel: KycLevel.LEVEL_2,
        kycStatus: KycApplicationStatus.UNDER_REVIEW,
        pinConfigured: true,
        twoFactorState: 'ENABLED',
        twoFactorType: 'TOTP',
        backupCodesRemaining: 8,
        registeredAt: new Date(Date.now() - 3600 * 1000 * 24 * 120).toISOString(),
        lastLoginAt: new Date().toISOString(),
        createdAt: new Date(Date.now() - 3600 * 1000 * 24 * 120).toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ],
    [
      'usr_reseller_01',
      {
        id: 'prof_resel_01',
        userId: 'usr_reseller_01',
        avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&auto=format&fit=crop&q=80',
        fullName: 'Dewi Lestari',
        displayName: 'Dewi Media Jaya',
        username: 'cvmediajaya',
        role: UserRole.RESELLER,
        accountType: 'RESELLER',
        accountStatus: 'ACTIVE',
        nikMasked: '3578016503950001',
        birthPlace: 'Surabaya',
        birthDate: '1995-03-25',
        gender: 'FEMALE',
        nationality: 'Indonesia (WNI)',
        occupation: 'Wiraswasta',
        businessName: 'CV Media Jaya Pulsa',
        address: 'Jl. Raya Darmo No. 55, Wonokromo',
        province: 'Jawa Timur',
        city: 'Kota Surabaya',
        district: 'Wonokromo',
        postalCode: '60241',
        country: 'Indonesia',
        email: 'reseller@indomedia.id',
        emailStatus: 'VERIFIED',
        phone: '085211223344',
        phoneStatus: 'VERIFIED',
        whatsapp: '085211223344',
        whatsappStatus: 'VERIFIED',
        kycLevel: KycLevel.LEVEL_2,
        kycStatus: KycApplicationStatus.NEEDS_CORRECTION,
        pinConfigured: true,
        twoFactorState: 'DISABLED',
        backupCodesRemaining: 0,
        registeredAt: new Date(Date.now() - 3600 * 1000 * 24 * 90).toISOString(),
        lastLoginAt: new Date().toISOString(),
        createdAt: new Date(Date.now() - 3600 * 1000 * 24 * 90).toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ],
    [
      'usr_admin_01',
      {
        id: 'prof_admin_01',
        userId: 'usr_admin_01',
        avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&auto=format&fit=crop&q=80',
        fullName: 'Super Administrator',
        displayName: 'Master Security Officer',
        username: 'superadmin',
        role: UserRole.SUPER_ADMIN,
        accountType: 'BUSINESS',
        accountStatus: 'ACTIVE',
        nationality: 'Indonesia (WNI)',
        country: 'Indonesia',
        email: 'admin@smartpay.id',
        emailStatus: 'VERIFIED',
        phone: '081199887766',
        phoneStatus: 'VERIFIED',
        whatsapp: '081199887766',
        whatsappStatus: 'VERIFIED',
        kycLevel: KycLevel.LEVEL_3,
        kycStatus: KycApplicationStatus.APPROVED,
        pinConfigured: true,
        twoFactorState: 'ENABLED',
        twoFactorType: 'TOTP',
        backupCodesRemaining: 8,
        registeredAt: new Date(Date.now() - 3600 * 1000 * 24 * 365).toISOString(),
        lastLoginAt: new Date().toISOString(),
        createdAt: new Date(Date.now() - 3600 * 1000 * 24 * 365).toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ],
  ]);

  // Private store for hashed PINs (Never sent to client)
  private pinHashes: Map<string, { hash: string; salt: string; failedAttempts: number; lockedUntil?: string }> = new Map([
    [
      'usr_cust_01',
      {
        hash: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855', // Sha256 representation
        salt: '89f72b91c0e3a47d',
        failedAttempts: 0,
      },
    ],
  ]);

  // Private store for 2FA Secrets & hashed backup codes
  private twoFactorStore: Map<string, { secret: string; backupCodeHashes: string[] }> = new Map([
    [
      'usr_cust_01',
      {
        secret: 'JBSWY3DPEHPK3PXP',
        backupCodeHashes: [],
      },
    ],
  ]);

  private devices: UserDevice[] = [
    {
      id: 'dev_01',
      userId: 'usr_cust_01',
      deviceName: 'Chrome on Windows 11',
      deviceType: 'DESKTOP',
      browser: 'Google Chrome',
      browserVersion: '124.0.6367',
      os: 'Windows 11 (64-bit)',
      ipAddressMasked: '182.253.***.***',
      locationApproximate: 'Jakarta, Indonesia',
      isCurrent: true,
      trustStatus: 'TRUSTED',
      firstSeenAt: new Date(Date.now() - 3600 * 1000 * 24 * 30).toISOString(),
      lastActiveAt: new Date().toISOString(),
      createdAt: new Date(Date.now() - 3600 * 1000 * 24 * 30).toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'dev_02',
      userId: 'usr_cust_01',
      deviceName: 'Safari on iPhone 15 Pro',
      deviceType: 'IOS',
      browser: 'Mobile Safari',
      browserVersion: '17.4.1',
      os: 'iOS 17.4',
      ipAddressMasked: '114.125.***.***',
      locationApproximate: 'Bandung, Jawa Barat',
      isCurrent: false,
      trustStatus: 'TRUSTED',
      firstSeenAt: new Date(Date.now() - 3600 * 1000 * 24 * 10).toISOString(),
      lastActiveAt: new Date(Date.now() - 3600 * 1000 * 4).toISOString(),
      createdAt: new Date(Date.now() - 3600 * 1000 * 24 * 10).toISOString(),
      updatedAt: new Date(Date.now() - 3600 * 1000 * 4).toISOString(),
    },
    {
      id: 'dev_03',
      userId: 'usr_cust_01',
      deviceName: 'Samsung Internet on Galaxy Tab S9',
      deviceType: 'ANDROID',
      browser: 'Samsung Internet',
      browserVersion: '24.0.0',
      os: 'Android 14 (OneUI 6)',
      ipAddressMasked: '36.88.***.***',
      locationApproximate: 'Surabaya, Jawa Timur',
      isCurrent: false,
      trustStatus: 'UNTRUSTED',
      firstSeenAt: new Date(Date.now() - 3600 * 1000 * 24 * 2).toISOString(),
      lastActiveAt: new Date(Date.now() - 3600 * 1000 * 18).toISOString(),
      createdAt: new Date(Date.now() - 3600 * 1000 * 24 * 2).toISOString(),
      updatedAt: new Date(Date.now() - 3600 * 1000 * 18).toISOString(),
    },
  ];

  private loginHistory: LoginHistoryRecord[] = [
    {
      id: 'log_01',
      userId: 'usr_cust_01',
      identifierMasked: 'c***r@gmail.com',
      status: 'SUCCESS',
      loginMethod: 'PASSWORD_2FA',
      deviceName: 'Chrome on Windows 11',
      deviceType: 'DESKTOP',
      browser: 'Google Chrome 124',
      os: 'Windows 11',
      ipAddressMasked: '182.253.***.***',
      locationApproximate: 'Jakarta, Indonesia',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'log_02',
      userId: 'usr_cust_01',
      identifierMasked: 'c***r@gmail.com',
      status: 'SUCCESS',
      loginMethod: 'PASSWORD',
      deviceName: 'Safari on iPhone 15 Pro',
      deviceType: 'IOS',
      browser: 'Mobile Safari 17.4',
      os: 'iOS 17',
      ipAddressMasked: '114.125.***.***',
      locationApproximate: 'Bandung, Jawa Barat',
      createdAt: new Date(Date.now() - 3600 * 1000 * 4).toISOString(),
      updatedAt: new Date(Date.now() - 3600 * 1000 * 4).toISOString(),
    },
    {
      id: 'log_03',
      userId: 'usr_cust_01',
      identifierMasked: 'c***r@gmail.com',
      status: 'FAILED',
      loginMethod: 'PASSWORD',
      deviceName: 'Firefox on Linux',
      deviceType: 'DESKTOP',
      browser: 'Firefox 125',
      os: 'Linux Ubuntu',
      ipAddressMasked: '194.187.***.***',
      locationApproximate: 'Amsterdam, Netherlands (Suspicious)',
      failureReason: 'Kata sandi tidak sesuai. Percobaan diblokir oleh AI Security.',
      createdAt: new Date(Date.now() - 3600 * 1000 * 24).toISOString(),
      updatedAt: new Date(Date.now() - 3600 * 1000 * 24).toISOString(),
    },
  ];

  async getProfile(userId: string): Promise<UserProfileDetails | null> {
    return this.profiles.get(userId) || null;
  }

  async updateProfile(userId: string, updates: Partial<UserProfileDetails>): Promise<UserProfileDetails> {
    const existing = this.profiles.get(userId);
    if (!existing) throw new Error('Profil pengguna tidak ditemukan.');
    const updated: UserProfileDetails = {
      ...existing,
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    this.profiles.set(userId, updated);
    return updated;
  }

  async getDevices(userId: string): Promise<UserDevice[]> {
    return this.devices.filter((d) => d.userId === userId && d.trustStatus !== 'REVOKED');
  }

  async revokeDevice(deviceId: string, userId: string): Promise<boolean> {
    const dev = this.devices.find((d) => d.id === deviceId && d.userId === userId);
    if (dev) {
      dev.trustStatus = 'REVOKED';
      dev.updatedAt = new Date().toISOString();
      return true;
    }
    return false;
  }

  async revokeAllOtherDevices(userId: string): Promise<number> {
    let count = 0;
    this.devices.forEach((d) => {
      if (d.userId === userId && !d.isCurrent && d.trustStatus !== 'REVOKED') {
        d.trustStatus = 'REVOKED';
        d.updatedAt = new Date().toISOString();
        count++;
      }
    });
    return count;
  }

  async getLoginHistory(userId: string): Promise<LoginHistoryRecord[]> {
    return this.loginHistory.filter((l) => l.userId === userId);
  }

  async recordLogin(record: Omit<LoginHistoryRecord, 'id' | 'updatedAt'>): Promise<LoginHistoryRecord> {
    const newRecord: LoginHistoryRecord = {
      ...record,
      id: `log_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      updatedAt: new Date().toISOString(),
    };
    this.loginHistory.unshift(newRecord);
    return newRecord;
  }

  // PIN Storage
  async setPinData(userId: string, data: { hash: string; salt: string }): Promise<void> {
    this.pinHashes.set(userId, {
      ...data,
      failedAttempts: 0,
    });
    const prof = this.profiles.get(userId);
    if (prof) {
      prof.pinConfigured = true;
      prof.lastPinChangedAt = new Date().toISOString();
    }
  }

  async getPinData(userId: string): Promise<{ hash: string; salt: string; failedAttempts: number; lockedUntil?: string } | null> {
    return this.pinHashes.get(userId) || null;
  }

  async incrementPinFailure(userId: string, lockDurationMinutes = 15): Promise<{ failedAttempts: number; isLocked: boolean; lockedUntil?: string }> {
    const data = this.pinHashes.get(userId);
    if (!data) return { failedAttempts: 0, isLocked: false };
    
    data.failedAttempts += 1;
    let isLocked = false;
    let lockedUntil: string | undefined;

    if (data.failedAttempts >= 5) {
      isLocked = true;
      lockedUntil = new Date(Date.now() + lockDurationMinutes * 60 * 1000).toISOString();
      data.lockedUntil = lockedUntil;
    }

    return {
      failedAttempts: data.failedAttempts,
      isLocked,
      lockedUntil,
    };
  }

  async resetPinFailures(userId: string): Promise<void> {
    const data = this.pinHashes.get(userId);
    if (data) {
      data.failedAttempts = 0;
      data.lockedUntil = undefined;
    }
  }

  // 2FA Storage
  async set2FaSecret(userId: string, secret: string, backupCodeHashes: string[]): Promise<void> {
    this.twoFactorStore.set(userId, { secret, backupCodeHashes });
    const prof = this.profiles.get(userId);
    if (prof) {
      prof.twoFactorState = 'ENABLED';
      prof.twoFactorType = 'TOTP';
      prof.backupCodesRemaining = backupCodeHashes.length;
    }
  }

  async get2FaData(userId: string): Promise<{ secret: string; backupCodeHashes: string[] } | null> {
    return this.twoFactorStore.get(userId) || null;
  }

  async disable2Fa(userId: string): Promise<void> {
    this.twoFactorStore.delete(userId);
    const prof = this.profiles.get(userId);
    if (prof) {
      prof.twoFactorState = 'DISABLED';
      prof.backupCodesRemaining = 0;
    }
  }
}

export const userProfileRepository = new UserProfileRepository();
