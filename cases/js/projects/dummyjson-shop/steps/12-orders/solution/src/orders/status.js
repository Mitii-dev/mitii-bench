export const ORDER_STATUSES = [
  { value: "placed", label: "Placed" },
  { value: "confirmed", label: "Confirmed" },
  { value: "shipped", label: "Shipped" },
  { value: "out-for-delivery", label: "Out for delivery" },
  { value: "delivered", label: "Delivered" },
];

const ORDER = ORDER_STATUSES.map((s) => s.value);

export const statusLabel = (status) =>
  status === "cancelled" ? "Cancelled" : (ORDER_STATUSES.find((s) => s.value === status)?.label ?? status);

/** The next status in the flow, or null when delivered or cancelled. */
export function nextStatus(status) {
  const i = ORDER.indexOf(status);
  return i === -1 || i === ORDER.length - 1 ? null : ORDER[i + 1];
}

export const canCancel = (status) => status === "placed" || status === "confirmed";

/** "done" | "current" | "todo" for one timeline step. */
export function stepState(step, status) {
  const current = ORDER.indexOf(status);
  const index = ORDER.indexOf(step);
  if (index < current) return "done";
  return index === current ? "current" : "todo";
}
