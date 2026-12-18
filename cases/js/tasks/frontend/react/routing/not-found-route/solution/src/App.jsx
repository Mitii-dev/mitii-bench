export function App() {
  const isHomePage = window.location.pathname === "/";

  if (!isHomePage) {
    return (
      <main data-testid="not-found-page">
        <h1>404 - Page Not Found</h1>
        <p>The page you are looking for could not be found.</p>
        <a href="/" data-testid="home-link">
          Go to Home
        </a>
      </main>
    );
  }

  return (
    <main data-testid="home-page">
      <h1>Home</h1>
      <p>Welcome to the home page.</p>
    </main>
  );
}
