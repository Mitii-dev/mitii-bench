import type { Product } from "./product.js";

const products = new Map<string, Product>();

export function saveProduct(product: Product): void {
  products.set(product.id, product);
}

export function findProduct(id: string): Product | undefined {
  return products.get(id);
}
