import { useRef, useState } from "react";

export function App() {
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const submittingRef = useRef(false);

  function handleSubmit(event) {
    event.preventDefault();

    if (submittingRef.current) return;

    submittingRef.current = true;
    setIsSubmitting(true);
    setSubmitted(false);

    setTimeout(() => {
      submittingRef.current = false;
      setIsSubmitting(false);
      setSubmitted(true);
    }, 800);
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
              setSubmitted(false);
            }}
          />
        </div>

        <button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Submitting..." : "Submit"}
        </button>
      </form>

      {submitted && <p role="status">Submission complete</p>}
    </main>
  );
}
