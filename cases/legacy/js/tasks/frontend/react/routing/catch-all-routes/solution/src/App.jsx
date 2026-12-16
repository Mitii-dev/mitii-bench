import {
  BrowserRouter,
  Link,
  Route,
  Routes,
  useParams,
} from "react-router-dom";

function HomePage() {
  return (
    <main data-testid="home-page">
      <h1>Home</h1>

      <nav aria-label="Documentation navigation">
        <Link to="/docs/getting-started">Getting Started</Link>
        {" | "}
        <Link to="/docs/guides/routing/nested-routes">Nested Routes</Link>
        {" | "}
        <Link to="/docs/api/components">API Components</Link>
      </nav>
    </main>
  );
}

function DocumentationPage() {
  const { "*": routePath = "" } = useParams();

  const segments = routePath.split("/").filter(Boolean);

  return (
    <main data-testid="documentation-page">
      <h1>Documentation</h1>

      <ol data-testid="route-segments">
        {segments.map((segment, index) => (
          <li key={`${segment}-${index}`} data-testid="route-segment">
            {segment}
          </li>
        ))}
      </ol>

      <nav aria-label="Documentation navigation">
        <Link to="/docs/getting-started">Getting Started</Link>
        {" | "}
        <Link to="/docs/guides/routing/nested-routes">Nested Routes</Link>
        {" | "}
        <Link to="/docs/api/components">API Components</Link>
      </nav>
    </main>
  );
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/docs/*" element={<DocumentationPage />} />
    </Routes>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}
