import Link from "next/link";

export default function HomePage() {
  return (
    <main data-testid="home-page">
      <h1>Home</h1>

      <nav aria-label="Documentation navigation">
        <Link href="/docs/getting-started">Getting Started</Link>
        {" | "}
        <Link href="/docs/guides/routing/nested-routes">Nested Routes</Link>
        {" | "}
        <Link href="/docs/api/components">API Components</Link>
      </nav>
    </main>
  );
}
