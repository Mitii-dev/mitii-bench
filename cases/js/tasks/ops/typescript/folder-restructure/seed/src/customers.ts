import type { Customer } from "./customer.js";

export function makeCustomer(id: string, email: string, name: string): Customer {
  return { id, email, name };
}
