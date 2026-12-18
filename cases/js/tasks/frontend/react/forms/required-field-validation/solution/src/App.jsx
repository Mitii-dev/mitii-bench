import { useState } from "react";

export function App() {
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");

  const handleSubmit = (event) => {
    event.preventDefault();

    if (!name.trim()) {
      setError("Name is required.");
      setStatus("");
      return;
    }

    setError("");
    setStatus("Form submitted successfully");
  };

  const handleChange = (event) => {
    setName(event.target.value);
    setError("");
    setStatus("");
  };

  return (
    <main>
      <h1>Registration Form</h1>

      <form data-testid="name-form" onSubmit={handleSubmit}>
        <label htmlFor="name">Name</label>

        <input
          id="name"
          data-testid="name-input"
          type="text"
          value={name}
          onChange={handleChange}
          placeholder="Enter your name"
          aria-invalid={Boolean(error)}
          aria-describedby={error ? "name-error" : undefined}
        />

        {error && (
          <p id="name-error" data-testid="name-error" role="alert">
            {error}
          </p>
        )}

        <button data-testid="name-submit" type="submit">
          Submit
        </button>

        <p data-testid="name-status" role="status">
          {status}
        </p>
      </form>
    </main>
  );
}
