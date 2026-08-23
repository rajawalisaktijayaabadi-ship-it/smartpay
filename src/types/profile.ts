import { BaseEntity } from './common';
import { UserRole } from '../constants/roles';
import { KycAccountType, KycLevel, KycApplicationStatus } from './kyc';

/**
 * Account Status (Distinct from KYC Status)
 */
export type AccountStatus =
  | 'ACTIVE'
  | 'INACTIVE'
  | 'SUSPENDED'
  | 'PENDING_VERIFICATION'
  | 'VERIFIED'
  | 'REJECTED'
  | 'BLOCKED';

export type UserAccountStatus = AccountStatus;

/**
 * Contact Verification Status
 */
export type ContactVerificationStatus = 'VERIFIED' | 'UNVERIFIED' | 'PENDING';

/**
 * Device Types & Trust Status
 */
export type DeviceType = 'DESKTOP' | 'LAPTOP' | 'TABLET' | 'ANDROID' | 'IOS' | 'UNKNOWN';
export type DeviceTrustStatus = 'TRUSTED' | 'UNTRUSTED' | 'BLOCKED' | 'REVOKED';

/**
 * Login Attempt Status
 */
export type LoginAttemptStatus = 'SUCCESS' | 'FAILED' | 'BLOCKED' | 'CHALLENGED';

/**
 * 2FA State
 */
export type TwoFactorState = 'DISABLED' | 'PENDING_SETUP' | 'ENABLED' | 'LOCKED';

/**
 * Comprehensive User Profile
 */
export interface UserProfileDetails extends BaseEntity {
  userId: string;
  avatarUrl?: string;
  fullName: string;
  displayName?: string;
  username?: string;
  role: UserRole;
  accountType: KycAccountType;
  accountStatus: AccountStatus;
  
  // Personal Info
  nikMasked?: string;
  birthPlace?: string;
  birthDate?: string;
  gender?: 'MALE' | 'FEMALE';
  nationality: string;
  occupation?: string;
  address?: string;
  province?: string;
  city?: string;
  district?: string;
  postalCode?: string;
  country: string;

  // Contact Info
  email: string;
  emailStatus: ContactVerificationStatus;
  phone?: string;
  phoneStatus: ContactVerificationStatus;
  whatsapp?: string;
  whatsappStatus: ContactVerificationStatus;
  altPhone?: string;

  // Business Info (if merchant/reseller)
  businessName?: string;
  businessType?: string;
  
  // Security & KYC Summary
  kycLevel: KycLevel;
  kycStatus: KycApplicationStatus;
  pinConfigured: boolean;
  pinLockedUntil?: string;
  twoFactorState: TwoFactorState;
  twoFactorType?: 'TOTP' | 'SMS_OTP' | 'EMAIL_OTP' | 'WEBAUTHN';
  backupCodesRemaining: number;
  
  // Metrics & Activity
  registeredAt: string;
  lastLoginAt?: string;
  lastPasswordChangedAt?: string;
  lastPinChangedAt?: string;
  lastSecurityAuditAt?: string;
}

export type UserProfile = UserProfileDetails;
export type SecuritySettings = Partial<UserProfileDetails>;

/**
 * Device Management Entity
 */
export interface UserDevice extends BaseEntity {
  userId: string;
  deviceName: string;
  deviceType: DeviceType;
  browser: string;
  browserVersion?: string;
  os: string;
  ipAddressMasked: string;
  locationApproximate?: string;
  isCurrent: boolean;
  trustStatus: DeviceTrustStatus;
  firstSeenAt: string;
  lastActiveAt: string;
  sessionId?: string;
}

/**
 * Login History Record
 */
export interface LoginHistoryRecord extends BaseEntity {
  userId: string;
  identifierMasked: string;
  status: LoginAttemptStatus;
  loginMethod: 'PASSWORD' | 'PASSWORD_2FA' | 'BACKUP_CODE' | 'SSO' | 'REFRESH_TOKEN';
  deviceName: string;
  deviceType: DeviceType;
  browser: string;
  os: string;
  ipAddressMasked: string;
  locationApproximate: string;
  failureReason?: string;
  securityEventId?: string;
  createdAt: string;
}

/**
 * 2FA Setup Payload & Response
 */
export interface TwoFactorSetupData {
  secret: string;
  qrCodeUrl: string;
  manualEntryKey: string;
  backupCodes: string[]; // Shown once during setup
}

/**
 * Transaction PIN Config & Rules
 */
export interface PinConfiguration {
  length: number; // default 6
  maxFailedAttempts: number; // default 5
  lockoutDurationMinutes: number; // default 15
}

/**
 * Profile Completion Breakdown
 */
export interface ProfileCompletionScore {
  overallPercentage: number;
  profilePercentage: number;
  kycPercentage: number;
  securityPercentage: number;
  missingItems: {
    section: 'PROFILE' | 'KYC' | 'SECURITY';
    label: string;
    actionRoute: string;
  }[];
}
