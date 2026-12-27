import { useState } from "react";
import { useAuth } from "../auth/AuthContext.jsx";
import { navigate } from "../router.js";

export function LoginPage() {
  const { login } = useAuth();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(null);

  async function onSubmit(event) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      await login(username.trim(), password);
      navigate("/products");
    } catch (err) {
      setError(err.message || "Login failed");
      setPending(false);
    }
  }

  return (
    <section data-testid="login-page" className="login-page">
      <h1>Log in</h1>
      <form data-testid="login-form" onSubmit={onSubmit}>
        <label>
          Username
          <input
            data-testid="login-username"
            autoComplete="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />
        </label>
        <label>
          Password
          <input
            data-testid="login-password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        {error && (
          <p className="error" role="alert" data-testid="login-error">
            {error}
          </p>
        )}
        <button type="submit" data-testid="login-submit" disabled={pending}>
          {pending ? "Logging in…" : "Log in"}
        </button>
      </form>
      <p className="muted">
        Demo account: <code>emilys</code> / <code>emilyspass</code>
      </p>
    </section>
  );
}
