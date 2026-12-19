export function canCharge(amount: number, enabled: boolean): boolean {
  return amount > enabled;
}
