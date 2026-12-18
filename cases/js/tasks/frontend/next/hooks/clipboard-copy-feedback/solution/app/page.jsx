"use client";

import { useState } from "react";

export default function Page() {
  const text = "Hello, Mitii Bench!";
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    await navigator.clipboard.writeText(text);
    setCopied(true);
  }

  return (
    <main style={{ maxWidth: "600px", margin: "3rem auto", padding: "1rem" }}>
      <h1>Clipboard Copy</h1>

      <p>{text}</p>

      <button type="button" onClick={handleCopy}>
        Copy
      </button>

      {copied && <p role="status">Text copied successfully!</p>}
    </main>
  );
}
