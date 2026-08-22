import { PasswordStrengthResult, PasswordStrengthScore, PasswordStrengthRating } from '../../types/auth';

/**
 * Common obvious / weak passwords blacklist (Fintech Anti-Brute-Force list)
 */
const COMMON_PASSWORDS = new Set([
  'password',
  'password123',
  '12345678',
  '123456789',
  '1234567890',
  'qwertyuiop',
  'smartpay',
  'smartpay123',
  'admin123',
  'rahasia123',
  'indonesia',
  'indonesia123',
  'merdeka123',
  'bismillah',
  'bismillah123',
]);

/**
 * Calculates password strength score and detailed UX feedback
 */
export function evaluatePasswordStrength(password: string): PasswordStrengthResult {
  const trimmed = password ? password.trim() : '';

  const hasMinLength = trimmed.length >= 8;
  const hasUppercase = /[A-Z]/.test(trimmed);
  const hasLowercase = /[a-z]/.test(trimmed);
  const hasNumber = /[0-9]/.test(trimmed);
  const hasSpecialChar = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?~`]/.test(trimmed);

  const lower = trimmed.toLowerCase();
  const isPwnedOrCommon = COMMON_PASSWORDS.has(lower);

  const feedback: string[] = [];

  if (trimmed.length === 0) {
    return {
      score: 0,
      rating: 'WEAK',
      feedback: ['Masukkan minimal 8 karakter dengan kombinasi huruf dan angka'],
      hasMinLength: false,
      hasUppercase: false,
      hasLowercase: false,
      hasNumber: false,
      hasSpecialChar: false,
      isPwnedOrCommon: false,
    };
  }

  if (isPwnedOrCommon) {
    return {
      score: 1,
      rating: 'WEAK',
      feedback: ['Password ini terlalu umum dan mudah ditebak. Gunakan variasi yang lebih unik.'],
      hasMinLength,
      hasUppercase,
      hasLowercase,
      hasNumber,
      hasSpecialChar,
      isPwnedOrCommon: true,
    };
  }

  let calculatedScore = 0;
  if (hasMinLength) calculatedScore += 1;
  if (trimmed.length >= 12) calculatedScore += 1;
  if (hasUppercase && hasLowercase) calculatedScore += 1;
  if (hasNumber) calculatedScore += 0.5;
  if (hasSpecialChar) calculatedScore += 0.5;

  if (!hasMinLength) feedback.push('Gunakan minimal 8 karakter');
  if (!hasUppercase || !hasLowercase) feedback.push('Gunakan kombinasi huruf besar dan kecil');
  if (!hasNumber) feedback.push('Tambahkan setidaknya satu angka');
  if (!hasSpecialChar) feedback.push('Tambahkan simbol (@, #, $, dll) untuk keamanan maksimal');

  let score: PasswordStrengthScore = 0;
  let rating: PasswordStrengthRating = 'WEAK';

  if (calculatedScore >= 4) {
    score = 4;
    rating = 'STRONG';
  } else if (calculatedScore >= 3) {
    score = 3;
    rating = 'GOOD';
  } else if (calculatedScore >= 2) {
    score = 2;
    rating = 'FAIR';
  } else if (calculatedScore >= 1) {
    score = 1;
    rating = 'WEAK';
  }

  return {
    score,
    rating,
    feedback: feedback.length > 0 ? feedback : ['Password sangat kuat dan aman.'],
    hasMinLength,
    hasUppercase,
    hasLowercase,
    hasNumber,
    hasSpecialChar,
    isPwnedOrCommon,
  };
}

/**
 * Validates password against Fintech production security requirements
 */
export function validatePasswordPolicy(password: string): { isValid: boolean; error?: string } {
  if (!password || password.length < 8) {
    return {
      isValid: false,
      error: 'Password minimal terdiri dari 8 karakter.',
    };
  }

  const result = evaluatePasswordStrength(password);
  if (result.isPwnedOrCommon) {
    return {
      isValid: false,
      error: 'Password terlalu mudah ditebak. Buat password yang lebih unik.',
    };
  }

  return { isValid: true };
}
