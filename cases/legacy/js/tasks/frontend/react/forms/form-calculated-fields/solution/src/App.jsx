import { useState } from "react";

export function App() {
  const [price, setPrice] = useState("");
  const [quantity, setQuantity] = useState("");

  const total = Number(price || 0) * Number(quantity || 0);

  return (
    <main>
      <h1>Price Calculator</h1>

      <div>
        <label htmlFor="price">Price per item</label>
        <input
          id="price"
          type="number"
          step="any"
          value={price}
          onChange={(event) => setPrice(event.target.value)}
        />
      </div>

      <div>
        <label htmlFor="quantity">Quantity</label>
        <input
          id="quantity"
          type="number"
          step="1"
          value={quantity}
          onChange={(event) => setQuantity(event.target.value)}
        />
      </div>

      <p>Total: {total.toFixed(2)}</p>
    </main>
  );
}
