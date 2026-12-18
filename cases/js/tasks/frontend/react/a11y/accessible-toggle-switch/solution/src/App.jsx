import { useState } from "react";

export function App() {
  const [enabled, setEnabled] = useState(false);

  return (
    <main>
      <style>{`
        .switch-control {
          display: inline-flex;
          align-items: center;
          gap: 12px;
          cursor: pointer;
          font-size: 16px;
        }

        .switch-input {
          appearance: none;
          width: 48px;
          height: 26px;
          border-radius: 999px;
          background: #999;
          position: relative;
          cursor: pointer;
          transition: background 0.2s ease;
        }

        .switch-input::before {
          content: "";
          position: absolute;
          width: 20px;
          height: 20px;
          left: 3px;
          top: 3px;
          border-radius: 50%;
          background: white;
          transition: transform 0.2s ease;
        }

        .switch-input:checked {
          background: #16845b;
        }

        .switch-input:checked::before {
          transform: translateX(22px);
        }

        .switch-input:focus-visible {
          outline: 3px solid #2563eb;
          outline-offset: 3px;
        }
      `}</style>

      <main>
        <h1>Notification Preferences</h1>

        <label className="switch-control">
          <span>Enable notifications</span>

          <input
            className="switch-input"
            type="checkbox"
            role="switch"
            checked={enabled}
            onChange={(event) => setEnabled(event.target.checked)}
          />
        </label>
      </main>
    </main>
  );
}
