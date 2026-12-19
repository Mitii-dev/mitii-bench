export function firstEmail(customers: { email: string }[] | undefined): string {
  return customers?.[0]?.email ?? "";
}
