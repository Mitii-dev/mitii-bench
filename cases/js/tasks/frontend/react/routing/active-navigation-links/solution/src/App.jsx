import { BrowserRouter, NavLink, Route, Routes } from "react-router-dom";

const navLinkStyle = ({ isActive }) => ({
  fontWeight: isActive ? "bold" : "normal",
  textDecoration: isActive ? "underline" : "none",
});

function Navigation() {
  return (
    <nav data-testid="main-nav">
      <NavLink to="/" end data-testid="home-link" style={navLinkStyle}>
        Home
      </NavLink>

      {" | "}

      <NavLink
        to="/dashboard"
        data-testid="dashboard-link"
        style={navLinkStyle}
      >
        Dashboard
      </NavLink>
    </nav>
  );
}

function HomePage() {
  return (
    <main data-testid="home-page">
      <h1>Home</h1>
    </main>
  );
}

function DashboardPage() {
  return (
    <main data-testid="dashboard-page">
      <h1>Dashboard</h1>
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
      </Routes>
    </BrowserRouter>
  );
}
