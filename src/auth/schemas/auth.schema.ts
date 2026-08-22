import { RegisterFormData, LoginFormData, ForgotPasswordFormData, ResetPasswordFormData } from '../../types/auth';
import { validateIndonesianPhone } from '../utils/phone';
import { validatePasswordPolicy } from '../utils/password';

export interface ValidationResult<T> {
  isValid: boolean;
  errors: Partial<Record<keyof T, string>>;
  data?: T;
}

/**
 * Registration Form Schema Validation
 */
export function validateRegister(input: Partial<RegisterFormData>): ValidationResult<RegisterFormData> {
  const errors: Partial<Record<keyof RegisterFormData, string>> = {};

  // 1. Full Name
  const fullName = input.fullName ? input.fullName.trim() : '';
  if (!fullName) {
    errors.fullName = 'Nama lengkap wajib diisi.';
  } else if (fullName.length < 3) {
    errors.fullName = 'Nama lengkap minimal 3 karakter.';
  } else if (fullName.length > 80) {
    errors.fullName = 'Nama lengkap maksimal 80 karakter.';
  }

  // 2. Email
  const email = input.email ? input.email.trim().toLowerCase() : '';
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!email) {
    errors.email = 'Email wajib diisi.';
  } else if (!emailRegex.test(email)) {
    errors.email = 'Format alamat email tidak valid.';
  }

  // 3. Phone (Indonesian canonical normalization)
  const phoneInput = input.phone || '';
  const phoneValidation = validateIndonesianPhone(phoneInput);
  if (!phoneInput) {
    errors.phone = 'Nomor handphone wajib diisi.';
  } else if (!phoneValidation.isValid) {
    errors.phone = phoneValidation.error || 'Format nomor HP tidak valid.';
  }

  // 4. Password
  const password = input.password || '';
  const passwordValidation = validatePasswordPolicy(password);
  if (!password) {
    errors.password = 'Password wajib diisi.';
  } else if (!passwordValidation.isValid) {
    errors.password = passwordValidation.error;
  }

  // 5. Password Confirmation
  const confirmPassword = input.confirmPassword || '';
  if (!confirmPassword) {
    errors.confirmPassword = 'Konfirmasi password wajib diisi.';
  } else if (password !== confirmPassword) {
    errors.confirmPassword = 'Konfirmasi password tidak cocok dengan password di atas.';
  }

  // 6. Terms & Privacy Consent
  if (!input.agreeTerms) {
    errors.agreeTerms = 'Anda harus menyetujui Syarat & Ketentuan Layanan.';
  }
  if (!input.agreePrivacy) {
    errors.agreePrivacy = 'Anda harus menyetujui Kebijakan Privasi.';
  }

  const isValid = Object.keys(errors).length === 0;

  return {
    isValid,
    errors,
    data: isValid
      ? {
          fullName,
          email,
          phone: phoneValidation.canonical || phoneInput,
          password,
          confirmPassword,
          agreeTerms: Boolean(input.agreeTerms),
          agreePrivacy: Boolean(input.agreePrivacy),
          role: input.role,
        }
      : undefined,
  };
}

/**
 * Login Form Schema Validation
 */
export function validateLogin(input: Partial<LoginFormData>): ValidationResult<LoginFormData> {
  const errors: Partial<Record<keyof LoginFormData, string>> = {};

  const identifier = input.identifier ? input.identifier.trim() : '';
  if (!identifier) {
    errors.identifier = 'Email atau nomor HP wajib diisi.';
  }

  const password = input.password || '';
  if (!password) {
    errors.password = 'Password wajib diisi.';
  }

  const isValid = Object.keys(errors).length === 0;

  return {
    isValid,
    errors,
    data: isValid
      ? {
          identifier,
          password,
          rememberDevice: Boolean(input.rememberDevice),
        }
      : undefined,
  };
}

/**
 * Forgot Password Schema Validation
 */
export function validateForgotPassword(input: Partial<ForgotPasswordFormData>): ValidationResult<ForgotPasswordFormData> {
  const errors: Partial<Record<keyof ForgotPasswordFormData, string>> = {};

  const email = input.email ? input.email.trim().toLowerCase() : '';
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!email) {
    errors.email = 'Email wajib diisi.';
  } else if (!emailRegex.test(email)) {
    errors.email = 'Format alamat email tidak valid.';
  }

  const isValid = Object.keys(errors).length === 0;

  return {
    isValid,
    errors,
    data: isValid ? { email } : undefined,
  };
}

/**
 * Reset Password Schema Validation
 */
export function validateResetPassword(input: Partial<ResetPasswordFormData>): ValidationResult<ResetPasswordFormData> {
  const errors: Partial<Record<keyof ResetPasswordFormData, string>> = {};

  const newPassword = input.newPassword || '';
  const passwordValidation = validatePasswordPolicy(newPassword);
  if (!newPassword) {
    errors.newPassword = 'Password baru wajib diisi.';
  } else if (!passwordValidation.isValid) {
    errors.newPassword = passwordValidation.error;
  }

  const confirmPassword = input.confirmPassword || '';
  if (!confirmPassword) {
    errors.confirmPassword = 'Konfirmasi password wajib diisi.';
  } else if (newPassword !== confirmPassword) {
    errors.confirmPassword = 'Konfirmasi password tidak cocok.';
  }

  const isValid = Object.keys(errors).length === 0;

  return {
    isValid,
    errors,
    data: isValid
      ? {
          newPassword,
          confirmPassword,
          token: input.token,
        }
      : undefined,
  };
}

/**
 * 6-Digit OTP Schema Validation
 */
export function validateOtp(code: string, expectedDigits = 6): { isValid: boolean; error?: string } {
  if (!code || code.trim() === '') {
    return { isValid: false, error: 'Kode OTP wajib diisi.' };
  }
  const digitsOnly = code.trim().replace(/\D/g, '');
  if (digitsOnly.length !== expectedDigits) {
    return { isValid: false, error: `Kode OTP harus terdiri dari ${expectedDigits} digit angka.` };
  }
  return { isValid: true };
}
