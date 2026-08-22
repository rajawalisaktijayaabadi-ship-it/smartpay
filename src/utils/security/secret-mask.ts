/**
 * Security utilities for masking secrets, credentials, tokens, PII, and financial accounts
 */

/**
 * Masks an API Secret or Private Key (e.g., `iak_live_sec_89f...` -> `••••••••••••••89f`)
 */
export function maskSecret(secret?: string | null, visibleSuffixChars: number = 4): string {
  if (!secret) return '••••••••••••••••';
  const clean = secret.trim();
  if (clean.length <= visibleSuffixChars) return '••••••••';
  const suffix = clean.slice(-visibleSuffixChars);
  return '••••••••••••••••' + suffix;
}

/**
 * Masks phone numbers to protect customer privacy (e.g., `08123456789` -> `0812******89`)
 */
export function maskPhoneNumber(phone?: string | null): string {
  if (!phone) return '-';
  const clean = phone.replace(/[^0-9+]/g, '');
  if (clean.length < 8) return '08******';
  const prefix = clean.slice(0, 4);
  const suffix = clean.slice(-2);
  return `${prefix}******${suffix}`;
}

/**
 * Masks email address (e.g., `customer@gmail.com` -> `c***r@gmail.com`)
 */
export function maskEmail(email?: string | null): string {
  if (!email) return '-';
  const [local, domain] = email.split('@');
  if (!domain) return '***@***';
  if (local.length <= 2) return `${local[0]}***@${domain}`;
  return `${local[0]}***${local[local.length - 1]}@${domain}`;
}

/**
 * Masks bank account or card number (e.g., `1234567890` -> `******7890`)
 */
export function maskAccountNumber(acc?: string | null): string {
  if (!acc) return '-';
  const clean = acc.trim();
  if (clean.length <= 4) return `***${clean}`;
  return `******${clean.slice(-4)}`;
}

/**
 * Masks NIK (Nomor Induk Kependudukan) (e.g., `3273012345670001` -> `************0001`)
 */
export function maskNik(nik?: string | null): string {
  if (!nik) return '****************';
  const clean = nik.replace(/\D/g, '');
  if (clean.length < 4) return '************';
  return '************' + clean.slice(-4);
}

/**
 * Masks NPWP (Nomor Pokok Wajib Pajak) (e.g., `01.234.567.8-901.000` -> `01.***.***.*-***.000`)
 */
export function maskNpwp(npwp?: string | null): string {
  if (!npwp) return '**.***.***.*-***.***';
  const clean = npwp.trim();
  if (clean.length < 6) return '**.***.***.*-***.***';
  const suffix = clean.slice(-4);
  return '**.***.***.*-***.' + suffix;
}

/**
 * Masks an IP address for privacy in compliance with data protection laws (e.g. `182.253.140.22` -> `182.253.***.***`)
 */
export function maskIpAddress(ip?: string | null): string {
  if (!ip) return '127.0.0.1';
  const parts = ip.split('.');
  if (parts.length === 4) {
    return `${parts[0]}.${parts[1]}.***.***`;
  }
  return ip.slice(0, 8) + '...';
}
