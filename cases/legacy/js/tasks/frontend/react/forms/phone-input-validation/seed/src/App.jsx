import { useState } from "react";

export function App() {
  const [phone, setPhone] = useState("");
  const [status, setStatus] = useState("");

  const handleSubmit = (event) => {
    event.preventDefault();
    setStatus("Phone number accepted");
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
          onChange={(event) => setPhone(event.target.value)}
          placeholder="Enter phone number"
        />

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
