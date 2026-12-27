export function canCharge(amount: number, enabled: boolean): boolean {
  return enabled && amount > 0;
}
