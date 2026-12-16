import Link from "next/link";

export default function DashboardLayout({ children }) {
  return (
    <main data-testid="dashboard-layout">
      <h1>Dashboard</h1>

      <nav aria-label="Dashboard navigation">
        <Link href="/dashboard/overview" data-testid="link-overview">
          Overview
        </Link>

        <Link href="/dashboard/activity" data-testid="link-activity">
          Activity
        </Link>
      </nav>

      <section>{children}</section>
    </main>
  );
}
