import {
  MobileDetectionConfidence,
  OperatorDetectionResult,
} from '../../types/mobile';
import { MobileOperatorService } from './mobile-operator.service';

/**
 * OperatorDetectionEngine
 * Dynamic Telco Operator Detection with normalization, multi-format parsing,
 * database-backed prefix resolution, and confidence scoring.
 */
export class OperatorDetectionEngine {
  /**
   * Normalizes any input mobile number to standard E.164 without plus sign (e.g. 6281234567890)
   */
  public static normalizeNumber(input: string): string {
    if (!input) return '';

    // Remove whitespace, dashes, parentheses, dots
    let clean = input.trim().replace(/[\s\-\.\(\)]/g, '');

    // Remove leading '+'
    if (clean.startsWith('+')) {
      clean = clean.substring(1);
    }

    // Convert '08...' to '628...'
    if (clean.startsWith('08')) {
      clean = '62' + clean.substring(1);
    }
    // Convert '8...' to '628...' (e.g. user types '81234567890')
    else if (clean.startsWith('8') && clean.length >= 9 && clean.length <= 13) {
      clean = '62' + clean;
    }
    // If it's already '628...' keep as is
    else if (clean.startsWith('6208')) {
      clean = '628' + clean.substring(4);
    }

    return clean;
  }

  /**
   * Formats normalized or raw input into standard Indonesian display format: '0812 3456 7890'
   */
  public static formatDisplayNumber(input: string): string {
    const norm = this.normalizeNumber(input);
    if (!norm) return input || '';

    // Convert '628...' to local '08...'
    let local = norm;
    if (norm.startsWith('628')) {
      local = '0' + norm.substring(2);
    } else if (norm.startsWith('62')) {
      local = '0' + norm.substring(2);
    }

    // Chunk formatting: 0812-3456-7890 or 0812 3456 7890
    if (local.length <= 4) {
      return local;
    } else if (local.length <= 8) {
      return `${local.slice(0, 4)} ${local.slice(4)}`;
    } else if (local.length <= 12) {
      return `${local.slice(0, 4)} ${local.slice(4, 8)} ${local.slice(8)}`;
    } else {
      return `${local.slice(0, 4)} ${local.slice(4, 8)} ${local.slice(8, 12)} ${local.slice(12)}`;
    }
  }

  /**
   * Validates mobile number against length, characters, and Indonesian mobile prefix boundaries
   */
  public static validateNumber(rawInput: string): { isValid: boolean; error?: string } {
    if (!rawInput || rawInput.trim() === '') {
      return { isValid: false, error: 'Nomor handphone tidak boleh kosong' };
    }

    const normalized = this.normalizeNumber(rawInput);

    if (!/^\d+$/.test(normalized)) {
      return { isValid: false, error: 'Nomor handphone hanya boleh berisi angka' };
    }

    // Indonesian mobile numbers are typically 628... with 10 to 14 total digits (8 to 12 digits after 62)
    if (!normalized.startsWith('628')) {
      return {
        isValid: false,
        error: 'Nomor harus diawali dengan format seluler Indonesia (08xx / 628xx)',
      };
    }

    if (normalized.length < 11) {
      return { isValid: false, error: 'Nomor handphone terlalu pendek (minimal 10 digit)' };
    }

    if (normalized.length > 15) {
      return { isValid: false, error: 'Nomor handphone terlalu panjang (maksimal 14 digit)' };
    }

    return { isValid: true };
  }

  /**
   * Detects operator from phone number using dynamic prefix database
   */
  public static detectOperator(
    rawInput: string,
    manualOverrideOperatorId?: string
  ): OperatorDetectionResult {
    const normalized = this.normalizeNumber(rawInput);
    const displayFormatted = this.formatDisplayNumber(rawInput);
    const validation = this.validateNumber(rawInput);

    // If manual operator selection was chosen by customer
    if (manualOverrideOperatorId) {
      const manualOp = MobileOperatorService.getOperatorById(manualOverrideOperatorId);
      if (manualOp) {
        return {
          normalizedNumber: normalized,
          displayFormattedNumber: displayFormatted,
          rawInput,
          operatorId: manualOp.id,
          operatorCode: manualOp.code,
          operatorName: manualOp.name,
          operator: manualOp,
          confidence: MobileDetectionConfidence.HIGH,
          detectionMethod: 'MANUAL_OVERRIDE',
          isValid: validation.isValid,
          validationError: validation.error,
        };
      }
    }

    if (!rawInput || rawInput.trim().length < 4) {
      return {
        normalizedNumber: normalized,
        displayFormattedNumber: displayFormatted,
        rawInput,
        confidence: MobileDetectionConfidence.UNKNOWN,
        detectionMethod: 'NONE',
        isValid: false,
        validationError: 'Nomor belum lengkap',
      };
    }

    // Convert normalized '628...' to local '08...' for prefix matching (4 digits: 0812, 0857, etc.)
    let localPrefix = '';
    if (normalized.startsWith('628')) {
      localPrefix = '0' + normalized.substring(2, 5); // 4 chars: e.g. 0812
    } else if (rawInput.startsWith('08')) {
      localPrefix = rawInput.substring(0, 4);
    } else {
      localPrefix = '08' + normalized.substring(3, 5);
    }

    const allPrefixes = MobileOperatorService.getAllPrefixes();
    const matched = allPrefixes.find(
      (p) => p.status === 'ACTIVE' && localPrefix.startsWith(p.prefix)
    );

    if (matched) {
      const op = MobileOperatorService.getOperatorById(matched.operator_id);
      if (op) {
        return {
          normalizedNumber: normalized,
          displayFormattedNumber: displayFormatted,
          rawInput,
          operatorId: op.id,
          operatorCode: op.code,
          operatorName: op.name,
          operator: op,
          confidence: MobileDetectionConfidence.HIGH,
          detectionMethod: 'PREFIX_DATABASE',
          matchedPrefix: matched.prefix,
          isValid: validation.isValid,
          validationError: validation.error,
        };
      }
    }

    // Fallback search with 3-digit prefix (e.g. 081, 082) or 5-digit prefix
    const altMatched = allPrefixes.find(
      (p) => p.status === 'ACTIVE' && (p.prefix.startsWith(localPrefix) || localPrefix.startsWith(p.prefix))
    );

    if (altMatched) {
      const op = MobileOperatorService.getOperatorById(altMatched.operator_id);
      if (op) {
        return {
          normalizedNumber: normalized,
          displayFormattedNumber: displayFormatted,
          rawInput,
          operatorId: op.id,
          operatorCode: op.code,
          operatorName: op.name,
          operator: op,
          confidence: MobileDetectionConfidence.MEDIUM,
          detectionMethod: 'FALLBACK_RULE',
          matchedPrefix: altMatched.prefix,
          isValid: validation.isValid,
          validationError: validation.error,
        };
      }
    }

    return {
      normalizedNumber: normalized,
      displayFormattedNumber: displayFormatted,
      rawInput,
      confidence: MobileDetectionConfidence.UNKNOWN,
      detectionMethod: 'NONE',
      isValid: validation.isValid,
      validationError: validation.isValid ? undefined : validation.error,
    };
  }

  /**
   * Helper to retrieve operator by id or code
   */
  public static getOperator(idOrCode: string) {
    return (
      MobileOperatorService.getOperatorById(idOrCode) ||
      MobileOperatorService.getOperatorByCode(idOrCode)
    );
  }
}
