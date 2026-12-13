"use client";

import { useState } from "react";

export default function Page() {
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [isDismissed, setIsDismissed] = useState(false);

  const isVisible = (isHovered || isFocused) && !isDismissed;

  const handlePointerEnter = () => {
    setIsHovered(true);
    setIsDismissed(false);
  };

  const handlePointerLeave = () => {
    setIsHovered(false);
  };

  const handleFocus = () => {
    setIsFocused(true);
    setIsDismissed(false);
  };

  const handleBlur = () => {
    setIsFocused(false);
  };

  const handleKeyDown = (event) => {
    if (event.key === "Escape" && isVisible) {
      event.preventDefault();
      setIsDismissed(true);
    }
  };

  return (
    <main style={{ padding: "2rem" }}>
      <h1>Account settings</h1>

      <div
        style={{
          position: "relative",
          display: "inline-block",
        }}
        onMouseEnter={handlePointerEnter}
        onMouseLeave={handlePointerLeave}
      >
        <button
          type="button"
          aria-describedby="account-help-tooltip"
          onFocus={handleFocus}
          onBlur={handleBlur}
          onKeyDown={handleKeyDown}
        >
          More information
        </button>

        <div
          id="account-help-tooltip"
          role="tooltip"
          hidden={!isVisible}
          style={{
            position: "absolute",
            top: "calc(100% + 8px)",
            left: 0,
            zIndex: 1,
            padding: "8px 12px",
            backgroundColor: "#222",
            color: "#fff",
            borderRadius: "4px",
            width: "max-content",
            maxWidth: "240px",
          }}
        >
          Your account settings control how notifications are delivered.
        </div>
      </div>

      <button type="button" style={{ marginLeft: "1rem" }}>
        Continue
      </button>
    </main>
  );
}
