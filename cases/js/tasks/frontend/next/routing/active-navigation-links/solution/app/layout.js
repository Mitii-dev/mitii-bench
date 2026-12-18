import Navigation from "./components/Navigation";

export const metadata = {
  title: "Active Navigation Links",
  description: "Navigation with active route highlighting",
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
          <Navigation />
        </header>

        {children}
      </body>
    </html>
  );
}
