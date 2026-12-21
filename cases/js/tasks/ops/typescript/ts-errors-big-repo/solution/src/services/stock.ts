import type { StockItem } from "../domain/inventory.js";

export function stockLabel(item: StockItem): string {
  return `${item.sku}:${item.quantity}`;
}
