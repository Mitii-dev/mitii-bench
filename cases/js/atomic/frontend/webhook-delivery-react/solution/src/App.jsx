import { useState } from "react";

const initialEvents = [
  {
    id: "evt_1001",
    type: "payment.succeeded",
    createdAt: "2026-12-05 10:30:00",
    status: "delivered",
    signature: "verified",
    payload: {
      id: "evt_1001",
      type: "payment.succeeded",
      data: { paymentId: "pay_501", amount: 149.99 },
    },
    attempts: [
      {
        id: "att_1",
        number: 1,
        status: 200,
        outcome: "success",
        message: "HTTP 200 OK",
        timestamp: "2026-12-05 10:30:02",
      },
    ],
  },
  {
    id: "evt_1002",
    type: "order.created",
    createdAt: "2026-12-05 10:25:00",
    status: "failed",
    signature: "verified",
    payload: {
      id: "evt_1002",
      type: "order.created",
      data: { orderId: "ord_902", total: 89.5 },
    },
    attempts: [
      {
        id: "att_2",
        number: 1,
        status: 500,
        outcome: "failed",
        message: "Internal Server Error",
        timestamp: "2026-12-05 10:25:02",
      },
      {
        id: "att_3",
        number: 2,
        status: 503,
        outcome: "failed",
        message: "Service Unavailable",
        timestamp: "2026-12-05 10:26:02",
      },
    ],
  },
  {
    id: "evt_1003",
    type: "customer.updated",
    createdAt: "2026-12-05 10:15:00",
    status: "failed",
    signature: "invalid",
    payload: {
      id: "evt_1003",
      type: "customer.updated",
      data: { customerId: "cus_301", email: "demo@example.com" },
    },
    attempts: [],
  },
];

const styles = {
  page: {
    minHeight: "100vh",
    background: "#0b1020",
    color: "#e5e7eb",
    padding: 24,
    fontFamily: "Arial, sans-serif",
  },
  panel: {
    background: "#151d30",
    border: "1px solid #28344b",
    borderRadius: 10,
    padding: 18,
  },
  muted: { color: "#94a3b8", fontSize: 13 },
  button: {
    padding: "9px 14px",
    borderRadius: 6,
    border: "1px solid #475569",
    background: "#24334d",
    color: "#fff",
    cursor: "pointer",
  },
};

function Badge({ children, status }) {
  const colors = {
    delivered: "#166534",
    failed: "#991b1b",
    verified: "#166534",
    invalid: "#991b1b",
    success: "#166534",
    pending: "#854d0e",
  };

  return (
    <span
      style={{
        background: colors[status] || "#334155",
        padding: "4px 8px",
        borderRadius: 12,
        fontSize: 12,
      }}
    >
      {children}
    </span>
  );
}

