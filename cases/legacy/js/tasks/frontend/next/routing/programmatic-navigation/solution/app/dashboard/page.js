"use client";

import { useRouter } from "next/navigation";

export default function DashboardPage() {
  const router = useRouter();

  return (
    <main data-testid="dashboard-page">
      <h1>Dashboard</h1>
      <button
        onClick={() => router.push("/confirmation")}
        data-testid="complete-action"
      >
        Complete Action
      </button>
    </main>
  );
}
