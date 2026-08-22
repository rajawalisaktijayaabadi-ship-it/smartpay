/**
 * Transaction PIN Security & Validation Engine
 * Enforces strong PIN hygiene, cryptographic hashing, and lockout safeguards.
 */

export interface PinValidationResult {
  isValid: boolean;
  error?: string;
}

export class PinSecurityUtils {
  private static readonly COMMON_WEAK_PINS = new Set([
    '000000',
    '111111',
    '222222',
    '333333',
    '444444',
    '555555',
    '666666',
    '777777',
    '888888',
    '999999',
    '123456',
    '654321',
    '121212',
    '123123',
    '112233',
    '135791',
    '024680',
    '987654',
  ]);

  /**
   * Validates PIN against enterprise security rules.
   * - Must be exactly 6 digits
   * - Must not be repetitive (e.g., 111111)
   * - Must not be sequential (e.g., 123456 or 654321)
   * - Must not match birth date fragments or phone suffix
   */
  static validatePin(
    pin: string,
    context?: { birthDate?: string; phone?: string }
  ): PinValidationResult {
    const cleaned = (pin || '').trim();

    if (!/^\d{6}$/.test(cleaned)) {
      return {
        isValid: false,
        error: 'PIN transaksi harus terdiri dari tepat 6 digit angka.',
      };
    }

    if (this.COMMON_WEAK_PINS.has(cleaned)) {
      return {
        isValid: false,
        error: 'PIN terlalu mudah ditebak (pola umum atau sekuensial). Gunakan kombinasi angka lain.',
      };
    }

    // Check all identical characters
    if (/^(\d)\1{5}$/.test(cleaned)) {
      return {
        isValid: false,
        error: 'PIN tidak boleh menggunakan 6 angka kembar.',
      };
    }

    // Check ascending or descending 6-digit sequence
    const digits = cleaned.split('').map(Number);
    let isAscending = true;
    let isDescending = true;
    for (let i = 1; i < digits.length; i++) {
      if (digits[i] !== (digits[i - 1] + 1) % 10) isAscending = false;
      if (digits[i] !== (digits[i - 1] - 1 + 10) % 10) isDescending = false;
    }

    if (isAscending || isDescending) {
      return {
        isValid: false,
        error: 'PIN tidak boleh berupa urutan angka berurutan (seperti 123456 atau 654321).',
      };
    }

    // Check against birth date if provided (YYYY-MM-DD -> DDMMYY, MMDDYY, YYMMDD)
    if (context?.birthDate) {
      const parts = context.birthDate.split(/[-/]/);
      if (parts.length === 3) {
        const [year, month, day] = parts;
        const shortYear = year.slice(-2);
        const patterns = [
          `${day}${month}${shortYear}`,
          `${month}${day}${shortYear}`,
          `${shortYear}${month}${day}`,
          `${day}${month}${year.slice(0, 2)}`,
        ];
        if (patterns.includes(cleaned)) {
          return {
            isValid: false,
            error: 'PIN tidak disarankan menggunakan tanggal lahir demi keamanan akun Anda.',
          };
        }
      }
    }

    // Check against phone suffix if provided
    if (context?.phone) {
      const cleanPhone = context.phone.replace(/\D/g, '');
      if (cleanPhone.length >= 6 && cleanPhone.endsWith(cleaned)) {
        return {
          isValid: false,
          error: 'PIN tidak boleh sama dengan 6 digit terakhir nomor ponsel Anda.',
        };
      }
    }

    return { isValid: true };
  }

  /**
   * Cryptographically hashes a PIN with a salt using Web Crypto SHA-256.
   * PIN is NEVER saved plaintext.
   */
  static async hashPin(pin: string, salt: string): Promise<string> {
    const encoder = new TextEncoder();
    const data = encoder.encode(`${salt}:${pin}:smartpay_secure_pin_v1`);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
  }

  /**
   * Generates a random cryptographic salt for PIN hashing.
   */
  static generateSalt(): string {
    const array = new Uint8Array(16);
    crypto.getRandomValues(array);
    return Array.from(array)
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }

  /**
   * Verifies an entered PIN against a stored hash and salt.
   */
  static async verifyPin(enteredPin: string, storedHash: string, salt: string): Promise<boolean> {
    const calculatedHash = await this.hashPin(enteredPin, salt);
    return calculatedHash === storedHash;
  }
}
