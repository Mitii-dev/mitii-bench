export const ordersKey = (userId) => `shop:orders:${userId}`;

export function readOrders(userId) {
  try {
    const list = JSON.parse(localStorage.getItem(ordersKey(userId)) ?? "[]");
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export function writeOrders(userId, orders) {
  localStorage.setItem(ordersKey(userId), JSON.stringify(orders));
}

export function addOrder(userId, order) {
  writeOrders(userId, [...readOrders(userId), order]);
}

export function findOrder(userId, orderId) {
  return readOrders(userId).find((o) => o.id === orderId) ?? null;
}

/** Applies `change(order)` to one order and saves; returns the updated order. */
export function updateOrder(userId, orderId, change) {
  let updated = null;
  const next = readOrders(userId).map((order) => {
    if (order.id !== orderId) return order;
    updated = change(order);
    return updated;
  });
  writeOrders(userId, next);
  return updated;
}

export function newOrderId() {
  const random = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `ORD-${Date.now().toString(36).toUpperCase()}-${random}`;
}
