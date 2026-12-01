import React, { useEffect, useRef, useState } from "react";

const POLICY_VERSION = "3.2";
const GRACE_PERIOD_DAYS = 30;

const INITIAL_CONSENT = {
  essential: true,
  analytics: false,
  marketing: false,
  personalization: true,
};

const CATEGORIES = [
  {
    id: "essential",
    name: "Essential",
    description:
      "Required for authentication, security, and core functionality.",
    required: true,
  },
  {
    id: "analytics",
    name: "Analytics",
    description: "Helps us understand usage and improve our services.",
  },
  {
    id: "marketing",
    name: "Marketing",
    description: "Allows personalized promotional communications.",
  },
  {
    id: "personalization",
    name: "Personalization",
    description: "Allows us to customize your experience.",
  },
];

const styles = {
  page: {
    minHeight: "100vh",
    background: "#f4f6fa",
    color: "#202b3c",
    fontFamily: "Inter, Arial, sans-serif",
    padding: "36px 20px",
  },
  container: {
    maxWidth: 960,
    margin: "0 auto",
  },
  card: {
    background: "#fff",
    border: "1px solid #e4e8ef",
    borderRadius: 12,
    padding: 24,
    marginBottom: 20,
  },
  heading: {
    fontSize: 21,
    margin: "0 0 8px",
  },
  muted: {
    color: "#697586",
    fontSize: 14,
    lineHeight: 1.6,
  },
  button: {
    border: 0,
    borderRadius: 7,
    padding: "11px 17px",
    background: "#3159c9",
    color: "#fff",
    fontWeight: 600,
    cursor: "pointer",
  },
  secondary: {
    border: "1px solid #d8dee8",
    borderRadius: 7,
    padding: "10px 15px",
    background: "#fff",
    color: "#344054",
    fontWeight: 600,
    cursor: "pointer",
  },
  danger: {
    border: 0,
    borderRadius: 7,
    padding: "11px 17px",
    background: "#c03945",
    color: "#fff",
    fontWeight: 600,
    cursor: "pointer",
  },
  badge: {
    display: "inline-block",
    borderRadius: 20,
    padding: "4px 10px",
    background: "#eef2f7",
    fontSize: 12,
    fontWeight: 600,
  },
  row: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 16,
    flexWrap: "wrap",
  },
};

function formatDate(value) {
  return new Date(value).toLocaleString();
}

function formatDateOnly(value) {
  return new Date(value).toLocaleDateString();
}

function createId(prefix, sequence) {
  return `${prefix}-${String(sequence).padStart(5, "0")}`;
}

function getStatusColor(status) {
  const colors = {
    Processing: "#b7791f",
    Ready: "#16804a",
    Failed: "#c03945",
    Pending: "#3159c9",
    Scheduled: "#3159c9",
    Cancelled: "#697586",
    Completed: "#16804a",
  };

  return colors[status] || "#697586";
}

