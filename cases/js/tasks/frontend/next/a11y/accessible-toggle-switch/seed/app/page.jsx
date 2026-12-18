"use client";

import { useState } from "react";

export default function HomePage() {
  const [enabled, setEnabled] = useState(false);

  return (
    <main style={{ padding: "2rem" }}>
      <h1>Notification Settings</h1>

      <label>
        <input
          type="checkbox"
          checked={enabled}
          onChange={(event) => setEnabled(event.target.checked)}
        />
        Enable notifications
      </label>
    </main>
  );
}
