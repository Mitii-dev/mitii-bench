/** `$12.34`: two decimals, no thousands separator. */
export function formatPrice(value) {
  return `$${Number(value ?? 0).toFixed(2)}`;
}
