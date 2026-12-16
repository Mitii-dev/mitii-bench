import { BrowserRouter, Routes, Route, useNavigate } from "react-router-dom";

function HomePage() {
  const navigate = useNavigate();

  return (
    <main data-testid="home-page">
      <h1>Home</h1>
      <button
        data-testid="open-dashboard"
        onClick={() => navigate("/dashboard")}
      >
        Open Dashboard
      </button>
    </main>
  );
}

function DashboardPage() {
  const navigate = useNavigate();

  return (
    <main data-testid="dashboard-page">
      <h1>Dashboard</h1>
      <button
        data-testid="complete-action"
        onClick={() => navigate("/confirmation")}
      >
        Complete Action
      </button>
    </main>
  );
}

function ConfirmationPage() {
  const navigate = useNavigate();

  return (
    <main data-testid="confirmation-page">
      <h1>Confirmation</h1>
      <p>Your action has been completed.</p>
      <button data-testid="go-back" onClick={() => navigate(-1)}>
        Go Back
      </button>
    </main>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/confirmation" element={<ConfirmationPage />} />
      </Routes>
    </BrowserRouter>
  );
}
