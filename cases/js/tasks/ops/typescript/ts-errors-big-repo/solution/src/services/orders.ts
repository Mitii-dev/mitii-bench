import type { Order } from "../domain/order.js";
import { makeId } from "../utils/ids.js";

export function openOrder(customerId: string, totalCents: number): Order {
  return {
    id: makeId("ord"),
    customerId,
    totalCents,
    status: "open",
  };
}
