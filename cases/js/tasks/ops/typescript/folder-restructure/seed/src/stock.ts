import type { StockItem } from "./inventory.js";

export function stockLabel(item: StockItem): string {
  return `${item.sku}:${item.quantity}`;
}
