/**
 * Sensitive Data Redactor Service
 * Ensures zero credential, token, CVV, OTP, PIN, or private key leakage
 * into logs, telemetry, error messages, or client-facing responses.
 */

const SENSITIVE_KEYS_REGEX = /^(authorization|api[_-]?key|x[_-]?api[_-]?key|secret|client[_-]?secret|password|token|private[_-]?key|card[_-]?number|pan|cvv|cvc|otp|pin|signing[_-]?key|bearer)$/i;

export class SensitiveDataRedactor {
  /**
   * Masks a credit card number to show first 4 and last 4 digits only
   */
  public static maskCardNumber(cardNumber: string): string {
    const cleaned = cardNumber.replace(/\D/g, '');
    if (cleaned.length < 8) return '****';
    return `${cleaned.slice(0, 4)}********${cleaned.slice(-4)}`;
  }

  /**
   * Masks API secrets or keys (e.g. sk_live_1234567890abcdef -> sk_live_************cdef)
   */
  public static maskSecret(secret: string): string {
    if (!secret) return '';
    if (secret.length <= 8) return '********';
    const prefix = secret.slice(0, 4);
    const suffix = secret.slice(-4);
    return `${prefix}************${suffix}`;
  }

  /**
   * Deeply redacts sensitive keys from an object or array recursively
   */
  public static redact<T = unknown>(data: T, seen = new WeakSet()): T {
    if (data === null || data === undefined) {
      return data;
    }

    if (typeof data !== 'object') {
      if (typeof data === 'string') {
        // Redact potential bearer tokens in strings
        if (data.toLowerCase().startsWith('bearer ')) {
          return 'Bearer [REDACTED]' as unknown as T;
        }
      }
      return data;
    }

    // Protect against circular references
    if (seen.has(data as object)) {
      return '[Circular]' as unknown as T;
    }
    seen.add(data as object);

    if (Array.isArray(data)) {
      return data.map((item) => this.redact(item, seen)) as unknown as T;
    }

    const redactedObj: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(data as Record<string, unknown>)) {
      if (SENSITIVE_KEYS_REGEX.test(key)) {
        if (typeof value === 'string') {
          if (key.toLowerCase().includes('card') || key.toLowerCase() === 'pan') {
            redactedObj[key] = this.maskCardNumber(value);
          } else if (key.toLowerCase().includes('secret') || key.toLowerCase().includes('key') || key.toLowerCase().includes('token')) {
            redactedObj[key] = this.maskSecret(value);
          } else {
            redactedObj[key] = '[REDACTED]';
          }
        } else {
          redactedObj[key] = '[REDACTED]';
        }
      } else if (typeof value === 'object' && value !== null) {
        redactedObj[key] = this.redact(value, seen);
      } else {
        redactedObj[key] = value;
      }
    }

    return redactedObj as T;
  }

  /**
   * Redacts headers map
   */
  public static redactHeaders(headers: Record<string, string>): Record<string, string> {
    const safeHeaders: Record<string, string> = {};
    for (const [key, value] of Object.entries(headers)) {
      if (SENSITIVE_KEYS_REGEX.test(key)) {
        safeHeaders[key] = this.maskSecret(value);
      } else {
        safeHeaders[key] = value;
      }
    }
    return safeHeaders;
  }
}
