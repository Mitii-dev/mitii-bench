import type { Product } from "../domain/product.js";

export function productTitle(product: Product): string {
  return product.title;
}
