import { UserRole } from '../constants/roles';
import { KycStatus } from './user';

export type UserStatus = 'active' | 'pending' | 'suspended' | 'blocked' | 'deleted';

export interface AuthUser {
  id: string;
  email: string;
  phone?: string;
  fullName: string;
  role: UserRole;
  kycStatus: KycStatus;
  status: UserStatus;
  avatarUrl?: string;
  emailVerified: boolean;
  phoneVerified: boolean;
  twoFactorEnabled: boolean;
  createdAt: string;
  updatedAt: string;
  lastLoginAt?: string;
}

export interface AuthSession {
  accessToken: string;
  refreshToken?: string;
  expiresAt: number; // Unix timestamp
  tokenType: string;
  user: AuthUser;
}

export interface AuthResult {
  success: boolean;
  user?: AuthUser;
  session?: AuthSession;
  requiresEmailVerification?: boolean;
  requiresPhoneVerification?: boolean;
  requiresOtp?: boolean;
  otpChallengeId?: string;
  message?: string;
  error?: AuthError;
}

export interface AuthError {
  code: string;
  message: string;
  field?: string;
  status?: number;
  retryAfterSeconds?: number;
}

export interface OtpChallenge {
  id: string;
  identifier: string; // phone or email
  type: 'phone_verification' | 'email_verification' | 'login_2fa' | 'password_reset' | 'transaction_pin';
  channel: 'sms' | 'whatsapp' | 'email';
  expiresAt: string;
  attemptsRemaining: number;
  resendAvailableAt: string;
}

export interface VerificationStatus {
  emailVerified: boolean;
  phoneVerified: boolean;
  kycStatus: KycStatus;
  identityVerified: boolean;
}

export interface DeviceSession {
  id: string;
  userId: string;
  deviceName: string;
  browser: string;
  browserVersion?: string;
  os: string;
  osVersion?: string;
  deviceType: 'desktop' | 'mobile' | 'tablet' | 'unknown';
  ipAddressMasked: string;
  locationApproximate?: string;
  isCurrent: boolean;
  createdAt: string;
  lastActiveAt: string;
  expiresAt: string;
}

export enum SecurityEventType {
  LOGIN_SUCCESS = 'LOGIN_SUCCESS',
  LOGIN_FAILED = 'LOGIN_FAILED',
  LOGOUT = 'LOGOUT',
  LOGOUT_ALL_DEVICES = 'LOGOUT_ALL_DEVICES',
  REGISTER_SUCCESS = 'REGISTER_SUCCESS',
  PASSWORD_RESET_REQUESTED = 'PASSWORD_RESET_REQUESTED',
  PASSWORD_RESET_COMPLETED = 'PASSWORD_RESET_COMPLETED',
  PASSWORD_CHANGED = 'PASSWORD_CHANGED',
  EMAIL_VERIFIED = 'EMAIL_VERIFIED',
  PHONE_VERIFIED = 'PHONE_VERIFIED',
  DEVICE_REVOKED = 'DEVICE_REVOKED',
  SUSPENDED_LOGIN_ATTEMPT = 'SUSPENDED_LOGIN_ATTEMPT',
  OTP_SENT = 'OTP_SENT',
  OTP_VERIFIED = 'OTP_VERIFIED',
  OTP_FAILED = 'OTP_FAILED',
  RATE_LIMIT_EXCEEDED = 'RATE_LIMIT_EXCEEDED',
  PROFILE_UPDATED = 'PROFILE_UPDATED',
  PIN_CREATED = 'PIN_CREATED',
  PIN_CHANGED = 'PIN_CHANGED',
  PIN_FAILED = 'PIN_FAILED',
  TWO_FACTOR_ENABLED = 'TWO_FACTOR_ENABLED',
  TWO_FACTOR_DISABLED = 'TWO_FACTOR_DISABLED',
  KYC_SUBMITTED = 'KYC_SUBMITTED',
  KYC_APPROVED = 'KYC_APPROVED',
  KYC_REJECTED = 'KYC_REJECTED',
  KYC_CORRECTION_REQUESTED = 'KYC_CORRECTION_REQUESTED',
}

export interface SecurityEvent {
  id: string;
  userId?: string;
  identifier?: string;
  eventType: SecurityEventType;
  ipMasked?: string;
  userAgent?: string;
  success: boolean;
  details?: Record<string, any>;
  timestamp: string;
}

export type PasswordStrengthScore = 0 | 1 | 2 | 3 | 4;
export type PasswordStrengthRating = 'WEAK' | 'FAIR' | 'GOOD' | 'STRONG';

export interface PasswordStrengthResult {
  score: PasswordStrengthScore;
  rating: PasswordStrengthRating;
  feedback: string[];
  hasMinLength: boolean;
  hasUppercase: boolean;
  hasLowercase: boolean;
  hasNumber: boolean;
  hasSpecialChar: boolean;
  isPwnedOrCommon: boolean;
}

export interface RegisterFormData {
  fullName: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
  agreeTerms: boolean;
  agreePrivacy: boolean;
  role?: UserRole; // for sandbox demo selection only (never privileged on production)
}

export interface LoginFormData {
  identifier: string; // email or normalized phone
  password: string;
  rememberDevice: boolean;
}

export interface ForgotPasswordFormData {
  email: string;
}

export interface ResetPasswordFormData {
  newPassword: string;
  confirmPassword: string;
  token?: string;
}

export interface OtpVerificationFormData {
  code: string;
  challengeId?: string;
}
