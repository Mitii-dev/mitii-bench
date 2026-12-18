import Link from "next/link";

export default function NotFound() {
  return (
    <main data-testid="not-found-page">
      <h1>404 - Page Not Found</h1>
      <p>The page you are looking for could not be found.</p>
      <Link href="/" data-testid="home-link">
        Go to Home
      </Link>
    </main>
  );
}
