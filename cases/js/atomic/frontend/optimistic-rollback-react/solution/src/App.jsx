import React, { useEffect, useRef, useState } from "react";

const SERVER_DELAY = 250;

const INITIAL_TICKETS = [
  {
    id: 1,
    title: "Update onboarding",
    status: "Open",
    revision: 1,
  },
  {
    id: 2,
    title: "Review audit log",
    status: "In Progress",
    revision: 3,
  },
  {
    id: 3,
    title: "Prepare release",
    status: "Closed",
    revision: 2,
  },
];

const CONFLICT_SNAPSHOTS = {
  1: { status: "In Progress", revision: 4 },
  2: { status: "Open", revision: 5 },
  3: { status: "In Progress", revision: 3 },
};

function getNextStatus(status) {
  return status === "Closed" ? "Open" : "Closed";
}

function simulateServerMutation(ticket, requestedStatus, outcome) {
  if (outcome === "error") {
    return {
      type: "error",
      message: "The server rejected the update. Previous state restored.",
    };
  }

  if (outcome === "conflict") {
    return {
      type: "conflict",
      ticket: {
        ...ticket,
        ...CONFLICT_SNAPSHOTS[ticket.id],
      },
    };
  }

  return {
    type: "success",
    ticket: {
      ...ticket,
      status: requestedStatus,
      revision: ticket.revision + 1,
    },
  };
}

const styles = {
  page: {
    minHeight: "100vh",
    padding: 32,
    fontFamily: "Arial, sans-serif",
    background: "#f3f4f6",
    color: "#172033",
  },
  container: {
    maxWidth: 760,
    margin: "0 auto",
  },
  header: {
    marginBottom: 24,
  },
  panel: {
    padding: 18,
    background: "#ffffff",
    border: "1px solid #e5e7eb",
    borderRadius: 10,
    marginBottom: 20,
  },
  label: {
    display: "block",
    fontWeight: 600,
    marginBottom: 8,
  },
  select: {
    padding: "9px 12px",
    border: "1px solid #9ca3af",
    borderRadius: 6,
    background: "#ffffff",
    fontSize: 14,
  },
  list: {
    display: "grid",
    gap: 12,
    padding: 0,
    listStyle: "none",
  },
  ticket: {
    padding: 18,
    background: "#ffffff",
    border: "1px solid #d1d5db",
    borderRadius: 10,
  },
  ticketHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 12,
    flexWrap: "wrap",
  },
  metadata: {
    display: "flex",
    gap: 14,
    marginTop: 12,
    fontSize: 14,
    color: "#4b5563",
  },
  button: {
    padding: "9px 13px",
    border: "1px solid #172033",
    borderRadius: 6,
    background: "#172033",
    color: "#ffffff",
    cursor: "pointer",
    fontSize: 14,
  },
  disabledButton: {
    opacity: 0.55,
    cursor: "not-allowed",
  },
  pending: {
    marginTop: 12,
    color: "#92400e",
    fontSize: 13,
    fontWeight: 600,
  },
  status: {
    padding: 14,
    background: "#e5e7eb",
    borderRadius: 8,
    fontSize: 14,
  },
};

