"use client";

import { useRouter } from "next/navigation";

export default function HistoryControls() {
  const router = useRouter();

  return (
    <div>
      <button data-testid="history-back" onClick={() => router.back()}>
        Back
      </button>

      <button data-testid="history-forward" onClick={() => router.forward()}>
        Forward
      </button>
    </div>
  );
}
