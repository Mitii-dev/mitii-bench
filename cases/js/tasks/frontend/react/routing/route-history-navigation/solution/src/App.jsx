import { BrowserRouter, Link, Route, Routes } from "react-router-dom";

function Navigation() {
  return (
    <nav>
      <Link to="/">Home</Link>
      {" | "}
      <Link to="/dashboard">Dashboard</Link>
      {" | "}
      <Link to="/settings">Settings</Link>
    </nav>
  );
}

function HomePage() {
  return (
    <main>
      <h1>Home</h1>
      <p>Welcome to the Home page.</p>
    </main>
  );
}

function DashboardPage() {
  return (
    <main>
      <h1>Dashboard</h1>
      <p>Welcome to the Dashboard page.</p>
    </main>
  );
}

function SettingsPage() {
  return (
    <main>
      <h1>Settings</h1>
      <p>Welcome to the Settings page.</p>
    </main>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <Navigation />

      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/settings" element={<SettingsPage />} />
      </Routes>
    </BrowserRouter>
  );
}
