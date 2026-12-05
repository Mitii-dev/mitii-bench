import { useEffect, useMemo, useState } from "react";

const LEASE_MS = 30_000;
const TICK_MS = 200;

const COLLABORATORS = ["Alice", "Bob", "Charlie"];

const INITIAL_ELEMENTS = [
  { id: "api", label: "API Gateway" },
  { id: "auth", label: "Authentication" },
  { id: "database", label: "Database" },
  { id: "notifications", label: "Notification Service" },
];

const styles = {
  page: {
    minHeight: "100vh",
    padding: "32px",
    background: "#f4f6fb",
    color: "#182235",
    fontFamily: "Arial, sans-serif",
  },
  container: {
    maxWidth: "960px",
    margin: "0 auto",
  },
  header: {
    marginBottom: "24px",
  },
  subtitle: {
    color: "#64748b",
    lineHeight: 1.5,
  },
  panel: {
    padding: "20px",
    marginBottom: "20px",
    background: "#ffffff",
    border: "1px solid #e2e8f0",
    borderRadius: "12px",
  },
  field: {
    display: "grid",
    gap: "8px",
    maxWidth: "280px",
    fontWeight: 600,
  },
  select: {
    padding: "10px 12px",
    border: "1px solid #cbd5e1",
    borderRadius: "8px",
    background: "#ffffff",
    fontSize: "14px",
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
    gap: "14px",
  },
  card: {
    padding: "18px",
    background: "#ffffff",
    border: "1px solid #dbe3ef",
    borderRadius: "12px",
  },
  status: {
    display: "inline-block",
    margin: "8px 0",
    padding: "5px 9px",
    borderRadius: "999px",
    background: "#e8f5ed",
    color: "#17663a",
    fontSize: "12px",
    fontWeight: 700,
  },
  lockedStatus: {
    background: "#fff1df",
    color: "#92500c",
  },
  input: {
    width: "100%",
    boxSizing: "border-box",
    margin: "10px 0",
    padding: "10px",
    border: "1px solid #cbd5e1",
    borderRadius: "8px",
    fontSize: "14px",
  },
  actions: {
    display: "flex",
    flexWrap: "wrap",
    gap: "8px",
    marginTop: "10px",
  },
  button: {
    padding: "9px 12px",
    border: "1px solid #cbd5e1",
    borderRadius: "8px",
    background: "#ffffff",
    color: "#182235",
    cursor: "pointer",
    fontWeight: 600,
  },
  primaryButton: {
    background: "#263f80",
    borderColor: "#263f80",
    color: "#ffffff",
  },
  disabledButton: {
    opacity: 0.5,
    cursor: "not-allowed",
  },
  warning: {
    padding: "12px 14px",
    marginBottom: "16px",
    border: "1px solid #f2c078",
    borderRadius: "8px",
    background: "#fff7e8",
    color: "#854d0e",
  },
  muted: {
    color: "#64748b",
    fontSize: "13px",
  },
};

function getValidLock(lock, currentTime) {
  if (!lock || lock.expiresAt <= currentTime) {
    return null;
  }

  return lock;
}

