"use client";

import { useState } from "react";

export default function HomePage() {
  const [volume, setVolume] = useState(50);
  const [previousVolume, setPreviousVolume] = useState(50);
  const [muted, setMuted] = useState(false);

  function increaseVolume() {
    setVolume((current) => Math.min(current + 10, 100));
  }

  function decreaseVolume() {
    setVolume((current) => Math.max(current - 10, 0));
  }

  function toggleMute() {
    if (muted) {
      setVolume(previousVolume);
      setMuted(false);
    } else {
      setPreviousVolume(volume);
      setVolume(0);
      setMuted(true);
    }
  }

  return (
    <main style={{ maxWidth: "400px", margin: "2rem auto", padding: "1rem" }}>
      <h1>Volume Control</h1>

      <p>Volume: {volume}%</p>

      <div style={{ display: "flex", gap: "0.5rem" }}>
        <button type="button" onClick={decreaseVolume}>
          Decrease volume
        </button>

        <button type="button" onClick={increaseVolume}>
          Increase volume
        </button>
      </div>

      <button type="button" onClick={toggleMute} style={{ marginTop: "1rem" }}>
        {muted ? "Unmute" : "Mute"}
      </button>
    </main>
  );
}
