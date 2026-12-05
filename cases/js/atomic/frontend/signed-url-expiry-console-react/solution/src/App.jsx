import React, { useMemo, useState } from "react";

const HOUR = 60 * 60 * 1000;

export function generateMockLinks(count, now = Date.now()) {
  const size = Number(count);
  const timestamp = Number(now);

  if (!Number.isInteger(size) || size < 1 || size > 50) {
    throw new RangeError("Link count must be an integer between 1 and 50.");
  }

  if (!Number.isFinite(timestamp)) {
    throw new TypeError("Generation time must be a valid timestamp.");
  }

  return Array.from({ length: size }, (_, index) => {
    const id = `link-${String(index + 1).padStart(3, "0")}`;
    const scenario = index % 4;

    let notBefore;
    let expiresAt;

    if (scenario === 0) {
      notBefore = timestamp - 3 * HOUR;
      expiresAt = timestamp - HOUR;
    } else if (scenario === 1) {
      notBefore = timestamp + HOUR;
      expiresAt = timestamp + 5 * HOUR;
    } else if (scenario === 2) {
      notBefore = timestamp - HOUR;
      expiresAt = timestamp + HOUR;
    } else {
      notBefore = timestamp - 2 * HOUR;
      expiresAt = timestamp + 24 * HOUR;
    }

    return {
      id,
      url: `https://mock-storage.example.com/signed/${id}?token=mock-${index + 1}`,
      resource: `document-${String(index + 1).padStart(2, "0")}.pdf`,
      createdAt: new Date(timestamp - 4 * HOUR).toISOString(),
      notBefore: new Date(notBefore).toISOString(),
      expiresAt: new Date(expiresAt).toISOString(),
      revoked: false,
    };
  });
}

export function inspectLinkExpiry(link, now = Date.now()) {
  const timestamp = Number(now);
  const notBefore = Date.parse(link?.notBefore);
  const expiresAt = Date.parse(link?.expiresAt);

  if (
    !Number.isFinite(timestamp) ||
    !Number.isFinite(notBefore) ||
    !Number.isFinite(expiresAt) ||
    expiresAt <= notBefore
  ) {
    throw new TypeError("Link timestamps must define a valid access window.");
  }

  const isRevoked = Boolean(link.revoked);
  const isExpired = timestamp >= expiresAt;

  let status;

  if (isRevoked) {
    status = "REVOKED";
  } else if (timestamp < notBefore) {
    status = "NOT_YET_VALID";
  } else if (isExpired) {
    status = "EXPIRED";
  } else {
    status = "ACTIVE";
  }

  return {
    status,
    remainingMs:
      status === "ACTIVE" || status === "NOT_YET_VALID"
        ? Math.max(0, expiresAt - timestamp)
        : 0,
    isExpired,
    isRevoked,
  };
}

export function validateLinkAccess(link, now = Date.now()) {
  const inspection = inspectLinkExpiry(link, now);

  const reasons = {
    REVOKED: "Access denied: this link has been revoked.",
    NOT_YET_VALID: "Access denied: the link is not active yet.",
    EXPIRED: "Access denied: the link has expired.",
    ACTIVE: "Access allowed: the link is within its access window.",
  };

  return {
    allowed: inspection.status === "ACTIVE",
    reason: reasons[inspection.status],
    status: inspection.status,
  };
}

function toLocalDateTimeValue(timestamp) {
  const date = new Date(timestamp);
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 16);
}

function formatDate(value) {
  return new Date(value).toLocaleString();
}

function formatRemaining(milliseconds) {
  if (milliseconds <= 0) return "0";

  const totalMinutes = Math.floor(milliseconds / 60000);
  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor((totalMinutes % 1440) / 60);
  const minutes = totalMinutes % 60;

  if (days) return `${days}d ${hours}h`;
  if (hours) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}

const statusLabels = {
  ACTIVE: "Active",
  NOT_YET_VALID: "Not yet valid",
  EXPIRED: "Expired",
  REVOKED: "Revoked",
};

const statusColors = {
  ACTIVE: "#15803d",
  NOT_YET_VALID: "#a16207",
  EXPIRED: "#b91c1c",
  REVOKED: "#6b7280",
};

