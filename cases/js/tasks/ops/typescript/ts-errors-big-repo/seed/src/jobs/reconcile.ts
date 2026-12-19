import type { StockItem } from "../domain/inventory.js";

export function totalQuantity(items: StockItem[]): number {
  return items.reduce((sum, item) => sum + item.quantity, 0);
}
