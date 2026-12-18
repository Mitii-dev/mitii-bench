"use client";

import { useState } from "react";

export default function HomePage() {
  const [enabled, setEnabled] = useState(false);

  return (
    <main style={{ padding: "2rem" }}>
      <h1>Notification Settings</h1>

      <label
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: "12px",
          cursor: "pointer",
        }}
      >
        <input
          type="checkbox"
          role="switch"
          checked={enabled}
          onChange={(event) => setEnabled(event.target.checked)}
          style={{
            width: "42px",
            height: "22px",
            cursor: "pointer",
            accentColor: "#2563eb",
          }}
        />
        Enable notifications
      </label>
    </main>
  );
}