export function App() {
  const initialNow = Date.now();
  const [count, setCount] = useState("8");
  const [nowValue, setNowValue] = useState(toLocalDateTimeValue(initialNow));
  const [links, setLinks] = useState(() => generateMockLinks(8, initialNow));
  const [error, setError] = useState("");
  const [validation, setValidation] = useState(null);

  const currentTime = new Date(nowValue).getTime();

  const validCurrentTime = Number.isFinite(currentTime);

  const inspectedLinks = useMemo(() => {
    if (!validCurrentTime) return [];

    return links.map((link) => ({
      ...link,
      inspection: inspectLinkExpiry(link, currentTime),
    }));
  }, [links, currentTime, validCurrentTime]);

  const summary = useMemo(() => {
    const totals = {
      total: links.length,
      active: 0,
      notYetValid: 0,
      expired: 0,
      revoked: 0,
    };

    inspectedLinks.forEach(({ inspection }) => {
      if (inspection.status === "ACTIVE") totals.active += 1;
      if (inspection.status === "NOT_YET_VALID") totals.notYetValid += 1;
      if (inspection.status === "EXPIRED") totals.expired += 1;
      if (inspection.status === "REVOKED") totals.revoked += 1;
    });

    return totals;
  }, [links.length, inspectedLinks]);

  function handleGenerate() {
    try {
      if (!validCurrentTime) {
        throw new TypeError("Choose a valid current time.");
      }

      const generated = generateMockLinks(Number(count), currentTime);
      setLinks(generated);
      setValidation(null);
      setError("");
    } catch (generationError) {
      setError(generationError.message);
    }
  }

  function handleRevoke(linkId) {
    setLinks((current) =>
      current.map((link) =>
        link.id === linkId && !link.revoked ? { ...link, revoked: true } : link,
      ),
    );
    setValidation(null);
    setError("");
  }

  function handleValidate(link) {
    try {
      if (!validCurrentTime) {
        throw new TypeError("Choose a valid current time.");
      }

      setValidation({
        linkId: link.id,
        ...validateLinkAccess(link, currentTime),
      });
      setError("");
    } catch (validationError) {
      setError(validationError.message);
    }
  }

  return (
    <main style={styles.page} data-testid="signed-url-lifecycle-console">
      <div style={styles.container}>
        <header style={styles.header}>
          <div>
            <p style={styles.eyebrow}>ACCESS MANAGEMENT</p>
            <h1 style={styles.heading}>Signed URL Lifecycle</h1>
            <p style={styles.subtitle}>
              Generate, inspect, and validate temporary resource links.
            </p>
          </div>
          <span style={styles.mockBadge}>MOCK ENVIRONMENT</span>
        </header>

        <section style={styles.panel}>
          <h2 style={styles.sectionTitle}>Generate signed links</h2>

          <div style={styles.controls}>
            <label style={styles.field}>
              <span>Number of links</span>
              <input
                data-testid="link-count"
                type="number"
                min="1"
                max="50"
                value={count}
                onChange={(event) => setCount(event.target.value)}
                style={styles.input}
              />
            </label>

            <label style={styles.field}>
              <span>Inspection time</span>
              <input
                data-testid="current-time"
                type="datetime-local"
                value={nowValue}
                onChange={(event) => {
                  setNowValue(event.target.value);
                  setValidation(null);
                }}
                style={styles.input}
              />
            </label>

            <button
              data-testid="generate-links"
              type="button"
              onClick={handleGenerate}
              style={styles.primaryButton}
            >
              Generate links
            </button>
          </div>

          {error && (
            <p role="alert" style={styles.error}>
              {error}
            </p>
          )}
        </section>

        <section style={styles.panel} data-testid="lifecycle-summary">
          <div style={styles.sectionHeader}>
            <h2 style={styles.sectionTitle}>Lifecycle overview</h2>
            <span style={styles.muted}>Based on inspection time</span>
          </div>

          <div style={styles.summaryGrid}>
            <SummaryCard
              label="Total links"
              value={summary.total}
              testId="total-links"
            />
            <SummaryCard
              label="Active"
              value={summary.active}
              testId="active-links"
              color={statusColors.ACTIVE}
            />
            <SummaryCard
              label="Not yet valid"
              value={summary.notYetValid}
              testId="not-yet-valid-links"
              color={statusColors.NOT_YET_VALID}
            />
            <SummaryCard
              label="Expired"
              value={summary.expired}
              testId="expired-links"
              color={statusColors.EXPIRED}
            />
            <SummaryCard
              label="Revoked"
              value={summary.revoked}
              testId="revoked-links"
              color={statusColors.REVOKED}
            />
          </div>
        </section>

        {validation && (
          <section
            style={{
              ...styles.validationPanel,
              borderColor: validation.allowed ? "#86efac" : "#fca5a5",
            }}
            data-testid="access-validation-result"
            aria-live="polite"
          >
            <div>
              <strong>Access validation · {validation.linkId}</strong>
              <p style={styles.validationMessage}>{validation.reason}</p>
            </div>
            <span
              style={{
                ...styles.status,
                color: validation.allowed
                  ? statusColors.ACTIVE
                  : statusColors.EXPIRED,
              }}
            >
              {validation.allowed ? "ALLOWED" : "DENIED"}
            </span>
          </section>
        )}

        <section style={styles.panel}>
          <div style={styles.sectionHeader}>
            <h2 style={styles.sectionTitle}>Signed link records</h2>
            <span style={styles.muted}>{links.length} records</span>
          </div>

          <div data-testid="signed-url-list" style={styles.list}>
            {inspectedLinks.map((link) => (
              <article
                key={link.id}
                data-testid={`signed-url-row-${link.id}`}
                style={styles.linkCard}
              >
                <div style={styles.linkTop}>
                  <div>
                    <h3 style={styles.resource}>{link.resource}</h3>
                    <p style={styles.linkId}>{link.id}</p>
                  </div>
                  <span
                    data-testid={`link-status-${link.id}`}
                    style={{
                      ...styles.status,
                      color: statusColors[link.inspection.status],
                      background: `${statusColors[link.inspection.status]}14`,
                    }}
                  >
                    {statusLabels[link.inspection.status]}
                  </span>
                </div>

                <p style={styles.url}>{link.url}</p>

                <div style={styles.metadata}>
                  <Metadata
                    label="Created"
                    value={formatDate(link.createdAt)}
                  />
                  <Metadata
                    label="Valid from"
                    value={formatDate(link.notBefore)}
                  />
                  <Metadata
                    label="Expires"
                    value={formatDate(link.expiresAt)}
                  />
                  <Metadata
                    label="Time remaining"
                    value={formatRemaining(link.inspection.remainingMs)}
                  />
                </div>

                <div style={styles.actions}>
                  <button
                    type="button"
                    data-testid={`validate-link-${link.id}`}
                    onClick={() => handleValidate(link)}
                    style={styles.secondaryButton}
                  >
                    Validate access
                  </button>
                  <button
                    type="button"
                    data-testid={`revoke-link-${link.id}`}
                    onClick={() => handleRevoke(link.id)}
                    disabled={link.revoked}
                    style={{
                      ...styles.revokeButton,
                      ...(link.revoked ? styles.disabledButton : {}),
                    }}
                  >
                    {link.revoked ? "Revoked" : "Revoke link"}
                  </button>
                </div>
              </article>
            ))}

            {links.length === 0 && (
              <p style={styles.empty}>
                No signed links. Generate links to begin.
              </p>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}

function SummaryCard({ label, value, testId, color = "#111827" }) {
  return (
    <div style={styles.summaryCard}>
      <span style={styles.summaryLabel}>{label}</span>
      <strong data-testid={testId} style={{ ...styles.summaryValue, color }}>
        {value}
      </strong>
    </div>
  );
}

function Metadata({ label, value }) {
  return (
    <div style={styles.metadataItem}>
      <span style={styles.metadataLabel}>{label}</span>
      <span style={styles.metadataValue}>{value}</span>
    </div>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    background: "#f3f5f9",
    color: "#172033",
    padding: "36px 20px",
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif",
  },
  container: { maxWidth: 1080, margin: "0 auto" },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 16,
    flexWrap: "wrap",
    marginBottom: 28,
  },
  eyebrow: {
    color: "#64748b",
    fontSize: 11,
    fontWeight: 800,
    letterSpacing: 2,
    margin: "0 0 8px",
  },
  heading: { fontSize: 30, margin: 0, letterSpacing: -1 },
  subtitle: { color: "#64748b", margin: "8px 0 0", fontSize: 14 },
  mockBadge: {
    fontSize: 10,
    fontWeight: 800,
    letterSpacing: 1,
    padding: "8px 12px",
    borderRadius: 20,
    color: "#475569",
    background: "#e2e8f0",
  },
  panel: {
    background: "#fff",
    border: "1px solid #e5eaf1",
    borderRadius: 14,
    padding: 22,
    marginBottom: 18,
    boxShadow: "0 4px 16px rgba(15, 23, 42, 0.03)",
  },
  sectionHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
    flexWrap: "wrap",
    marginBottom: 16,
  },
  sectionTitle: { fontSize: 16, margin: 0, fontWeight: 750 },
  muted: { color: "#94a3b8", fontSize: 12 },
  controls: {
    display: "grid",
    gridTemplateColumns: "minmax(120px, 0.7fr) minmax(220px, 1.2fr) auto",
    gap: 14,
    alignItems: "end",
  },
  field: {
    display: "flex",
    flexDirection: "column",
    gap: 7,
    fontSize: 12,
    fontWeight: 650,
    color: "#475569",
  },
  input: {
    width: "100%",
    boxSizing: "border-box",
    border: "1px solid #cbd5e1",
    borderRadius: 8,
    padding: "10px 11px",
    fontSize: 13,
    color: "#172033",
    background: "#fff",
  },
  primaryButton: {
    border: 0,
    borderRadius: 8,
    padding: "11px 16px",
    background: "#253c70",
    color: "#fff",
    fontWeight: 700,
    cursor: "pointer",
    minHeight: 40,
  },
  error: { color: "#b91c1c", fontSize: 13, margin: "12px 0 0" },
  summaryGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))",
    gap: 10,
  },
  summaryCard: {
    padding: 14,
    border: "1px solid #e8edf4",
    borderRadius: 10,
    display: "flex",
    flexDirection: "column",
    gap: 8,
  },
  summaryLabel: { color: "#64748b", fontSize: 11, fontWeight: 650 },
  summaryValue: { fontSize: 25, lineHeight: 1.1 },
  validationPanel: {
    border: "1px solid",
    borderRadius: 12,
    padding: 16,
    marginBottom: 18,
    background: "#fff",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 14,
  },
  validationMessage: { color: "#475569", fontSize: 13, margin: "6px 0 0" },
  status: {
    display: "inline-block",
    whiteSpace: "nowrap",
    fontSize: 10,
    fontWeight: 800,
    letterSpacing: 0.5,
    padding: "6px 9px",
    borderRadius: 20,
  },
  list: { display: "grid", gap: 12 },
  linkCard: {
    border: "1px solid #e8edf4",
    borderRadius: 11,
    padding: 16,
    minWidth: 0,
  },
  linkTop: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  resource: { margin: 0, fontSize: 14, fontWeight: 750 },
  linkId: { color: "#94a3b8", fontSize: 11, margin: "4px 0 0" },
  url: {
    color: "#475569",
    fontSize: 11,
    overflowWrap: "anywhere",
    background: "#f8fafc",
    padding: 9,
    borderRadius: 6,
    margin: "14px 0",
  },
  metadata: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
    gap: 12,
  },
  metadataItem: { display: "flex", flexDirection: "column", gap: 4 },
  metadataLabel: {
    color: "#94a3b8",
    textTransform: "uppercase",
    fontSize: 9,
    fontWeight: 800,
    letterSpacing: 0.6,
  },
  metadataValue: { color: "#475569", fontSize: 11 },
  actions: {
    display: "flex",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 16,
    paddingTop: 13,
    borderTop: "1px solid #eef2f7",
  },
  secondaryButton: {
    border: "1px solid #cbd5e1",
    background: "#fff",
    color: "#334155",
    borderRadius: 7,
    padding: "8px 12px",
    fontSize: 11,
    fontWeight: 700,
    cursor: "pointer",
  },
  revokeButton: {
    border: "1px solid #fecaca",
    background: "#fff7f7",
    color: "#b91c1c",
    borderRadius: 7,
    padding: "8px 12px",
    fontSize: 11,
    fontWeight: 700,
    cursor: "pointer",
  },
  disabledButton: {
    color: "#94a3b8",
    borderColor: "#e2e8f0",
    background: "#f8fafc",
    cursor: "not-allowed",
  },
  empty: { color: "#94a3b8", textAlign: "center", padding: 24, fontSize: 13 },
};
