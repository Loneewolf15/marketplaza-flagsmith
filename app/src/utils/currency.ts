export const CURRENCY_RATES: Record<string, number> = {
  '₦': 1,
  'NGN': 1,
  'GH₵': 0.010,
  'GHS': 0.010,
  'KSh': 0.086,
  'KSh ': 0.086,
  'KES': 0.086,
  '$': 0.00067,
  'USD': 0.00067,
  'R ': 0.012,
  'ZAR': 0.012,
};

export function getCurrencyRate(symbol: string): number {
  if (!symbol) return 1;
  const key = symbol.trim();
  return CURRENCY_RATES[key] ?? CURRENCY_RATES[symbol] ?? 1;
}

export function convertAmount(amountInNgn: number, symbol: string): number {
  const rate = getCurrencyRate(symbol);
  return amountInNgn * rate;
}

export function formatPrice(amountInNgn: number, symbol: string): string {
  if (amountInNgn === undefined || amountInNgn === null || isNaN(amountInNgn)) {
    return `${symbol || '₦'}0`;
  }
  const rate = getCurrencyRate(symbol);
  const converted = amountInNgn * rate;
  const sym = symbol || '₦';
  const isDecimalNeeded = rate < 0.1 && rate > 0 && (converted % 1 !== 0);
  const formatted = converted.toLocaleString(undefined, {
    minimumFractionDigits: isDecimalNeeded ? 2 : 0,
    maximumFractionDigits: 2,
  });
  return `${sym}${formatted}`;
}
