import Link from "next/link";
import HistoryControls from "./components/HistoryControls";

export const metadata = {
  title: "Route History Navigation",
  description: "Navigation with browser history support",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body
        style={{ margin: 0, fontFamily: "Segoe UI, system-ui, sans-serif" }}
      >
        <header
          style={{ padding: "1rem 1.5rem", borderBottom: "1px solid #ddd" }}
        >
          <strong>BenchApp</strong>

          <nav style={{ display: "flex", gap: "1rem", marginTop: "1rem" }}>
            <Link href="/">Home</Link>
            <Link href="/dashboard">Dashboard</Link>
            <Link href="/settings">Settings</Link>
          </nav>

          <HistoryControls />
        </header>

        {children}
      </body>
    </html>
  );
}
