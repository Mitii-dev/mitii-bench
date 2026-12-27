export type InventoryEvent = {
  type: "stock.updated" | "order.opened";
  at: string;
  payload: Record<string, string>;
};
