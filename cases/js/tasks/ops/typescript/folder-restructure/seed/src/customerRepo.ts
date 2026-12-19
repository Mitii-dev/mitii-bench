import type { Customer } from "./customer.js";

const customers = new Map<string, Customer>();

export function saveCustomer(customer: Customer): void {
  customers.set(customer.id, customer);
}

export function findCustomer(id: string): Customer | undefined {
  return customers.get(id);
}
