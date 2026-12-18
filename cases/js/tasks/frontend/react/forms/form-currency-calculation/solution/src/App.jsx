import { useState } from "react";

export function App() {
  const [unitPrice, setUnitPrice] = useState("");
  const [quantity, setQuantity] = useState("");
  const [taxRate, setTaxRate] = useState("");
  const [discountRate, setDiscountRate] = useState("");

  const price = Number(unitPrice) || 0;
  const qty = Number(quantity) || 0;
  const taxPercentage = Number(taxRate) || 0;
  const discountPercentage = Number(discountRate) || 0;

  const subtotal = price * qty;
  const discount = subtotal * (discountPercentage / 100);
  const discountedSubtotal = subtotal - discount;
  const tax = discountedSubtotal * (taxPercentage / 100);
  const total = discountedSubtotal + tax;

  const formatAmount = (amount) => amount.toFixed(2);

  return (
    <main>
      <h1>Currency Calculator</h1>

      <div>
        <label htmlFor="unit-price">Unit Price</label>
        <input
          id="unit-price"
          type="number"
          min="0"
          value={unitPrice}
          onChange={(event) => setUnitPrice(event.target.value)}
        />
      </div>

      <div>
        <label htmlFor="quantity">Quantity</label>
        <input
          id="quantity"
          type="number"
          min="0"
          step="1"
          value={quantity}
          onChange={(event) => setQuantity(event.target.value)}
        />
      </div>

      <div>
        <label htmlFor="tax-rate">Tax Rate (%)</label>
        <input
          id="tax-rate"
          type="number"
          min="0"
          value={taxRate}
          onChange={(event) => setTaxRate(event.target.value)}
        />
      </div>

      <div>
        <label htmlFor="discount-rate">Discount Rate (%)</label>
        <input
          id="discount-rate"
          type="number"
          min="0"
          value={discountRate}
          onChange={(event) => setDiscountRate(event.target.value)}
        />
      </div>

      <section>
        <h2>Calculation Summary</h2>
        <p>Subtotal: {formatAmount(subtotal)}</p>
        <p>Discount: {formatAmount(discount)}</p>
        <p>Tax: {formatAmount(tax)}</p>
        <p>Final Total: {formatAmount(total)}</p>
      </section>
    </main>
  );
}
