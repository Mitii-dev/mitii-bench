"use client";

import { useState } from "react";

const INITIAL_PREFERENCES = [
  { id: "email", label: "Email Notifications", enabled: true },
  { id: "push", label: "Push Notifications", enabled: true },
  { id: "sms", label: "SMS Notifications", enabled: false },
];

export default function HomePage() {
  const [preferences, setPreferences] = useState(INITIAL_PREFERENCES);

  const enabledCount = preferences.filter(
    (preference) => preference.enabled,
  ).length;

  function togglePreference(id) {
    setPreferences((current) =>
      current.map((preference) =>
        preference.id === id
          ? { ...preference, enabled: !preference.enabled }
          : preference,
      ),
    );
  }

  function enableAll() {
    setPreferences((current) =>
      current.map((preference) => ({
        ...preference,
        enabled: true,
      })),
    );
  }

  function disableAll() {
    setPreferences((current) =>
      current.map((preference) => ({
        ...preference,
        enabled: false,
      })),
    );
  }

  return (
    <main style={{ maxWidth: "500px", margin: "2rem auto", padding: "1rem" }}>
      <h1>Preference Settings</h1>

      <section data-testid="preference-list">
        <h2>Preferences</h2>

        {preferences.map((preference) => (
          <label
            key={preference.id}
            style={{ display: "block", marginBottom: "0.75rem" }}
          >
            <input
              type="checkbox"
              data-testid={`preference-${preference.id}`}
              checked={preference.enabled}
              onChange={() => togglePreference(preference.id)}
            />{" "}
            {preference.label}
          </label>
        ))}
      </section>

      <div style={{ display: "flex", gap: "0.5rem", marginTop: "1rem" }}>
        <button type="button" data-testid="enable-all" onClick={enableAll}>
          Enable All
        </button>

        <button type="button" data-testid="disable-all" onClick={disableAll}>
          Disable All
        </button>
      </div>

      <p>
        Enabled Preferences:{" "}
        <span data-testid="enabled-count">{enabledCount}</span>
      </p>
    </main>
  );
}
