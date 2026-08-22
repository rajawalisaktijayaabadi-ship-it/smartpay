/**
 * Normalizes Indonesian mobile phone numbers to standard 08xxx or 628xxx format
 */
export function normalizeIndonesianPhone(phone: string): string {
  let cleaned = phone.replace(/[^0-9]/g, '');
  if (cleaned.startsWith('628')) {
    cleaned = '08' + cleaned.slice(3);
  } else if (cleaned.startsWith('8')) {
    cleaned = '08' + cleaned.slice(1);
  }
  return cleaned;
}

/**
 * Detects Indonesian telecom provider from MSISDN prefix
 */
export function detectIndonesianOperator(phone: string): string {
  const norm = normalizeIndonesianPhone(phone);
  const prefix4 = norm.substring(0, 4);

  if (['0811', '0812', '0813', '0821', '0822', '0823', '0851', '0852', '0853'].includes(prefix4)) {
    return 'TELKOMSEL';
  }
  if (['0814', '0815', '0816', '0855', '0856', '0857', '0858'].includes(prefix4)) {
    return 'INDOSAT';
  }
  if (['0817', '0818', '0819', '0859', '0877', '0878'].includes(prefix4)) {
    return 'XL_AXIATA';
  }
  if (['0831', '0832', '0833', '0838'].includes(prefix4)) {
    return 'AXIS';
  }
  if (['0895', '0896', '0897', '0898', '0899'].includes(prefix4)) {
    return 'TRI';
  }
  if (['0881', '0882', '0883', '0884', '0885', '0886', '0887', '0888', '0889'].includes(prefix4)) {
    return 'SMARTFREN';
  }

  return 'UNKNOWN';
}
