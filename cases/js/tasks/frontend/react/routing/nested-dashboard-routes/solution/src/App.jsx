import {
  BrowserRouter,
  Navigate,
  NavLink,
  Outlet,
  Route,
  Routes,
} from "react-router-dom";

function DashboardLayout() {
  return (
    <main data-testid="dashboard-layout">
      <h1>Dashboard</h1>

      <nav>
        <NavLink to="/dashboard/overview" data-testid="link-overview">
          Overview
        </NavLink>

        <NavLink to="/dashboard/activity" data-testid="link-activity">
          Activity
        </NavLink>
      </nav>

      <section>
        <Outlet />
      </section>
    </main>
  );
}

function DashboardOverview() {
  return (
    <div data-testid="dashboard-overview">
      <h2>Dashboard Overview</h2>
      <p>Welcome to your dashboard overview.</p>
    </div>
  );
}

function DashboardActivity() {
  return (
    <div data-testid="dashboard-activity">
      <h2>Dashboard Activity</h2>
      <p>View your recent dashboard activity.</p>
    </div>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/dashboard" element={<DashboardLayout />}>
          <Route index element={<Navigate to="overview" replace />} />
          <Route path="overview" element={<DashboardOverview />} />
          <Route path="activity" element={<DashboardActivity />} />
        </Route>

        <Route
          path="*"
          element={<Navigate to="/dashboard/overview" replace />}
        />
      </Routes>
    </BrowserRouter>
  );
}
