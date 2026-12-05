import { useCallback, useEffect, useState } from "react";

const SESSION_KEY = "authPortalSession";
const RECOVERY_KEY = "authPortalUsedRecoveryCodes";
const LOGOUT_KEY = "authPortalLogout";
const SESSION_DURATION = 5 * 60 * 1000;

const DEMO_EMAIL = "demo@example.com";
const DEMO_PASSWORD = "SecurePass123!";
const DEMO_MFA_CODE = "123456";
const DEMO_RECOVERY_CODE = "RECOVER-2026-ALPHA";

function readStorage(key, fallback = null) {
  try {
    const value = localStorage.getItem(key);
    return value === null ? fallback : JSON.parse(value);
  } catch {
    return fallback;
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

function removeStorage(key) {
  try {
    localStorage.removeItem(key);
  } catch {
    // The application remains usable without storage.
  }
}

function getValidSession() {
  const session = readStorage(SESSION_KEY);

  if (
    !session ||
    typeof session.email !== "string" ||
    typeof session.expiresAt !== "number" ||
    session.expiresAt <= Date.now()
  ) {
    removeStorage(SESSION_KEY);
    return null;
  }

  return session;
}

function formatTime(milliseconds) {
  const seconds = Math.max(0, Math.ceil(milliseconds / 1000));
  const minutes = Math.floor(seconds / 60);
  return `${minutes}:${String(seconds % 60).padStart(2, "0")}`;
}

const panelStyle = {
  width: "100%",
  maxWidth: 440,
  margin: "40px auto",
  padding: 28,
  background: "#fff",
  border: "1px solid #e4e8ef",
  borderRadius: 14,
  boxShadow: "0 12px 35px rgba(24, 39, 75, 0.07)",
  boxSizing: "border-box",
};

const inputStyle = {
  width: "100%",
  padding: "11px 12px",
  border: "1px solid #cbd3df",
  borderRadius: 8,
  boxSizing: "border-box",
  fontSize: 14,
};

const buttonStyle = {
  padding: "11px 15px",
  border: 0,
  borderRadius: 8,
  background: "#3157d5",
  color: "#fff",
  fontWeight: 600,
  cursor: "pointer",
};

const secondaryButtonStyle = {
  ...buttonStyle,
  background: "#edf1f8",
  color: "#26344c",
};

function ErrorMessage({ children, testId }) {
  return (
    <p
      data-testid={testId}
      role="alert"
      style={{
        color: "#b42318",
        background: "#fff1f0",
        borderRadius: 7,
        padding: 10,
        fontSize: 13,
      }}
    >
      {children}
    </p>
  );
}

export function App() {
  const [session, setSession] = useState(getValidSession);
  const [stage, setStage] = useState(() =>
    getValidSession() ? "app" : "signin",
  );
  const [view, setView] = useState("dashboard");

  const [email, setEmail] = useState(DEMO_EMAIL);
  const [password, setPassword] = useState("");
  const [mfaCode, setMfaCode] = useState("");
  const [recoveryCode, setRecoveryCode] = useState("");

  const [signinError, setSigninError] = useState("");
  const [mfaError, setMfaError] = useState("");
  const [passkeyError, setPasskeyError] = useState("");
  const [recoveryError, setRecoveryError] = useState("");

  const [loading, setLoading] = useState(false);
  const [useRecovery, setUseRecovery] = useState(false);
  const [simulatePasskeyFailure, setSimulatePasskeyFailure] = useState(false);
  const [expired, setExpired] = useState(false);
  const [remaining, setRemaining] = useState(0);

  const usedRecoveryCodes = readStorage(RECOVERY_KEY, []);

  const clearErrors = useCallback(() => {
    setSigninError("");
    setMfaError("");
    setPasskeyError("");
    setRecoveryError("");
  }, []);

  const logout = useCallback(
    (showExpired = false) => {
      removeStorage(SESSION_KEY);

      try {
        localStorage.setItem(LOGOUT_KEY, String(Date.now()));
      } catch {
        // Cross-tab synchronization is unavailable without storage.
      }

      setSession(null);
      setStage("signin");
      setView("dashboard");
      setPassword("");
      setMfaCode("");
      setRecoveryCode("");
      setExpired(showExpired);
      setLoading(false);
      setUseRecovery(false);
      clearErrors();
    },
    [clearErrors],
  );

  const startSession = useCallback(
    (method) => {
      const nextSession = {
        email: DEMO_EMAIL,
        method,
        expiresAt: Date.now() + SESSION_DURATION,
      };

      writeStorage(SESSION_KEY, nextSession);

      setSession(nextSession);
      setStage("app");
      setView("dashboard");
      setPassword("");
      setMfaCode("");
      setRecoveryCode("");
      setExpired(false);
      setLoading(false);
      setUseRecovery(false);
      clearErrors();
    },
    [clearErrors],
  );

  // Synchronize logout events from other tabs.
  useEffect(() => {
    function handleStorage(event) {
      if (
        (event.key === SESSION_KEY && event.newValue === null) ||
        event.key === LOGOUT_KEY
      ) {
        setSession(null);
        setStage("signin");
        setView("dashboard");
        setPassword("");
        setExpired(false);
        setLoading(false);
        clearErrors();
      }

      if (event.key === SESSION_KEY && event.newValue) {
        const nextSession = getValidSession();
        if (nextSession) {
          setSession(nextSession);
          setStage("app");
          setExpired(false);
        }
      }
    }

    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, [clearErrors]);

  // Refresh session countdown and enforce expiration.
  useEffect(() => {
    if (stage !== "app" || !session) return undefined;

    const updateSession = () => {
      const timeLeft = session.expiresAt - Date.now();

      if (timeLeft <= 0) {
        logout(true);
        return;
      }

      setRemaining(timeLeft);
    };

    updateSession();
    const timer = window.setInterval(updateSession, 1000);

    return () => window.clearInterval(timer);
  }, [stage, session, logout]);

  function handleSignIn(event) {
    event.preventDefault();
    if (loading) return;

    clearErrors();

    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail || !password) {
      setSigninError("Enter your email and password.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setSigninError("Enter a valid email address.");
      return;
    }

    setLoading(true);

    if (normalizedEmail !== DEMO_EMAIL || password !== DEMO_PASSWORD) {
      setSigninError("Invalid email or password. Please try again.");
      setLoading(false);
      return;
    }

    setStage("mfa");
    setLoading(false);
    setPassword("");
    setExpired(false);
  }

  function handleMfa(event) {
    event.preventDefault();
    if (loading) return;

    setMfaError("");

    if (!mfaCode.trim()) {
      setMfaError("Enter your verification code.");
      return;
    }

    if (mfaCode.trim() !== DEMO_MFA_CODE) {
      setMfaError("Invalid verification code. Please try again.");
      return;
    }

    setLoading(true);
    startSession("mfa");
  }

  function handlePasskey() {
    if (loading) return;

    setPasskeyError("");
    clearErrors();

    if (simulatePasskeyFailure) {
      setPasskeyError("Passkey authentication failed. Please retry.");
      return;
    }

    setLoading(true);
    startSession("passkey");
  }

  function handleRecovery(event) {
    event.preventDefault();
    if (loading) return;

    setRecoveryError("");

    if (!recoveryCode.trim()) {
      setRecoveryError("Enter your recovery code.");
      return;
    }

    const usedCodes = readStorage(RECOVERY_KEY, []);

    if (
      !Array.isArray(usedCodes) ||
      recoveryCode.trim() !== DEMO_RECOVERY_CODE ||
      usedCodes.includes(DEMO_RECOVERY_CODE)
    ) {
      setRecoveryError(
        "Invalid or already used recovery code. Please try again.",
      );
      return;
    }

    writeStorage(RECOVERY_KEY, [...usedCodes, DEMO_RECOVERY_CODE]);
    setLoading(true);
    startSession("recovery");
  }

  function returnToSignIn() {
    clearErrors();
    setStage("signin");
    setUseRecovery(false);
    setMfaCode("");
    setRecoveryCode("");
    setPassword("");
  }

  function openProtectedView(nextView) {
    const currentSession = getValidSession();

    if (!session || !currentSession) {
      logout();
      return;
    }

    setView(nextView);
  }

  return (
    <main
      data-testid="authentication-portal"
      style={{
        minHeight: "100vh",
        padding: 24,
        boxSizing: "border-box",
        background: "#f3f5f9",
        color: "#202b3c",
        fontFamily: "Inter, system-ui, sans-serif",
      }}
    >
      <div style={{ maxWidth: 1080, margin: "0 auto" }}>
        <header style={{ marginBottom: 24 }}>
          <p
            style={{
              color: "#3157d5",
              fontSize: 12,
              fontWeight: 700,
              letterSpacing: 1.5,
            }}
          >
            SECURE ACCESS
          </p>
          <h1 style={{ margin: "5px 0", fontSize: 28 }}>
            Authentication Portal
          </h1>
          <p style={{ color: "#68758a", fontSize: 14 }}>
            Sign in securely and manage your account session.
          </p>
        </header>

        {stage === "signin" && (
          <section style={panelStyle}>
            <h2 style={{ marginTop: 0 }}>Welcome back</h2>
            <p style={{ color: "#68758a", fontSize: 14 }}>
              Sign in to continue to your secure workspace.
            </p>

            {expired && (
              <div
                data-testid="session-expired"
                role="status"
                style={{
                  padding: 12,
                  marginBottom: 16,
                  background: "#fff4e5",
                  color: "#8a4b08",
                  borderRadius: 8,
                }}
              >
                Your session has expired. Please sign in again.
              </div>
            )}

            <form data-testid="signin-form" onSubmit={handleSignIn}>
              <label style={{ display: "block", marginBottom: 15 }}>
                <span style={{ display: "block", marginBottom: 6 }}>
                  Email address
                </span>
                <input
                  data-testid="email-input"
                  aria-label="Email address"
                  type="email"
                  autoComplete="username"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    setSigninError("");
                  }}
                  style={inputStyle}
                />
              </label>

              <label style={{ display: "block", marginBottom: 15 }}>
                <span style={{ display: "block", marginBottom: 6 }}>
                  Password
                </span>
                <input
                  data-testid="password-input"
                  aria-label="Password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value);
                    setSigninError("");
                  }}
                  style={inputStyle}
                />
              </label>

              {signinError && (
                <ErrorMessage testId="signin-error">{signinError}</ErrorMessage>
              )}

              <button
                data-testid="signin-submit"
                type="submit"
                disabled={loading}
                style={{ ...buttonStyle, width: "100%" }}
              >
                {loading ? "Signing in..." : "Sign in"}
              </button>
            </form>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                margin: "20px 0",
                color: "#8791a2",
                fontSize: 12,
              }}
            >
              <span style={{ flex: 1, height: 1, background: "#e4e8ef" }} />
              OR
              <span style={{ flex: 1, height: 1, background: "#e4e8ef" }} />
            </div>

            <label
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                fontSize: 13,
                marginBottom: 12,
              }}
            >
              <input
                type="checkbox"
                checked={simulatePasskeyFailure}
                onChange={(event) =>
                  setSimulatePasskeyFailure(event.target.checked)
                }
              />
              Simulate passkey failure
            </label>

            <button
              data-testid="passkey-signin"
              type="button"
              disabled={loading}
              onClick={handlePasskey}
              style={{ ...secondaryButtonStyle, width: "100%" }}
            >
              Sign in with passkey
            </button>

            {passkeyError && (
              <ErrorMessage testId="signin-error">{passkeyError}</ErrorMessage>
            )}

            {passkeyError && (
              <button
                data-testid="retry-signin"
                type="button"
                onClick={() => {
                  setPasskeyError("");
                  setSimulatePasskeyFailure(false);
                }}
                style={{ ...secondaryButtonStyle, width: "100%", marginTop: 8 }}
              >
                Retry passkey sign-in
              </button>
            )}

            <p style={{ fontSize: 12, color: "#68758a", marginTop: 18 }}>
              Demo: {DEMO_EMAIL} / {DEMO_PASSWORD}
            </p>
          </section>
        )}

        {stage === "mfa" && (
          <section data-testid="mfa-challenge" style={panelStyle}>
            <h2 style={{ marginTop: 0 }}>
              {useRecovery ? "Account recovery" : "Verify your identity"}
            </h2>

            <p style={{ color: "#68758a", fontSize: 14 }}>
              {useRecovery
                ? "Enter your one-time recovery code."
                : "Enter the verification code sent to your registered device."}
            </p>

            {useRecovery ? (
              <form onSubmit={handleRecovery}>
                <label style={{ display: "block", marginBottom: 15 }}>
                  <span style={{ display: "block", marginBottom: 6 }}>
                    Recovery code
                  </span>
                  <input
                    data-testid="recovery-code"
                    aria-label="Recovery code"
                    value={recoveryCode}
                    onChange={(event) => {
                      setRecoveryCode(event.target.value);
                      setRecoveryError("");
                    }}
                    style={inputStyle}
                  />
                </label>

                {recoveryError && (
                  <ErrorMessage testId="mfa-error">
                    {recoveryError}
                  </ErrorMessage>
                )}

                <button
                  data-testid="recovery-submit"
                  type="submit"
                  disabled={loading}
                  style={{ ...buttonStyle, width: "100%" }}
                >
                  Verify recovery code
                </button>
              </form>
            ) : (
              <form onSubmit={handleMfa}>
                <label style={{ display: "block", marginBottom: 15 }}>
                  <span style={{ display: "block", marginBottom: 6 }}>
                    Verification code
                  </span>
                  <input
                    data-testid="mfa-code"
                    aria-label="Verification code"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    value={mfaCode}
                    onChange={(event) => {
                      setMfaCode(event.target.value);
                      setMfaError("");
                    }}
                    style={inputStyle}
                  />
                </label>

                {mfaError && (
                  <ErrorMessage testId="mfa-error">{mfaError}</ErrorMessage>
                )}

                <button
                  data-testid="mfa-submit"
                  type="submit"
                  disabled={loading}
                  style={{ ...buttonStyle, width: "100%" }}
                >
                  Verify and continue
                </button>
              </form>
            )}

            <button
              data-testid="recovery-toggle"
              type="button"
              onClick={() => {
                setUseRecovery((current) => !current);
                setMfaCode("");
                setRecoveryCode("");
                setMfaError("");
                setRecoveryError("");
              }}
              style={{
                ...secondaryButtonStyle,
                width: "100%",
                marginTop: 12,
              }}
            >
              {useRecovery
                ? "Use verification code instead"
                : "Use a recovery code"}
            </button>

            <button
              type="button"
              onClick={returnToSignIn}
              style={{
                ...secondaryButtonStyle,
                width: "100%",
                marginTop: 8,
              }}
            >
              Back to sign in
            </button>

            <p style={{ color: "#68758a", fontSize: 12, marginTop: 18 }}>
              Demo MFA code: {DEMO_MFA_CODE}
            </p>
          </section>
        )}

        {stage === "app" && session && (
          <section style={{ display: "grid", gap: 18 }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: 12,
                padding: 18,
                background: "#fff",
                border: "1px solid #e4e8ef",
                borderRadius: 12,
              }}
            >
              <div>
                <strong>{session.email}</strong>
                <p
                  data-testid="session-status"
                  style={{ margin: "5px 0 0", color: "#36815b", fontSize: 13 }}
                >
                  Active session · Expires in {formatTime(remaining)}
                </p>
              </div>

              <button
                data-testid="logout-button"
                type="button"
                onClick={() => logout(false)}
                style={secondaryButtonStyle}
              >
                Sign out
              </button>
            </div>

            <nav
              aria-label="Protected navigation"
              style={{ display: "flex", gap: 10, flexWrap: "wrap" }}
            >
              <button
                type="button"
                onClick={() => openProtectedView("dashboard")}
                style={
                  view === "dashboard" ? buttonStyle : secondaryButtonStyle
                }
              >
                Dashboard
              </button>
              <button
                type="button"
                onClick={() => openProtectedView("account")}
                style={view === "account" ? buttonStyle : secondaryButtonStyle}
              >
                Account
              </button>
            </nav>

            {view === "dashboard" && (
              <div
                data-testid="protected-dashboard"
                style={{
                  ...panelStyle,
                  maxWidth: "none",
                  margin: 0,
                }}
              >
                <h2>Dashboard</h2>
                <p>
                  You are viewing protected dashboard content. Your
                  authenticated session is active.
                </p>
                <p style={{ color: "#68758a", fontSize: 13 }}>
                  Authentication method: {session.method}
                </p>
              </div>
            )}

            {view === "account" && (
              <div
                data-testid="protected-account"
                style={{
                  ...panelStyle,
                  maxWidth: "none",
                  margin: 0,
                }}
              >
                <h2>Account</h2>
                <p>Account details are available to authenticated users.</p>
                <p>
                  <strong>Email:</strong> {session.email}
                </p>
                <p>
                  <strong>Authentication:</strong> {session.method}
                </p>
              </div>
            )}

            <button
              data-testid="session-logout"
              type="button"
              onClick={() => logout(false)}
              style={{
                ...secondaryButtonStyle,
                justifySelf: "start",
              }}
            >
              End session
            </button>
          </section>
        )}
      </div>
    </main>
  );
}

export default App;
