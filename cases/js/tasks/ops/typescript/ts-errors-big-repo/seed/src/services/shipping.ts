export function shippingDays(zone: string): number {
  return zone === "local" ? 1 : "3";
}
