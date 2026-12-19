import type { Order } from "../domain/order.js";
import { createOrderId } from "../utils/ids.js";

export function openOrder(customerId: string, totalCents: number): Order {
  return {
    id: createOrderId(),
    customerId,
    totalCents,
    status: "open",
  };
}
