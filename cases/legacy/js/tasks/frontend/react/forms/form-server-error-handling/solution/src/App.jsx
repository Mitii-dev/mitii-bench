import { useRef, useState } from "react";

function submitMessage(attempt) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (attempt === 1) {
        reject(new Error("Something went wrong. Please try again."));
      } else {
        resolve();
      }
    }, 300);
  });
}

export function App() {
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState("idle");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const attempts = useRef(0);

  async function handleSubmit(event) {
    event.preventDefault();

    if (isSubmitting) return;

    attempts.current += 1;
    setIsSubmitting(true);
    setStatus("idle");

    try {
      await submitMessage(attempts.current);
      setStatus("success");
    } catch {
      setStatus("error");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main>
      <h1>Message Form</h1>

      <form onSubmit={handleSubmit}>
        <div>
          <label htmlFor="message">Message</label>
          <textarea
            id="message"
            value={message}
            onChange={(event) => {
              setMessage(event.target.value);
              setStatus("idle");
            }}
          />
        </div>

        <button type="submit" disabled={isSubmitting}>
          Submit
        </button>
      </form>

      {status === "error" && (
        <p role="alert">Something went wrong. Please try again.</p>
      )}

      {status === "success" && <p role="status">Submission successful</p>}
    </main>
  );
}
