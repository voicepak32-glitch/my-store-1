export function formatPKR(amount: number, options?: { showDecimals?: boolean; shortPrefix?: boolean }): string {
  const safe = Number.isFinite(amount) ? Math.max(0, amount) : 0;
  const formatted = new Intl.NumberFormat('en-PK', {
    minimumFractionDigits: options?.showDecimals ? 2 : 0,
    maximumFractionDigits: options?.showDecimals ? 2 : 0,
  }).format(options?.showDecimals ? safe : Math.round(safe));
  return `${options?.shortPrefix ? 'PKR' : 'Rs.'} ${formatted}`;
}

export function calculateDiscountPercent(price: number, compareAtPrice?: number | null): number | null {
  if (!compareAtPrice || compareAtPrice <= price || price <= 0) {
    return null;
  }
  const pct = Math.round(((compareAtPrice - price) / compareAtPrice) * 100);
  return pct > 0 ? pct : null;
}