export function App() {
  const [activeCollaborator, setActiveCollaborator] = useState("Alice");
  const [elements, setElements] = useState(INITIAL_ELEMENTS);
  const [locks, setLocks] = useState({});
  const [drafts, setDrafts] = useState(() =>
    Object.fromEntries(
      INITIAL_ELEMENTS.map((element) => [element.id, element.label]),
    ),
  );
  const [now, setNow] = useState(() => Date.now());
  const [warning, setWarning] = useState("");

  useEffect(() => {
    const timer = window.setInterval(() => {
      const currentTime = Date.now();

      setNow(currentTime);
      setLocks((currentLocks) => {
        const nextLocks = Object.fromEntries(
          Object.entries(currentLocks).filter(
            ([, lock]) => lock.expiresAt > currentTime,
          ),
        );

        return Object.keys(nextLocks).length ===
          Object.keys(currentLocks).length
          ? currentLocks
          : nextLocks;
      });
    }, TICK_MS);

    return () => window.clearInterval(timer);
  }, []);

  const lockSummary = useMemo(() => {
    const validLocks = Object.entries(locks).filter(
      ([, lock]) => lock.expiresAt > now,
    );

    return {
      total: validLocks.length,
      owned: validLocks.filter(([, lock]) => lock.owner === activeCollaborator)
        .length,
    };
  }, [locks, now, activeCollaborator]);

  function getLock(elementId) {
    return getValidLock(locks[elementId], Date.now());
  }

  function acquireLock(element) {
    const currentTime = Date.now();
    const existingLock = getValidLock(locks[element.id], currentTime);

    if (existingLock && existingLock.owner !== activeCollaborator) {
      setWarning(
        `${element.label} is locked by ${existingLock.owner}. ` +
          `${activeCollaborator} cannot edit this element.`,
      );
      return;
    }

    setLocks((currentLocks) => ({
      ...currentLocks,
      [element.id]: {
        owner: activeCollaborator,
        expiresAt: currentTime + LEASE_MS,
      },
    }));

    setWarning("");
  }

  function renewLock(element) {
    const currentTime = Date.now();
    const existingLock = getValidLock(locks[element.id], currentTime);

    if (!existingLock || existingLock.owner !== activeCollaborator) {
      setWarning(
        `Only the current lock owner can renew the lock for ${element.label}.`,
      );
      return;
    }

    setLocks((currentLocks) => ({
      ...currentLocks,
      [element.id]: {
        owner: activeCollaborator,
        expiresAt: currentTime + LEASE_MS,
      },
    }));

    setWarning("");
  }

  function releaseLock(element) {
    const existingLock = getLock(element.id);

    if (!existingLock || existingLock.owner !== activeCollaborator) {
      setWarning(
        `Only the current lock owner can release the lock for ${element.label}.`,
      );
      return;
    }

    setLocks((currentLocks) => {
      const nextLocks = { ...currentLocks };
      delete nextLocks[element.id];
      return nextLocks;
    });

    setWarning("");
  }

  function attemptEdit(element) {
    const existingLock = getLock(element.id);

    if (existingLock && existingLock.owner !== activeCollaborator) {
      setWarning(
        `${element.label} is locked by ${existingLock.owner}. ` +
          `${activeCollaborator} cannot edit this element.`,
      );
      return;
    }

    if (!existingLock) {
      setWarning(
        `${element.label} is unlocked. ${activeCollaborator} must acquire ` +
          "its lock before editing.",
      );
      return;
    }

    setWarning("");
  }

  function saveEdit(element) {
    const existingLock = getLock(element.id);

    if (!existingLock || existingLock.owner !== activeCollaborator) {
      setWarning(
        `${element.label} cannot be saved because ${activeCollaborator} ` +
          "does not hold its active lock.",
      );
      return;
    }

    const nextLabel = drafts[element.id].trim();

    if (!nextLabel) {
      setWarning("Element labels cannot be empty.");
      return;
    }

    setElements((currentElements) =>
      currentElements.map((item) =>
        item.id === element.id ? { ...item, label: nextLabel } : item,
      ),
    );

    setWarning("");
  }

  function updateDraft(elementId, value) {
    setDrafts((currentDrafts) => ({
      ...currentDrafts,
      [elementId]: value,
    }));
  }

  return (
    <main style={styles.page}>
      <div style={styles.container}>
        <header style={styles.header}>
          <h1>Collaborative Diagram Editor</h1>
          <p style={styles.subtitle}>
            Coordinate diagram edits with exclusive, temporary element locks.
          </p>
        </header>

        <section style={styles.panel} aria-label="Collaboration controls">
          <label style={styles.field} htmlFor="active-collaborator">
            Active collaborator
            <select
              id="active-collaborator"
              value={activeCollaborator}
              onChange={(event) => {
                setActiveCollaborator(event.target.value);
                setWarning("");
              }}
              style={styles.select}
            >
              {COLLABORATORS.map((collaborator) => (
                <option key={collaborator} value={collaborator}>
                  {collaborator}
                </option>
              ))}
            </select>
          </label>

          <p style={styles.muted} aria-live="polite">
            Active locks: {lockSummary.total} · Your locks: {lockSummary.owned}
          </p>
        </section>

        {warning && (
          <div style={styles.warning} role="alert">
            <span>{warning}</span>
            <button
              type="button"
              onClick={() => setWarning("")}
              aria-label="Dismiss warning"
              style={{ ...styles.button, marginLeft: "12px" }}
            >
              Dismiss
            </button>
          </div>
        )}

        <section aria-label="Diagram elements" style={styles.grid}>
          {elements.map((element) => {
            const lock = getValidLock(locks[element.id], now);
            const ownsLock = lock?.owner === activeCollaborator;
            const remainingSeconds = lock
              ? Math.max(0, Math.ceil((lock.expiresAt - now) / 1000))
              : 0;

            return (
              <article key={element.id} style={styles.card}>
                <h2>{element.label}</h2>

                <div
                  style={{
                    ...styles.status,
                    ...(lock ? styles.lockedStatus : {}),
                  }}
                  aria-live="polite"
                >
                  {lock ? `Locked by ${lock.owner}` : "Unlocked"}
                </div>

                {lock && (
                  <p style={styles.muted}>
                    Expires in {remainingSeconds} seconds
                  </p>
                )}

                <label
                  style={{ display: "block", fontWeight: 600 }}
                  htmlFor={`label-${element.id}`}
                >
                  Element label
                </label>

                <input
                  id={`label-${element.id}`}
                  aria-label={`Edit ${element.label}`}
                  value={drafts[element.id]}
                  disabled={!ownsLock}
                  onChange={(event) =>
                    updateDraft(element.id, event.target.value)
                  }
                  style={{
                    ...styles.input,
                    ...(!ownsLock ? { background: "#f1f5f9" } : {}),
                  }}
                />

                <div style={styles.actions}>
                  {!lock && (
                    <button
                      type="button"
                      style={{ ...styles.button, ...styles.primaryButton }}
                      onClick={() => acquireLock(element)}
                    >
                      Acquire lock
                    </button>
                  )}

                  {ownsLock && (
                    <>
                      <button
                        type="button"
                        style={{ ...styles.button, ...styles.primaryButton }}
                        onClick={() => saveEdit(element)}
                      >
                        Save changes
                      </button>
                      <button
                        type="button"
                        style={styles.button}
                        onClick={() => renewLock(element)}
                      >
                        Renew lock
                      </button>
                      <button
                        type="button"
                        style={styles.button}
                        onClick={() => releaseLock(element)}
                      >
                        Release lock
                      </button>
                    </>
                  )}

                  {lock && !ownsLock && (
                    <button
                      type="button"
                      style={styles.button}
                      onClick={() => attemptEdit(element)}
                    >
                      Attempt edit
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </section>
      </div>
    </main>
  );
}
