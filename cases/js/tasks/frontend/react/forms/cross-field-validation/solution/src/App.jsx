import { useState } from "react";

export function App() {
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleSubmit = (event) => {
    event.preventDefault();
    setSuccess("");

    if (password !== confirmation) {
      setError("Passwords do not match.");
      return;
    }

    setError("");
    setSuccess("Account created successfully.");
  };

  const handlePasswordChange = (event) => {
    setPassword(event.target.value);
    setError("");
    setSuccess("");
  };

  const handleConfirmationChange = (event) => {
    setConfirmation(event.target.value);
    setError("");
    setSuccess("");
  };

  return (
    <main>
      <h1>Create Account</h1>

      <form onSubmit={handleSubmit}>
        <div>
          <label htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={handlePasswordChange}
          />
        </div>

        <div>
          <label htmlFor="confirmation">Confirm password</label>
          <input
            id="confirmation"
            type="password"
            value={confirmation}
            onChange={handleConfirmationChange}
          />
        </div>

        <button type="submit">Create account</button>

        {error && <p role="alert">{error}</p>}
        {success && <p role="status">{success}</p>}
      </form>
    </main>
  );
}
