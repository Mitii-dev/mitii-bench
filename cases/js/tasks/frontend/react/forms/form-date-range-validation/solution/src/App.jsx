import { useState } from "react";

export function App() {
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [message, setMessage] = useState("");

  function handleSubmit(event) {
    event.preventDefault();

    if (!startDate || !endDate) {
      setMessage("Both dates are required.");
      return;
    }

    if (endDate < startDate) {
      setMessage("End date must be on or after start date.");
      return;
    }

    setMessage("Date range is valid.");
  }

  return (
    <main>
      <h1>Date Range Form</h1>

      <form onSubmit={handleSubmit}>
        <div>
          <label htmlFor="start-date">Start Date</label>
          <input
            id="start-date"
            type="date"
            value={startDate}
            onChange={(event) => setStartDate(event.target.value)}
            required
          />
        </div>

        <div>
          <label htmlFor="end-date">End Date</label>
          <input
            id="end-date"
            type="date"
            value={endDate}
            onChange={(event) => setEndDate(event.target.value)}
            required
          />
        </div>

        <button type="submit">Validate Dates</button>
      </form>

      {message && <p role="status">{message}</p>}
    </main>
  );
}