export function App() {
  const [tickets, setTickets] = useState(() =>
    INITIAL_TICKETS.map((ticket) => ({ ...ticket })),
  );
  const [pendingIds, setPendingIds] = useState([]);
  const [outcome, setOutcome] = useState("success");
  const [message, setMessage] = useState(
    "Ready. Choose an outcome and update a ticket.",
  );

  const pendingRef = useRef(new Set());
  const timersRef = useRef(new Map());

  useEffect(() => {
    return () => {
      for (const timer of timersRef.current.values()) {
        window.clearTimeout(timer);
      }

      timersRef.current.clear();
      pendingRef.current.clear();
    };
  }, []);

  function updatePending(ticketId, isPending) {
    if (isPending) {
      pendingRef.current.add(ticketId);
    } else {
      pendingRef.current.delete(ticketId);
    }

    setPendingIds((current) => {
      if (isPending) {
        return current.includes(ticketId) ? current : [...current, ticketId];
      }

      return current.filter((id) => id !== ticketId);
    });
  }

  function mutateTicket(ticketId) {
    if (pendingRef.current.has(ticketId)) {
      return;
    }

    const currentTicket = tickets.find((ticket) => ticket.id === ticketId);

    if (!currentTicket) {
      return;
    }

    const previousTicket = { ...currentTicket };
    const requestedStatus = getNextStatus(currentTicket.status);
    const selectedOutcome = outcome;

    updatePending(ticketId, true);
    setOutcome("success");

    // Apply the requested change immediately.
    setTickets((current) =>
      current.map((ticket) =>
        ticket.id === ticketId
          ? { ...ticket, status: requestedStatus }
          : ticket,
      ),
    );

    setMessage(`Updating "${currentTicket.title}" optimistically...`);

    const timer = window.setTimeout(() => {
      timersRef.current.delete(ticketId);

      const response = simulateServerMutation(
        previousTicket,
        requestedStatus,
        selectedOutcome,
      );

      if (response.type === "success") {
        setTickets((current) =>
          current.map((ticket) =>
            ticket.id === ticketId ? response.ticket : ticket,
          ),
        );

        setMessage(`"${previousTicket.title}" was saved successfully.`);
      } else if (response.type === "error") {
        setTickets((current) =>
          current.map((ticket) =>
            ticket.id === ticketId ? previousTicket : ticket,
          ),
        );

        setMessage(
          `Error updating "${previousTicket.title}". Previous state restored.`,
        );
      } else {
        setTickets((current) =>
          current.map((ticket) =>
            ticket.id === ticketId ? response.ticket : ticket,
          ),
        );

        setMessage(
          `Conflict for "${previousTicket.title}". Authoritative server state restored.`,
        );
      }

      updatePending(ticketId, false);
    }, SERVER_DELAY);

    timersRef.current.set(ticketId, timer);
  }

  return (
    <main style={styles.page}>
      <div style={styles.container}>
        <header style={styles.header}>
          <h1>Issue Tracker</h1>
          <p>Optimistic updates with server reconciliation and recovery.</p>
        </header>

        <section style={styles.panel}>
          <label htmlFor="mutation-outcome" style={styles.label}>
            Next server response
          </label>

          <select
            id="mutation-outcome"
            data-testid="mutation-outcome"
            value={outcome}
            onChange={(event) => setOutcome(event.target.value)}
            style={styles.select}
          >
            <option value="success">Success</option>
            <option value="error">Error</option>
            <option value="conflict">Conflict</option>
          </select>

          <p style={{ fontSize: 13, color: "#6b7280" }}>
            This selection applies to the next ticket update only.
          </p>
        </section>

        <section aria-labelledby="tickets-heading">
          <h2 id="tickets-heading">Tickets</h2>

          <ul data-testid="ticket-list" style={styles.list}>
            {tickets.map((ticket) => {
              const isPending = pendingIds.includes(ticket.id);
              const nextStatus = getNextStatus(ticket.status);

              return (
                <li
                  key={ticket.id}
                  data-testid={`ticket-card-${ticket.id}`}
                  style={styles.ticket}
                >
                  <div style={styles.ticketHeader}>
                    <div>
                      <h3 style={{ margin: 0 }}>{ticket.title}</h3>

                      <div style={styles.metadata}>
                        <span>
                          Status:{" "}
                          <strong data-testid={`ticket-status-${ticket.id}`}>
                            {ticket.status}
                          </strong>
                        </span>

                        <span>
                          Revision:{" "}
                          <strong data-testid={`ticket-revision-${ticket.id}`}>
                            {ticket.revision}
                          </strong>
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      data-testid={`ticket-action-${ticket.id}`}
                      onClick={() => mutateTicket(ticket.id)}
                      disabled={isPending}
                      style={{
                        ...styles.button,
                        ...(isPending ? styles.disabledButton : {}),
                      }}
                    >
                      {isPending
                        ? "Saving..."
                        : nextStatus === "Closed"
                          ? "Close ticket"
                          : "Reopen ticket"}
                    </button>
                  </div>

                  {isPending && (
                    <div
                      data-testid={`ticket-pending-${ticket.id}`}
                      role="status"
                      style={styles.pending}
                    >
                      Saving optimistic update...
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>

        <section
          data-testid="mutation-status"
          role="status"
          aria-live="polite"
          style={styles.status}
        >
          {message}
        </section>
      </div>
    </main>
  );
}
