"use client";

import { useEffect, useRef, useState } from "react";

export default function Page() {
  const [isOpen, setIsOpen] = useState(false);
  const panelRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;

    function handleOutsideClick(event) {
      if (panelRef.current && !panelRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }

    document.addEventListener("mousedown", handleOutsideClick);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, [isOpen]);

  return (
    <main style={{ padding: "2rem" }}>
      <h1>Click Outside to Dismiss</h1>

      <button type="button" onClick={() => setIsOpen(true)}>
        Open panel
      </button>

      {isOpen && (
        <section
          ref={panelRef}
          style={{
            marginTop: "1rem",
            padding: "2rem",
            border: "1px solid #ccc",
            borderRadius: "8px",
          }}
        >
          Panel content
        </section>
      )}

      <p style={{ marginTop: "3rem" }}>Outside panel</p>
    </main>
  );
}
