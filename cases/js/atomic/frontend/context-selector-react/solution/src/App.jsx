import React, { useRef, useState } from "react";
import { createContext, useContextSelector } from "use-context-selector";

const DashboardContext = createContext(null);

function DashboardProvider({ children }) {
  const [profileName, setProfileName] = useState("Alex Morgan");
  const [theme, setTheme] = useState("light");
  const [notifications, setNotifications] = useState(3);

  const contextValue = {
    profileName,
    setProfileName,
    theme,
    setTheme,
    notifications,
    setNotifications,
  };

  return (
    <DashboardContext.Provider value={contextValue}>
      {children}
    </DashboardContext.Provider>
  );
}

function useRenderCount() {
  const renderCount = useRef(0);
  renderCount.current += 1;
  return renderCount.current;
}

function ProfileConsumer() {
  const profileName = useContextSelector(
    DashboardContext,
    (value) => value.profileName,
  );

  const setProfileName = useContextSelector(
    DashboardContext,
    (value) => value.setProfileName,
  );

  const renderCount = useRenderCount();

  return (
    <section data-testid="profile-consumer" style={styles.card}>
      <h2>Profile</h2>

      <label htmlFor="profile-input">Display name</label>
      <input
        id="profile-input"
        data-testid="profile-name"
        value={profileName}
        onChange={(event) => setProfileName(event.target.value)}
        style={styles.input}
      />

      <p>
        Current profile: <strong>{profileName}</strong>
      </p>

      <p>
        Render count:{" "}
        <strong data-testid="profile-render-count">{renderCount}</strong>
      </p>
    </section>
  );
}

function ThemeConsumer() {
  const theme = useContextSelector(DashboardContext, (value) => value.theme);

  const setTheme = useContextSelector(
    DashboardContext,
    (value) => value.setTheme,
  );

  const renderCount = useRenderCount();

  function toggleTheme() {
    setTheme((current) => (current === "light" ? "dark" : "light"));
  }

  return (
    <section data-testid="theme-consumer" style={styles.card}>
      <h2>Theme</h2>

      <p>
        Current theme: <strong data-testid="theme-value">{theme}</strong>
      </p>

      <button
        type="button"
        data-testid="theme-toggle"
        onClick={toggleTheme}
        style={styles.button}
      >
        Toggle theme
      </button>

      <p>
        Render count:{" "}
        <strong data-testid="theme-render-count">{renderCount}</strong>
      </p>
    </section>
  );
}

function NotificationsConsumer() {
  const notifications = useContextSelector(
    DashboardContext,
    (value) => value.notifications,
  );

  const setNotifications = useContextSelector(
    DashboardContext,
    (value) => value.setNotifications,
  );

  const renderCount = useRenderCount();

  return (
    <section data-testid="notifications-consumer" style={styles.card}>
      <h2>Notifications</h2>

      <p>
        Notification count:{" "}
        <strong data-testid="notification-count">{notifications}</strong>
      </p>

      <button
        type="button"
        data-testid="notification-increment"
        onClick={() => setNotifications((current) => current + 1)}
        style={styles.button}
      >
        Add notification
      </button>

      <p>
        Render count:{" "}
        <strong data-testid="notifications-render-count">{renderCount}</strong>
      </p>
    </section>
  );
}

export function App() {
  return (
    <DashboardProvider>
      <main style={styles.page}>
        <header style={styles.header}>
          <p style={styles.eyebrow}>React performance</p>
          <h1>Selective Context Subscription</h1>
          <p>
            Update one dashboard section and observe which consumers rerender.
          </p>
        </header>

        <div style={styles.grid}>
          <ProfileConsumer />
          <ThemeConsumer />
          <NotificationsConsumer />
        </div>

        <p style={styles.note}>
          Each section tracks its own render count. Unrelated subscriptions
          should remain unchanged.
        </p>
      </main>
    </DashboardProvider>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    padding: "36px 20px",
    background: "#f1f5f9",
    color: "#0f172a",
    fontFamily: "Inter, system-ui, sans-serif",
  },
  header: {
    maxWidth: "1000px",
    margin: "0 auto 28px",
  },
  eyebrow: {
    color: "#64748b",
    fontSize: "12px",
    fontWeight: 800,
    letterSpacing: "1.4px",
    textTransform: "uppercase",
  },
  grid: {
    maxWidth: "1000px",
    margin: "0 auto",
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
    gap: "18px",
    alignItems: "start",
  },
  card: {
    background: "#ffffff",
    border: "1px solid #e2e8f0",
    borderRadius: "12px",
    padding: "20px",
  },
  input: {
    display: "block",
    width: "100%",
    boxSizing: "border-box",
    marginTop: "8px",
    padding: "10px",
    border: "1px solid #cbd5e1",
    borderRadius: "7px",
    fontSize: "14px",
  },
  button: {
    padding: "10px 14px",
    border: "none",
    borderRadius: "7px",
    background: "#1d4ed8",
    color: "#ffffff",
    cursor: "pointer",
    fontWeight: 600,
  },
  note: {
    maxWidth: "1000px",
    margin: "22px auto 0",
    color: "#64748b",
    fontSize: "13px",
  },
};
