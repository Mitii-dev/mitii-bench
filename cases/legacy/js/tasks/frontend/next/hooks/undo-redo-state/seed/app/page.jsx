"use client";

import React from "react";


export default function HomePage() {
  return (
    <main style={{ maxWidth: "600px", margin: "3rem auto", padding: "1rem" }}>
      <h1>Text Editor</h1>

      <div style={{ display: "flex", gap: "0.5rem", marginBottom: "1rem" }}>
        <button type="button" disabled>
          Undo
        </button>
        <button type="button" disabled>
          Redo
        </button>
      </div>

      <label htmlFor="editor">Document text</label>
      <textarea
        id="editor"
        rows={10}
        defaultValue=""
        readOnly
        style={{ display: "block", width: "100%", marginTop: "0.5rem" }}
      />
    </main>
  );
}
