import type { Product } from "./product.js";

export function productTitle(product: Product): string {
  return product.name;
}
