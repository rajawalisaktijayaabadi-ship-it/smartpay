/**
 * Deep sanitization for audit logs and security event payloads.
 * Strips password, tokens, OTPs, PINs, API secrets, and private keys.
 */

const SENSITIVE_KEYS = new Set([
  'password',
  'newpassword',
  'oldpassword',
  'confirmpassword',
  'pin',
  'otp',
  'code',
  'token',
  'accesstoken',
  'refreshtoken',
  'secret',
  'apikey',
  'secretkey',
  'privatekey',
  'authorization',
  'cvv',
  'cvc',
  'cardnumber',
  'credential',
  'credentials',
  'bearer',
]);

/**
 * Sanitizes arbitrary objects to prevent accidental leaking of credentials in audit trails
 */
export function sanitizeSecurityMetadata<T = any>(data: T): T {
  if (data === null || data === undefined) {
    return data;
  }

  if (typeof data !== 'object') {
    return data;
  }

  if (Array.isArray(data)) {
    return data.map((item) => sanitizeSecurityMetadata(item)) as unknown as T;
  }

  const sanitized: Record<string, any> = {};

  for (const [key, value] of Object.entries(data)) {
    const lowerKey = key.toLowerCase().replace(/[^a-z0-9]/g, '');

    if (SENSITIVE_KEYS.has(lowerKey)) {
      sanitized[key] = '[REDACTED_BY_SECURITY_POLICY]';
    } else if (typeof value === 'object' && value !== null) {
      sanitized[key] = sanitizeSecurityMetadata(value);
    } else {
      sanitized[key] = value;
    }
  }

  return sanitized as T;
}
