"use client";

import { useState } from "react";

const products = [
  { id: 1, name: "Product 1" },
  { id: 2, name: "Product 2" },
  { id: 3, name: "Product 3" },
  { id: 4, name: "Product 4" },
];

export default function Page() {
  const [selectedProducts, setSelectedProducts] = useState([]);

  function addProduct(product) {
    setSelectedProducts((current) => {
      if (current.some((item) => item.id === product.id)) {
        return current;
      }

      if (current.length >= 3) {
        return current;
      }

      return [...current, product];
    });
  }

  function removeProduct(id) {
    setSelectedProducts((current) =>
      current.filter((product) => product.id !== id),
    );
  }

  return (
    <main style={{ maxWidth: "700px", margin: "2rem auto", padding: "1rem" }}>
      <h1>Product Comparison</h1>

      <section data-testid="product-catalog">
        <h2>Available Products</h2>

        {products.map((product) => (
          <button
            key={product.id}
            type="button"
            data-testid={`product-option-${product.id}`}
            onClick={() => addProduct(product)}
            style={{ margin: "0.5rem", padding: "0.75rem" }}
          >
            {product.name}
          </button>
        ))}
      </section>

      <section style={{ marginTop: "2rem" }}>
        <h2>Comparison List</h2>

        <p>
          Selected products:{" "}
          <span data-testid="comparison-count">{selectedProducts.length}</span>
        </p>

        <ul
          data-testid="comparison-list"
          style={{ padding: 0, listStyle: "none" }}
        >
          {selectedProducts.map((product) => (
            <li
              key={product.id}
              data-testid={`comparison-item-${product.id}`}
              style={{
                display: "flex",
                justifyContent: "space-between",
                padding: "0.75rem",
                border: "1px solid #ccc",
                marginBottom: "0.5rem",
              }}
            >
              <span>{product.name}</span>

              <button
                type="button"
                data-testid={`remove-product-${product.id}`}
                onClick={() => removeProduct(product.id)}
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
