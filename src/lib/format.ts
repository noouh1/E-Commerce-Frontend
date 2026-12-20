const currency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
});

export function money(value: number): string {
  return currency.format(Number.isFinite(value) ? value : 0);
}

export function plural(count: number, one: string, many: string): string {
  return count === 1 ? one : many;
}