export function App() {
  const [events, setEvents] = useState(initialEvents);
  const [selectedId, setSelectedId] = useState("evt_1002");
  const [processing, setProcessing] = useState(false);
  const [feedback, setFeedback] = useState("");

  const selected = events.find((event) => event.id === selectedId);

  function runAction(action) {
    if (!selected || processing) return;

    if (action === "retry" && selected.status !== "failed") return;

    setProcessing(true);
    setFeedback("");

    // Deterministic local mock of an asynchronous delivery operation.
    setTimeout(() => {
      setEvents((current) =>
        current.map((event) => {
          if (event.id !== selectedId) return event;

          const number = event.attempts.length + 1;
          const attempt = {
            id: `att_${event.id}_${number}`,
            number,
            status: 200,
            outcome: "success",
            message:
              action === "retry"
                ? "Retry delivered successfully"
                : "Payload replay delivered successfully",
            timestamp: new Date().toISOString(),
          };

          return {
            ...event,
            status: "delivered",
            attempts: [...event.attempts, attempt],
          };
        }),
      );

      setFeedback(
        action === "retry"
          ? "Delivery retry completed successfully."
          : "Payload replay completed successfully.",
      );
      setProcessing(false);
    }, 150);
  }

  if (!selected) {
    return (
      <main style={styles.page}>
        <h1>Webhook Delivery Inspector</h1>
        <p>No webhook event selected.</p>
      </main>
    );
  }

  return (
    <main data-testid="webhook-delivery-inspector" style={styles.page}>
      <header style={{ marginBottom: 24 }}>
        <h1>Webhook Delivery Inspector</h1>
        <p style={styles.muted}>
          Inspect events, delivery attempts, and signature verification.
        </p>
      </header>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "minmax(230px, 1fr) 2fr",
          gap: 18,
        }}
      >
        <section style={styles.panel}>
          <h2>Webhook Events</h2>

          <div data-testid="webhook-event-list">
            {events.map((event) => (
              <button
                key={event.id}
                data-testid="webhook-event"
                onClick={() => {
                  setSelectedId(event.id);
                  setFeedback("");
                }}
                aria-pressed={selectedId === event.id}
                style={{
                  display: "block",
                  width: "100%",
                  textAlign: "left",
                  padding: 12,
                  marginBottom: 8,
                  borderRadius: 7,
                  border:
                    selectedId === event.id
                      ? "1px solid #60a5fa"
                      : "1px solid #334155",
                  background: selectedId === event.id ? "#233653" : "#111a2b",
                  color: "white",
                  cursor: "pointer",
                }}
              >
                <strong>{event.type}</strong>
                <p style={styles.muted}>{event.id}</p>
                <Badge status={event.status}>{event.status}</Badge>
                <p style={styles.muted}>{event.attempts.length} attempts</p>
              </button>
            ))}
          </div>
        </section>

        <section style={styles.panel}>
          <h2>Event Details</h2>

          <p>
            <strong>Event ID:</strong> {selected.id}
          </p>
          <p>
            <strong>Event Type:</strong> {selected.type}
          </p>
          <p>
            <strong>Created:</strong> {selected.createdAt}
          </p>
          <p>
            <strong>Delivery Status:</strong>{" "}
            <Badge status={selected.status}>{selected.status}</Badge>
          </p>

          <div data-testid="signature-status">
            <strong>Signature Status:</strong>{" "}
            <Badge status={selected.signature}>{selected.signature}</Badge>
          </div>

          <div
            style={{
              display: "flex",
              gap: 10,
              margin: "20px 0",
              flexWrap: "wrap",
            }}
          >
            <button
              data-testid="retry-delivery"
              style={{
                ...styles.button,
                opacity: selected.status !== "failed" || processing ? 0.5 : 1,
              }}
              disabled={selected.status !== "failed" || processing}
              onClick={() => runAction("retry")}
            >
              {processing ? "Processing..." : "Retry Delivery"}
            </button>

            <button
              data-testid="replay-payload"
              style={{
                ...styles.button,
                opacity: processing ? 0.5 : 1,
              }}
              disabled={processing}
              onClick={() => runAction("replay")}
            >
              {processing ? "Processing..." : "Replay Payload"}
            </button>
          </div>

          <p data-testid="action-feedback" role="status" aria-live="polite">
            {feedback}
          </p>

          <h3>Delivery Attempts</h3>

          <div data-testid="delivery-attempts">
            {selected.attempts.length === 0 ? (
              <p style={styles.muted}>No delivery attempts available.</p>
            ) : (
              selected.attempts.map((attempt) => (
                <article
                  key={attempt.id}
                  data-testid="delivery-attempt"
                  style={{
                    border: "1px solid #334155",
                    borderRadius: 7,
                    padding: 12,
                    marginBottom: 10,
                  }}
                >
                  <strong>Attempt #{attempt.number}</strong>
                  <p>HTTP Status: {attempt.status}</p>
                  <p>Outcome: {attempt.outcome}</p>
                  <p>Response: {attempt.message}</p>
                  <p style={styles.muted}>{attempt.timestamp}</p>
                </article>
              ))
            )}
          </div>

          <h3>Original Payload</h3>
          <pre
            data-testid="webhook-payload"
            style={{
              background: "#080d18",
              padding: 14,
              borderRadius: 7,
              overflowX: "auto",
              fontSize: 12,
            }}
          >
            {JSON.stringify(selected.payload, null, 2)}
          </pre>
        </section>
      </div>
    </main>
  );
}
