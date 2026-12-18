import { useState } from "react";

export function App() {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    await navigator.clipboard.writeText("Hello, Mitii Bench!");
    setCopied(true);
  }

  return (
    <main style={{ maxWidth: "600px", margin: "3rem auto", padding: "1rem" }}>
      <h1>Clipboard Copy</h1>

      <p>Hello, Mitii Bench!</p>

      <button type="button" onClick={handleCopy}>
        Copy
      </button>

      {copied && <p role="status">Text copied successfully!</p>}
    </main>
  );
}
