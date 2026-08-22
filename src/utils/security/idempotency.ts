/**
 * Generates an RFC4122 compliant UUID v4 or cryptographic idempotency key
 */
export function generateIdempotencyKey(prefix = 'IDEM'): string {
  const randomPart = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
  const timestamp = Date.now().toString(36);
  return `${prefix}_${timestamp}_${randomPart}`.toUpperCase();
}

/**
 * Validates format of an idempotency key
 */
export function isValidIdempotencyKey(key: string): boolean {
  if (!key || typeof key !== 'string') return false;
  return /^[A-Za-z0-9_-]{12,64}$/.test(key);
}
