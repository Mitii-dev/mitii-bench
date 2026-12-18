"use client";

import React, { useRef, useState } from "react";

export default function HomePage() {
  const isEditing = useRef(false);

  const [history, setHistory] = useState({
    entries: [""],
    index: 0,
  });

  const currentText = history.entries[history.index];

  function handleChange(event) {
    const value = event.target.value;

    if (isEditing.current) {
      setHistory((current) => {
        const entries = [...current.entries];
        entries[current.index] = value;

        return { ...current, entries };
      });
    } else {
      isEditing.current = true;

      setHistory((current) => {
        const entries = current.entries.slice(0, current.index + 1);
        entries.push(value);

        return {
          entries,
          index: entries.length - 1,
        };
      });
    }
  }

  function undo() {
    isEditing.current = false;

    setHistory((current) => ({
      ...current,
      index: Math.max(0, current.index - 1),
    }));
  }

  function redo() {
    isEditing.current = false;

    setHistory((current) => ({
      ...current,
      index: Math.min(current.entries.length - 1, current.index + 1),
    }));
  }

  return (
    <main style={{ maxWidth: "600px", margin: "3rem auto", padding: "1rem" }}>
      <h1>Text Editor</h1>

      <div style={{ display: "flex", gap: "0.5rem", marginBottom: "1rem" }}>
        <button type="button" onClick={undo} disabled={history.index === 0}>
          Undo
        </button>

        <button
          type="button"
          onClick={redo}
          disabled={history.index === history.entries.length - 1}
        >
          Redo
        </button>
      </div>

      <label htmlFor="editor">Document text</label>
      <textarea
        id="editor"
        rows={10}
        value={currentText}
        onChange={handleChange}
        onBlur={() => {
          isEditing.current = false;
        }}
        style={{ display: "block", width: "100%", marginTop: "0.5rem" }}
      />
    </main>
  );
}
