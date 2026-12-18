"use client";

import { useState } from "react";

export default function Page() {
  const [status, setStatus] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  async function handleSave() {
    setIsSaving(true);
    setStatus("Saving changes...");

    await new Promise((resolve) => setTimeout(resolve, 100));

    setStatus("Changes saved.");
    setIsSaving(false);
  }

  return (
    <main>
      <h1>Profile Settings</h1>

      <button onClick={handleSave} disabled={isSaving}>
        Save changes
      </button>

      <p role="status">{status}</p>
    </main>
  );
}