export function App() {
  const [savedConsent, setSavedConsent] = useState(INITIAL_CONSENT);
  const consentSequence = useRef(1);
  const [draftConsent, setDraftConsent] = useState(INITIAL_CONSENT);
  const [savedVersion, setSavedVersion] = useState("3.1");
  const [consentHistory, setConsentHistory] = useState([
    {
      id: `CONSENT-${String(consentSequence.current++).padStart(5, "0")}`,
      version: "3.1",
      date: new Date().toISOString(),
      preferences: INITIAL_CONSENT,
      action: "Initial preferences",
    },
  ]);

  const [exports, setExports] = useState([]);
  const [deletion, setDeletion] = useState(null);
  const [showDeletionDialog, setShowDeletionDialog] = useState(false);
  const [remainingTime, setRemainingTime] = useState("");
  const [feedback, setFeedback] = useState("");

  const sequence = useRef(1);
  const timers = useRef(new Map());

  const hasUnsavedChanges = CATEGORIES.some(
    (category) => draftConsent[category.id] !== savedConsent[category.id],
  );

  useEffect(() => {
    if (!deletion || deletion.status !== "Scheduled") {
      setRemainingTime("");
      return undefined;
    }

    const updateRemainingTime = () => {
      const difference =
        new Date(deletion.scheduledDate).getTime() - Date.now();

      if (difference <= 0) {
        setRemainingTime("Grace period expired");
        return;
      }

      const days = Math.ceil(difference / (1000 * 60 * 60 * 24));
      setRemainingTime(`${days} days remaining`);
    };

    updateRemainingTime();
    const interval = setInterval(updateRemainingTime, 60000);

    return () => clearInterval(interval);
  }, [deletion]);

  useEffect(() => {
    return () => {
      timers.current.forEach((timer) => clearTimeout(timer));
      timers.current.clear();
    };
  }, []);

  function updateConsent(category, checked) {
    if (category === "essential") return;

    setDraftConsent((previous) => ({
      ...previous,
      [category]: checked,
    }));

    setFeedback("");
  }

  function savePreferences() {
    if (!hasUnsavedChanges) return;

    const now = new Date().toISOString();
    const id = createId("CONSENT", sequence.current++);

    setSavedConsent({ ...draftConsent, essential: true });
    setDraftConsent({ ...draftConsent, essential: true });
    setSavedVersion(POLICY_VERSION);

    setConsentHistory((previous) => [
      {
        id,
        version: POLICY_VERSION,
        date: now,
        preferences: { ...draftConsent, essential: true },
        action: "Preferences updated",
      },
      ...previous,
    ]);

    setFeedback("Your privacy preferences have been saved.");
  }

  function requestExport() {
    const activeRequest = exports.some((item) => item.status === "Processing");

    if (activeRequest) return;

    const id = createId("EXPORT", sequence.current++);
    const createdAt = new Date().toISOString();

    const request = {
      id,
      type: "Data Export",
      createdAt,
      status: "Processing",
      completedAt: null,
    };

    setExports((previous) => [request, ...previous]);
    setFeedback("Your data export request has been submitted.");

    const timer = setTimeout(() => {
      setExports((previous) =>
        previous.map((item) =>
          item.id === id
            ? {
                ...item,
                status: "Ready",
                completedAt: new Date().toISOString(),
              }
            : item,
        ),
      );

      timers.current.delete(id);
    }, 2000);

    timers.current.set(id, timer);
  }

  function retryExport() {
    const failed = exports.find((item) => item.status === "Failed");

    if (!failed) return;

    const id = createId("EXPORT", sequence.current++);
    const request = {
      id,
      type: "Data Export",
      createdAt: new Date().toISOString(),
      status: "Processing",
      completedAt: null,
    };

    setExports((previous) => [request, ...previous]);

    const timer = setTimeout(() => {
      setExports((previous) =>
        previous.map((item) =>
          item.id === id
            ? {
                ...item,
                status: "Ready",
                completedAt: new Date().toISOString(),
              }
            : item,
        ),
      );

      timers.current.delete(id);
    }, 2000);

    timers.current.set(id, timer);
  }

  function confirmDeletion() {
    if (deletion?.status === "Scheduled") return;

    const now = new Date();
    const scheduledDate = new Date(
      now.getTime() + GRACE_PERIOD_DAYS * 24 * 60 * 60 * 1000,
    );

    const request = {
      id: createId("DELETE", sequence.current++),
      type: "Account Deletion",
      createdAt: now.toISOString(),
      scheduledDate: scheduledDate.toISOString(),
      status: "Scheduled",
    };

    setDeletion(request);
    setShowDeletionDialog(false);
    setFeedback("Your account deletion request has been scheduled.");
  }

  function cancelDeletion() {
    if (!deletion || deletion.status !== "Scheduled") return;

    setDeletion((previous) => ({
      ...previous,
      status: "Cancelled",
      cancelledAt: new Date().toISOString(),
    }));

    setFeedback("Your account deletion request has been cancelled.");
  }

  const allRequests = [...exports, ...(deletion ? [deletion] : [])].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );

  return (
    <main style={styles.page}>
      <div style={styles.container} data-testid="privacy-consent-center">
        <header style={{ marginBottom: 28 }}>
          <p style={{ color: "#3159c9", fontWeight: 700, fontSize: 13 }}>
            ACCOUNT SETTINGS / PRIVACY
          </p>

          <h1 style={{ fontSize: 32, margin: "8px 0" }}>
            Privacy & Consent Center
          </h1>

          <p style={styles.muted}>
            Manage your personal information, consent preferences, and privacy
            requests in one place.
          </p>
        </header>

        {feedback && (
          <div
            role="status"
            style={{
              ...styles.card,
              padding: 14,
              color: "#16804a",
              marginBottom: 16,
            }}
          >
            {feedback}
          </div>
        )}

        <section style={styles.card}>
          <div style={styles.row}>
            <div>
              <h2 style={styles.heading}>Consent preferences</h2>
              <p style={styles.muted}>
                Choose how your information may be used.
              </p>
            </div>

            <span style={styles.badge}>Policy v{POLICY_VERSION}</span>
          </div>

          <div data-testid="consent-categories" style={{ marginTop: 20 }}>
            {CATEGORIES.map((category) => (
              <div
                key={category.id}
                style={{
                  ...styles.row,
                  padding: "17px 0",
                  borderBottom: "1px solid #edf0f4",
                }}
              >
                <div style={{ flex: 1 }}>
                  <strong>{category.name}</strong>

                  <p style={{ ...styles.muted, margin: "5px 0 0" }}>
                    {category.description}
                  </p>
                </div>

                <label
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    fontSize: 13,
                  }}
                >
                  <input
                    type="checkbox"
                    aria-label={`${category.name} consent`}
                    checked={Boolean(draftConsent[category.id])}
                    disabled={Boolean(category.required)}
                    onChange={(event) =>
                      updateConsent(category.id, event.target.checked)
                    }
                  />

                  {category.required ? "Always enabled" : "Enabled"}
                </label>
              </div>
            ))}
          </div>

          <div style={{ ...styles.row, marginTop: 20 }}>
            <div>
              <p style={styles.muted}>Saved policy version: v{savedVersion}</p>

              <span
                role="status"
                style={{
                  color: hasUnsavedChanges ? "#b7791f" : "#16804a",
                  fontSize: 13,
                  fontWeight: 600,
                }}
              >
                {hasUnsavedChanges ? "Unsaved changes" : "All changes saved"}
              </span>
            </div>

            <button
              type="button"
              style={{
                ...styles.button,
                opacity: hasUnsavedChanges ? 1 : 0.5,
              }}
              disabled={!hasUnsavedChanges}
              onClick={savePreferences}
            >
              Save preferences
            </button>
          </div>
        </section>

        <section style={styles.card}>
          <h2 style={styles.heading}>Consent history</h2>

          <p style={styles.muted}>
            Review previous consent decisions and policy versions.
          </p>

          {consentHistory.map((entry) => (
            <div
              key={entry.id}
              style={{
                padding: "14px 0",
                borderBottom: "1px solid #edf0f4",
              }}
            >
              <div style={styles.row}>
                <strong>{entry.action}</strong>
                <span style={styles.badge}>v{entry.version}</span>
              </div>

              <p style={styles.muted}>{formatDate(entry.date)}</p>

              <p style={styles.muted}>
                Analytics: {entry.preferences.analytics ? "On" : "Off"}
                {" · "}
                Marketing: {entry.preferences.marketing ? "On" : "Off"}
                {" · "}
                Personalization:{" "}
                {entry.preferences.personalization ? "On" : "Off"}
              </p>
            </div>
          ))}
        </section>

        <section style={styles.card}>
          <div style={styles.row}>
            <div>
              <h2 style={styles.heading}>Export your personal data</h2>

              <p style={styles.muted}>
                Request a copy of the personal information associated with your
                account.
              </p>
            </div>

            <button
              type="button"
              data-testid="export-request"
              style={styles.button}
              disabled={exports.some((item) => item.status === "Processing")}
              onClick={requestExport}
            >
              Request data export
            </button>
          </div>

          {exports.length === 0 ? (
            <p style={{ ...styles.muted, marginTop: 20 }}>
              You have not submitted any data export requests.
            </p>
          ) : (
            exports.map((item) => (
              <div
                key={item.id}
                style={{
                  ...styles.row,
                  borderTop: "1px solid #edf0f4",
                  padding: "15px 0",
                  marginTop: 15,
                }}
              >
                <div>
                  <strong>{item.id}</strong>
                  <p style={styles.muted}>
                    Requested {formatDate(item.createdAt)}
                  </p>
                </div>

                <div style={{ textAlign: "right" }}>
                  <span
                    style={{
                      ...styles.badge,
                      color: getStatusColor(item.status),
                    }}
                  >
                    {item.status}
                  </span>

                  {item.status === "Ready" && (
                    <div>
                      <button
                        type="button"
                        style={{
                          ...styles.secondary,
                          marginTop: 8,
                        }}
                        onClick={() =>
                          setFeedback(
                            `Export ${item.id} is ready for download.`,
                          )
                        }
                      >
                        Download data
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))
          )}

          {exports.some((item) => item.status === "Failed") && (
            <button
              type="button"
              style={styles.secondary}
              onClick={retryExport}
            >
              Retry failed export
            </button>
          )}
        </section>

        <section style={styles.card} data-testid="deletion-section">
          <h2 style={styles.heading}>Delete your account</h2>

          <p style={styles.muted}>
            Account deletion is permanent after the grace period. You can cancel
            the request before the scheduled deletion date.
          </p>

          {deletion?.status === "Scheduled" ? (
            <div style={{ marginTop: 18 }}>
              <span
                style={{
                  ...styles.badge,
                  color: getStatusColor("Scheduled"),
                }}
              >
                Deletion scheduled
              </span>

              <p style={{ marginTop: 14 }}>
                Request ID: <strong>{deletion.id}</strong>
              </p>

              <p style={styles.muted}>
                Scheduled deletion: {formatDateOnly(deletion.scheduledDate)}
              </p>

              <p style={{ fontWeight: 700, color: "#b7791f" }}>
                {remainingTime}
              </p>

              <button
                type="button"
                style={styles.secondary}
                onClick={cancelDeletion}
              >
                Cancel deletion request
              </button>
            </div>
          ) : (
            <button
              type="button"
              style={{ ...styles.danger, marginTop: 16 }}
              onClick={() => setShowDeletionDialog(true)}
            >
              Delete my account
            </button>
          )}

          {deletion?.status === "Cancelled" && (
            <p role="status" style={{ color: "#16804a" }}>
              Your deletion request was cancelled. Your account remains active.
            </p>
          )}
        </section>

        {showDeletionDialog && (
          <div
            role="presentation"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) {
                setShowDeletionDialog(false);
              }
            }}
            style={{
              position: "fixed",
              inset: 0,
              background: "rgba(15, 23, 42, 0.55)",
              display: "grid",
              placeItems: "center",
              padding: 20,
              zIndex: 10,
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="deletion-title"
              style={{
                ...styles.card,
                width: "100%",
                maxWidth: 440,
                boxSizing: "border-box",
              }}
            >
              <h2 id="deletion-title" style={styles.heading}>
                Confirm account deletion
              </h2>

              <p style={styles.muted}>
                Your account will be scheduled for deletion in 30 days. You can
                cancel the request during this grace period. After that,
                deletion cannot be reversed.
              </p>

              <div style={{ ...styles.row, marginTop: 24 }}>
                <button
                  type="button"
                  style={styles.secondary}
                  onClick={() => setShowDeletionDialog(false)}
                >
                  Keep my account
                </button>

                <button
                  type="button"
                  style={styles.danger}
                  onClick={confirmDeletion}
                >
                  Confirm deletion
                </button>
              </div>
            </div>
          </div>
        )}

        <section style={styles.card} data-testid="request-history">
          <h2 style={styles.heading}>Privacy request history</h2>

          <p style={styles.muted}>
            Track the status of your submitted privacy requests.
          </p>

          {allRequests.length === 0 ? (
            <p style={styles.muted}>No privacy requests have been submitted.</p>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table
                style={{
                  width: "100%",
                  borderCollapse: "collapse",
                  textAlign: "left",
                  fontSize: 13,
                  marginTop: 16,
                }}
              >
                <thead>
                  <tr>
                    {["Request", "Type", "Created", "Status"].map((heading) => (
                      <th
                        key={heading}
                        style={{
                          padding: 12,
                          borderBottom: "1px solid #e4e8ef",
                        }}
                      >
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody>
                  {allRequests.map((item) => (
                    <tr key={item.id}>
                      <td style={{ padding: 12 }}>{item.id}</td>
                      <td style={{ padding: 12 }}>{item.type}</td>
                      <td style={{ padding: 12 }}>
                        {formatDateOnly(item.createdAt)}
                      </td>
                      <td style={{ padding: 12 }}>
                        <span
                          style={{
                            ...styles.badge,
                            color: getStatusColor(item.status),
                          }}
                        >
                          {item.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

export default App;
