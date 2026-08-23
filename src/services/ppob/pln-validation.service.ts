import { MeterValidationResult, PLNErrorCode } from '../../types/pln';

/**
 * PLN Meter & Customer Number Validation Service
 * Production-ready normalization & format verification for Indonesian PLN Prepaid (No Meter) and Postpaid (IDPEL).
 */
export class PLNMeterValidationService {
  /**
   * Normalizes raw user input into canonical format.
   * Strips spaces, hyphens, non-numeric characters.
   * e.g. " 1234 5678 9012 " -> "123456789012"
   */
  public static normalize(input: string | undefined | null): string {
    if (!input) return '';
    return input.replace(/[\s\-_.]/g, '').trim();
  }

  /**
   * Validates PLN Prepaid Meter Number / IDPEL
   * Standard meter numbers are 11 to 12 numeric digits. Some older analog/digital meters range from 10 to 13 digits.
   */
  public static validatePrepaidMeter(rawInput: string | undefined | null): MeterValidationResult {
    const normalized = this.normalize(rawInput);

    if (!normalized || normalized.length === 0) {
      return {
        isValid: false,
        rawInput: rawInput || '',
        normalizedNumber: '',
        length: 0,
        detectedType: 'UNKNOWN',
        error: 'Nomor meter atau ID Pelanggan PLN wajib diisi.',
        errorCode: PLNErrorCode.INVALID_METER_NUMBER,
      };
    }

    if (!/^\d+$/.test(normalized)) {
      return {
        isValid: false,
        rawInput: rawInput || '',
        normalizedNumber: normalized,
        length: normalized.length,
        detectedType: 'UNKNOWN',
        error: 'Nomor meter PLN hanya boleh berisi angka (numerik).',
        errorCode: PLNErrorCode.INVALID_METER_NUMBER,
      };
    }

    if (normalized.length < 10 || normalized.length > 13) {
      return {
        isValid: false,
        rawInput: rawInput || '',
        normalizedNumber: normalized,
        length: normalized.length,
        detectedType: 'UNKNOWN',
        error: `Panjang nomor meter PLN tidak valid (${normalized.length} digit). Nomor meter PLN standar adalah 11-12 digit.`,
        errorCode: PLNErrorCode.INVALID_METER_NUMBER,
      };
    }

    // Determine likely type
    const detectedType = normalized.length === 11 ? 'METER_NUMBER' : 'CUSTOMER_ID';

    return {
      isValid: true,
      rawInput: rawInput || '',
      normalizedNumber: normalized,
      length: normalized.length,
      detectedType,
    };
  }

  /**
   * Validates PLN Postpaid Customer Number (IDPEL)
   * Standard ID Pelanggan PLN is 12 digits (starting with region code e.g. 51, 52, 53, 54, 55, 32, etc.)
   */
  public static validatePostpaidCustomerNumber(rawInput: string | undefined | null): MeterValidationResult {
    const normalized = this.normalize(rawInput);

    if (!normalized || normalized.length === 0) {
      return {
        isValid: false,
        rawInput: rawInput || '',
        normalizedNumber: '',
        length: 0,
        detectedType: 'UNKNOWN',
        error: 'ID Pelanggan PLN pascabayar wajib diisi.',
        errorCode: PLNErrorCode.INVALID_CUSTOMER_NUMBER,
      };
    }

    if (!/^\d+$/.test(normalized)) {
      return {
        isValid: false,
        rawInput: rawInput || '',
        normalizedNumber: normalized,
        length: normalized.length,
        detectedType: 'UNKNOWN',
        error: 'ID Pelanggan PLN hanya boleh berisi angka tanpa huruf atau simbol.',
        errorCode: PLNErrorCode.INVALID_CUSTOMER_NUMBER,
      };
    }

    if (normalized.length < 11 || normalized.length > 12) {
      return {
        isValid: false,
        rawInput: rawInput || '',
        normalizedNumber: normalized,
        length: normalized.length,
        detectedType: 'UNKNOWN',
        error: `Panjang ID Pelanggan tidak valid (${normalized.length} digit). ID Pelanggan PLN standar adalah 11-12 digit.`,
        errorCode: PLNErrorCode.INVALID_CUSTOMER_NUMBER,
      };
    }

    return {
      isValid: true,
      rawInput: rawInput || '',
      normalizedNumber: normalized,
      length: normalized.length,
      detectedType: 'CUSTOMER_ID',
    };
  }

  /**
   * Formats canonical number for display with subtle spacing
   * e.g. "123456789012" -> "1234 5678 9012"
   */
  public static formatForDisplay(normalized: string): string {
    if (!normalized) return '';
    return normalized.replace(/(\d{4})(?=\d)/g, '$1 ');
  }

  /**
   * Formats number with privacy masking
   * e.g. "123456789012" -> "1234 **** 9012"
   */
  public static formatMasked(normalized: string): string {
    if (!normalized) return '';
    if (normalized.length <= 8) return '****' + normalized.slice(-4);
    const prefix = normalized.slice(0, 4);
    const suffix = normalized.slice(-4);
    return `${prefix} **** ${suffix}`;
  }
}
