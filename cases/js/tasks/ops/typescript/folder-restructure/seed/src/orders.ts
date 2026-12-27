import type { Order } from "./order.js";
import { makeId } from "./ids.js";

export function openOrder(customerId: string, totalCents: number): Order {
  return {
    id: makeId("ord"),
    customerId,
    totalCents,
    status: "open",
  };
}
