import type { Order } from "../domain/order.js";

const orders = new Map<string, Order>();

export function saveOrder(order: Order): void {
  orders.set(order.id, order);
}

export function findOrder(id: string): Order | undefined {
  return orders.get(id);
}
