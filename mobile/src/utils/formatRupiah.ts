/**
 * Format number into Indonesian Rupiah format
 * Example: 20000000 -> "Rp 20.000.000"
 */
export function formatRupiah(amount: number | string | null | undefined): string {
  if (amount === null || amount === undefined || isNaN(Number(amount))) {
    return 'Rp 0';
  }
  const numeric = Math.floor(Number(amount));
  const formatted = numeric.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `Rp ${formatted}`;
}

/**
 * Format string digits only for numeric inputs
 */
export function cleanCurrencyInput(value: string): number {
  const cleaned = value.replace(/[^0-9]/g, '');
  return cleaned ? parseInt(cleaned, 10) : 0;
}

