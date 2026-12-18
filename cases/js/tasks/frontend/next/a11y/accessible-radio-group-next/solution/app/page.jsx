"use client";

import React, { useState } from "react";

const options = ["Standard", "Express", "Overnight"];

export default function Page() {
  const [selected, setSelected] = useState("Standard");

  return (
    <main>
      <h1>Delivery Preferences</h1>

      <fieldset role="radiogroup" aria-labelledby="delivery-label">
        <legend id="delivery-label">Delivery speed</legend>

        {options.map((option) => (
          <label key={option}>
            <input
              type="radio"
              name="delivery"
              value={option}
              checked={selected === option}
              onChange={() => setSelected(option)}
            />
            {option}
          </label>
        ))}
      </fieldset>
    </main>
  );
}
