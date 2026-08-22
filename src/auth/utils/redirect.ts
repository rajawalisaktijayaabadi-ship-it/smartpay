/**
 * Open Redirect Protection & Safe Route Redirection Utility
 * Strictly forbids external URLs, javascript: schemas, or malformed protocols.
 */

const ALLOWED_INTERNAL_PREFIXES = [
  '/',
  '/customer',
  '/merchant',
  '/reseller',
  '/admin',
  '/settings',
  '/auth',
];

export function safeRedirect(targetUrl?: string | null, fallbackUrl = '/customer'): string {
  if (!targetUrl || typeof targetUrl !== 'string') {
    return fallbackUrl;
  }

  const trimmed = targetUrl.trim();

  // Deny protocol schemes (http:, https:, ftp:, javascript:, data:, etc)
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) {
    return fallbackUrl;
  }

  // Deny protocol-relative URLs (//example.com)
  if (trimmed.startsWith('//')) {
    return fallbackUrl;
  }

  // Must start with single slash '/'
  if (!trimmed.startsWith('/')) {
    return fallbackUrl;
  }

  // Check against known internal prefixes
  const isAllowed = ALLOWED_INTERNAL_PREFIXES.some((prefix) => trimmed.startsWith(prefix));
  if (!isAllowed) {
    return fallbackUrl;
  }

  return trimmed;
}
