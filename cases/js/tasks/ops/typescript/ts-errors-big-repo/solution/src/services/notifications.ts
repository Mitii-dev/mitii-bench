export function greetCustomer(name: string): string {
  return `Hello, ${name}`;
}

export function notifyMissing(): string {
  return greetCustomer("customer");
}
