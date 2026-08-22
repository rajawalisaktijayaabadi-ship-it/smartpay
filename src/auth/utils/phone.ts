/**
 * Indonesian Phone Number Normalization & Validation Utility
 * Supports input formats:
 * - 08xxxxxxxxxx
 * - 628xxxxxxxxxx
 * - +628xxxxxxxxxx
 * - 08xx-xxxx-xxxx / 08xx xxxx xxxx
 *
 * Canonical output format: +628xxxxxxxxxx
 */

export interface PhoneValidationResult {
  isValid: boolean;
  canonical?: string;
  formattedDisplay?: string;
  error?: string;
}

/**
 * Normalizes Indonesian phone number to E.164 canonical format (+628...)
 */
export function normalizeIndonesianPhone(input: string): string {
  if (!input) return '';

  // Remove whitespace, hyphens, parentheses, and dots
  let cleaned = input.trim().replace(/[\s\-\(\)\.]/g, '');

  // Handle various starting formats
  if (cleaned.startsWith('+62')) {
    // Already in +62 format
  } else if (cleaned.startsWith('62')) {
    cleaned = '+' + cleaned;
  } else if (cleaned.startsWith('08')) {
    cleaned = '+62' + cleaned.substring(1);
  } else if (cleaned.startsWith('8')) {
    cleaned = '+62' + cleaned;
  }

  return cleaned;
}

/**
 * Validates whether the given phone number conforms to Indonesian mobile standards
 * Valid length: 10 to 14 digits (e.g. +628123456789)
 */
export function validateIndonesianPhone(input: string): PhoneValidationResult {
  if (!input || input.trim() === '') {
    return {
      isValid: false,
      error: 'Nomor handphone wajib diisi',
    };
  }

  const canonical = normalizeIndonesianPhone(input);

  // Indonesian cellular numbers start with +628 and have 10-14 total digits (including +62)
  const regex = /^\+628[1-9][0-9]{7,11}$/;

  if (!regex.test(canonical)) {
    return {
      isValid: false,
      error: 'Format nomor HP Indonesia tidak valid (contoh: 081234567890)',
    };
  }

  return {
    isValid: true,
    canonical,
    formattedDisplay: formatPhoneForDisplay(canonical),
  };
}

/**
 * Formats canonical number for human-friendly UI display (+62 812-3456-7890)
 */
export function formatPhoneForDisplay(canonicalOrRaw: string): string {
  const canonical = normalizeIndonesianPhone(canonicalOrRaw);
  if (!canonical.startsWith('+628')) return canonicalOrRaw;

  const localPart = canonical.replace('+62', '0');
  if (localPart.length >= 10) {
    const p1 = localPart.slice(0, 4); // 0812
    const p2 = localPart.slice(4, 8); // 3456
    const p3 = localPart.slice(8);    // 7890
    return `${p1}-${p2}-${p3}`;
  }
  return localPart;
}
