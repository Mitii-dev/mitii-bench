"use client";

import React, { useState } from "react";

export default function Page() {
  const [progress, setProgress] = useState(25);

  return (
    <main className="app" style={{ maxWidth: "480px", margin: "3rem auto" }}>
      <h1>Project Progress</h1>

      <section>
        <h2>Overall progress</h2>

        <label htmlFor="progress">Progress</label>
        <input
          id="progress"
          type="range"
          min="0"
          max="100"
          value={progress}
          onChange={(event) => setProgress(Number(event.target.value))}
        />

        <div
          role="progressbar"
          aria-valuenow={progress}
          style={{
            width: "100%",
            height: "16px",
            backgroundColor: "#e5e7eb",
            borderRadius: "8px",
            overflow: "hidden",
            marginTop: "1rem",
          }}
        >
          <div
            style={{
              width: `${progress}%`,
              height: "100%",
              backgroundColor: "#2563eb",
              transition: "width 200ms ease",
            }}
          />
        </div>

        <p>{progress}%</p>
      </section>
    </main>
  );
}
