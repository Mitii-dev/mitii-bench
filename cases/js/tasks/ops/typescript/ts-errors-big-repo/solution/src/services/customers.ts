import type { Customer } from "../domain/customer.js";

export function makeCustomer(id: string, email: string): Customer {
  return { id, email, name: email };
}
