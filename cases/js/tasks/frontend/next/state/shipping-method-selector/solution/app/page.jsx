"use client";

import { useState } from "react";

const SHIPPING_METHODS = [
  { id: "standard", name: "Standard Shipping", cost: 5 },
  { id: "express", name: "Express Shipping", cost: 15 },
  { id: "pickup", name: "Store Pickup", cost: 0 },
];

const ORDER_SUBTOTAL = 50;

function formatCurrency(amount) {
  return `$${amount.toFixed(2)}`;
}

export default function HomePage() {
  const [selectedMethod, setSelectedMethod] = useState("standard");

  const selectedShipping = SHIPPING_METHODS.find(
    (method) => method.id === selectedMethod,
  );

  const shippingCost = selectedShipping.cost;
  const orderTotal = ORDER_SUBTOTAL + shippingCost;

  return (
    <main style={{ maxWidth: "500px", margin: "2rem auto", padding: "1rem" }}>
      <h1>Shipping Method Selector</h1>

      <section data-testid="shipping-methods">
        <h2>Select Shipping Method</h2>

        {SHIPPING_METHODS.map((method) => (
          <button
            key={method.id}
            type="button"
            data-testid={`shipping-method-${method.id}`}
            aria-pressed={selectedMethod === method.id}
            onClick={() => setSelectedMethod(method.id)}
            style={{
              display: "block",
              width: "100%",
              padding: "0.75rem",
              marginBottom: "0.5rem",
              fontWeight: selectedMethod === method.id ? "bold" : "normal",
            }}
          >
            {method.name} - {formatCurrency(method.cost)}
          </button>
        ))}
      </section>

      <section data-testid="order-summary">
        <h2>Order Summary</h2>

        <p>
          Order Subtotal:{" "}
          <span data-testid="order-subtotal">
            {formatCurrency(ORDER_SUBTOTAL)}
          </span>
        </p>

        <p>
          Shipping Cost:{" "}
          <span data-testid="shipping-cost">
            {formatCurrency(shippingCost)}
          </span>
        </p>

        <p>
          Order Total:{" "}
          <span data-testid="order-total">{formatCurrency(orderTotal)}</span>
        </p>
      </section>
    </main>
  );
}
