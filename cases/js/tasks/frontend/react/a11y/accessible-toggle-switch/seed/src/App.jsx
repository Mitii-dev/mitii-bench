import { useState } from "react";

export function App() {
  const [enabled, setEnabled] = useState(false);

  return (
    <main>
      <h1>Notification Preferences</h1>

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
