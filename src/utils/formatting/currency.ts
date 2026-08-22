/**
 * Formats a number into Indonesian Rupiah format (e.g. Rp 50.000)
 */
export function formatRupiah(amount: number | string, withPrefix = true): string {
  const numeric = typeof amount === 'string' ? parseFloat(amount) || 0 : amount || 0;
  const formatted = new Intl.NumberFormat('id-ID', {
    maximumFractionDigits: 0,
  }).format(numeric);

  return withPrefix ? `Rp ${formatted}` : formatted;
}

/**
 * Formats compact numbers (e.g. 1.2M, 500K)
 */
export function formatCompactNumber(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    notation: 'compact',
    compactDisplay: 'short',
    maximumFractionDigits: 1,
  }).format(amount);
}
