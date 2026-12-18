"use client";

import { useRouter } from "next/navigation";

export default function HomePage() {
  const router = useRouter();

  return (
    <main data-testid="home-page">
      <h1>Home</h1>
      <button
        onClick={() => router.push("/dashboard")}
        data-testid="open-dashboard"
      >
        Open Dashboard
      </button>
    </main>
  );
}
