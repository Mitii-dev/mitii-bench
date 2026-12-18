import { useRef, useState } from "react";

const TAKEN_EMAIL = "taken@example.com";

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function checkEmailAvailability(email) {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve(email.toLowerCase() !== TAKEN_EMAIL);
    }, 300);
  });
}

export function App() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState("");
  const requestId = useRef(0);

  function handleEmailChange(event) {
    requestId.current += 1;
    setEmail(event.target.value);
    setStatus("");
  }

  async function handleBlur() {
    const value = email.trim();

    if (!value || !isValidEmail(value)) {
      setStatus("");
      return;
    }

    const currentRequest = ++requestId.current;
    setStatus("Checking email...");

    const available = await checkEmailAvailability(value);

    if (requestId.current !== currentRequest) return;

    setStatus(available ? "Email is available" : "Email is already taken");
  }

  return (
    <main>
      <h1>Email Availability</h1>

      <div>
        <label htmlFor="email">Email</label>
        <input
          id="email"
          type="email"
          value={email}
          onChange={handleEmailChange}
          onBlur={handleBlur}
        />
      </div>

      {status && (
        <p role="status" aria-live="polite">
          {status}
        </p>
      )}
    </main>
  );
}
