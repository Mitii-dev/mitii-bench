"use client";

import { useState } from "react";

const ITEMS = [
  { id: "item-1", name: "Item 1" },
  { id: "item-2", name: "Item 2" },
  { id: "item-3", name: "Item 3" },
  { id: "item-4", name: "Item 4" },
  { id: "item-5", name: "Item 5" },
  { id: "item-6", name: "Item 6" },
];

const MAX_RECENT_ITEMS = 5;

export default function HomePage() {
  const [recentItems, setRecentItems] = useState([]);

  function viewItem(item) {
    setRecentItems((current) => {
      const updated = [
        item,
        ...current.filter((existing) => existing.id !== item.id),
      ];

      return updated.slice(0, MAX_RECENT_ITEMS);
    });
  }

  function removeItem(id) {
    setRecentItems((current) => current.filter((item) => item.id !== id));
  }

  return (
    <main>
      <h1>Recently Viewed Items</h1>

      <section data-testid="item-catalog">
        <h2>Available Items</h2>

        {ITEMS.map((item) => (
          <div key={item.id}>
            <span>{item.name}</span>
            <button
              type="button"
              data-testid={`view-item-${item.id}`}
              onClick={() => viewItem(item)}
            >
              View Item
            </button>
          </div>
        ))}
      </section>

      <section>
        <h2>Recently Viewed</h2>

        <div data-testid="recently-viewed-list">
          {recentItems.map((item) => (
            <div key={item.id} data-testid={`recently-viewed-${item.id}`}>
              <span>{item.name}</span>
              <button
                type="button"
                data-testid={`remove-viewed-${item.id}`}
                onClick={() => removeItem(item.id)}
              >
                Remove
              </button>
            </div>
          ))}
        </div>

        <p>
          Recently Viewed Count:{" "}
          <span data-testid="recently-viewed-count">{recentItems.length}</span>
        </p>
      </section>
    </main>
  );
}
