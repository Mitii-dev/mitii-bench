import { useState } from "react";

export function App() {
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");

  const handleSubmit = (event) => {
    event.preventDefault();

    if (!/^\d{10}$/.test(phone)) {
      setError("Enter a valid 10-digit phone number.");
      setStatus("");
      return;
    }

    setError("");
    setStatus("Phone number accepted");
  };

  const handleChange = (event) => {
    setPhone(event.target.value);
    setError("");
    setStatus("");
  };

  return (
    <main>
      <h1>Phone Number Validation</h1>

      <form data-testid="phone-form" onSubmit={handleSubmit}>
        <label htmlFor="phone">Phone Number</label>

        <input
          id="phone"
          data-testid="phone-input"
          type="tel"
          inputMode="numeric"
          value={phone}
          onChange={handleChange}
          placeholder="Enter phone number"
          aria-invalid={Boolean(error)}
          aria-describedby={error ? "phone-error" : undefined}
        />

        {error && (
          <p id="phone-error" data-testid="phone-error" role="alert">
            {error}
          </p>
        )}

        <button data-testid="phone-submit" type="submit">
          Submit
        </button>

        <p data-testid="phone-status" role="status">
          {status}
        </p>
      </form>
    </main>
  );
}
