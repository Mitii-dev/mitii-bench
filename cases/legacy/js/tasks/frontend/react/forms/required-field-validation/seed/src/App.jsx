import { useState } from "react";

export function App() {
  const [name, setName] = useState("");
  const [status, setStatus] = useState("");

  const handleSubmit = (event) => {
    event.preventDefault();
    setStatus("Form submitted successfully");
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
          onChange={(event) => setName(event.target.value)}
          placeholder="Enter your name"
        />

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
