"use client";

import { useRouter } from "next/navigation";

export default function ConfirmationPage() {
  const router = useRouter();

  return (
    <main data-testid="confirmation-page">
      <h1>Confirmation</h1>
      <p>Your action has been completed.</p>
      <button onClick={() => router.back()} data-testid="go-back">
        Go Back
      </button>
    </main>
  );
}
