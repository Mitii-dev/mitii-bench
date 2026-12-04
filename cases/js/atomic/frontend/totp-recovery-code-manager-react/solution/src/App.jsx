import { useCallback, useEffect, useRef, useState } from "react";

const API = "/api/totp/recovery-codes";

const styles = {
  page: {
    minHeight: "100vh",
    padding: "40px 20px",
    background: "#f4f6fa",
    color: "#172033",
    fontFamily: "Arial, sans-serif",
  },
  container: {
    maxWidth: 760,
    margin: "0 auto",
  },
  panel: {
    background: "#fff",
    border: "1px solid #e1e6ef",
    borderRadius: 14,
    padding: 24,
    marginBottom: 18,
    boxShadow: "0 4px 16px rgba(20, 35, 60, 0.04)",
  },
  heading: {
    margin: "0 0 8px",
    fontSize: 28,
  },
  muted: {
    color: "#647089",
    lineHeight: 1.55,
  },
  stats: {
    display: "grid",
    gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
    gap: 12,
    marginTop: 20,
  },
  stat: {
    background: "#f6f8fc",
    borderRadius: 10,
    padding: 16,
  },
  statValue: {
    display: "block",
    fontSize: 25,
    fontWeight: 700,
    marginTop: 6,
  },
  actions: {
    display: "flex",
    flexWrap: "wrap",
    gap: 10,
    marginTop: 20,
  },
  button: {
    border: 0,
    borderRadius: 8,
    padding: "11px 16px",
    fontSize: 14,
    fontWeight: 600,
    cursor: "pointer",
  },
  primary: {
    background: "#244fbd",
    color: "#fff",
  },
  secondary: {
    background: "#e9eef8",
    color: "#244fbd",
  },
  danger: {
    background: "#a83242",
    color: "#fff",
  },
  disabled: {
    opacity: 0.55,
    cursor: "not-allowed",
  },
  message: {
    borderRadius: 8,
    padding: 12,
    marginTop: 14,
    lineHeight: 1.5,
  },
  error: {
    background: "#fff0f0",
    color: "#9c2431",
    border: "1px solid #f2c8cc",
  },
  success: {
    background: "#edf9f1",
    color: "#216b3a",
    border: "1px solid #c5e8d0",
  },
  codeList: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
    gap: 10,
    margin: "16px 0",
  },
  code: {
    background: "#f5f7fb",
    border: "1px solid #dce3ef",
    borderRadius: 8,
    padding: 13,
    fontFamily: "monospace",
    fontSize: 15,
    letterSpacing: 1,
    overflowWrap: "anywhere",
  },
  row: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
    padding: "13px 0",
    borderBottom: "1px solid #edf0f5",
  },
  status: {
    fontSize: 12,
    fontWeight: 700,
    padding: "5px 9px",
    borderRadius: 20,
    whiteSpace: "nowrap",
  },
  available: {
    color: "#216b3a",
    background: "#e8f7ed",
  },
  used: {
    color: "#7a5360",
    background: "#f5edf0",
  },
  confirmation: {
    marginTop: 16,
    padding: 16,
    border: "1px solid #f0d3a6",
    background: "#fff9ed",
    borderRadius: 10,
  },
};

async function readError(response, fallback) {
  try {
    const body = await response.json();
    return body.message || body.error || fallback;
  } catch {
    return fallback;
  }
}

async function requestJson(url, options) {
  const response = await fetch(url, options);

  if (!response.ok) {
    throw new Error(
      await readError(response, `Request failed (${response.status}).`),
    );
  }

  return response.json();
}

function normalizeStatus(payload) {
  if (!payload || !Array.isArray(payload.codes)) {
    throw new Error("The server returned an invalid recovery-code status.");
  }

  const codes = payload.codes.map((code) => ({
    id: String(code.id),
    createdAt: code.createdAt || null,
    usedAt: code.usedAt || null,
  }));

  const used = codes.filter((code) => Boolean(code.usedAt)).length;

  return {
    codes,
    total: Number.isFinite(payload.total) ? payload.total : codes.length,
    remaining: Number.isFinite(payload.remaining)
      ? payload.remaining
      : codes.length - used,
    generatedAt: payload.generatedAt || null,
  };
}

export function App() {
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [disclosedCodes, setDisclosedCodes] = useState([]);
  const [showRegenerationConfirmation, setShowRegenerationConfirmation] =
    useState(false);

  const requestLock = useRef(false);
  useEffect(() => {
    const controller = new AbortController();

    async function loadStatus() {
      setLoading(true);
      setError("");

      try {
        const payload = await requestJson(API, {
          method: "GET",
          signal: controller.signal,
        });

        if (!controller.signal.aborted) {
          setStatus(normalizeStatus(payload));
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(err.message || "Unable to load recovery codes.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadStatus();

    return () => controller.abort();
  }, []);

  const generateCodes = useCallback(async (regenerate = false) => {
    if (requestLock.current) return;

    requestLock.current = true;
    setBusy(true);
    setError("");
    setSuccess("");

    try {
      const endpoint = regenerate ? `${API}/regenerate` : `${API}/generate`;

      const payload = await requestJson(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
      });

      if (!Array.isArray(payload.codes) || payload.codes.length === 0) {
        throw new Error("The server did not return any recovery codes.");
      }

      setDisclosedCodes(payload.codes.map(String));
      setSuccess(
        regenerate
          ? "Recovery codes regenerated. Previous codes have been invalidated."
          : "Recovery codes generated successfully.",
      );

      const refreshed = await requestJson(API, { method: "GET" });
      setStatus(normalizeStatus(refreshed));
    } catch (err) {
      setError(err.message || "Unable to complete the recovery-code request.");
    } finally {
      requestLock.current = false;
      setBusy(false);
      setShowRegenerationConfirmation(false);
    }
  }, []);

  const acknowledgeDisclosure = () => {
    setDisclosedCodes([]);
  };

  const beginRegeneration = () => {
    setError("");
    setSuccess("");
    setShowRegenerationConfirmation(true);
  };

  const cancelRegeneration = () => {
    setShowRegenerationConfirmation(false);
  };

  const usedCount = status
    ? status.codes.filter((code) => Boolean(code.usedAt)).length
    : 0;

  return (
    <main style={styles.page} data-testid="recovery-code-manager">
      <div style={styles.container}>
        <header style={styles.panel}>
          <h1 style={styles.heading}>TOTP Recovery Codes</h1>
          <p style={styles.muted}>
            Recovery codes can be used to access your account if your
            authenticator is unavailable. Each code can be used only once.
          </p>
        </header>

        {loading && (
          <p style={styles.panel} data-testid="loading-state" role="status">
            Loading recovery-code status...
          </p>
        )}

        {error && (
          <div
            style={{ ...styles.message, ...styles.error }}
            data-testid="error-message"
            role="alert"
          >
            {error}
          </div>
        )}

        {success && (
          <div
            style={{ ...styles.message, ...styles.success }}
            data-testid="success-message"
            role="status"
          >
            {success}
          </div>
        )}

        {status && (
          <>
            <section style={styles.panel} aria-label="Recovery-code summary">
              <h2>Usage summary</h2>
              <div style={styles.stats}>
                <div style={styles.stat}>
                  Total codes
                  <strong style={styles.statValue} data-testid="total-count">
                    {status.total}
                  </strong>
                </div>
                <div style={styles.stat}>
                  Available
                  <strong
                    style={styles.statValue}
                    data-testid="remaining-count"
                  >
                    {status.remaining}
                  </strong>
                </div>
                <div style={styles.stat}>
                  Used
                  <strong style={styles.statValue} data-testid="used-count">
                    {usedCount}
                  </strong>
                </div>
              </div>

              <div style={styles.actions}>
                {status.total === 0 ? (
                  <button
                    type="button"
                    data-testid="generate-codes"
                    style={{
                      ...styles.button,
                      ...styles.primary,
                      ...(busy ? styles.disabled : {}),
                    }}
                    disabled={busy}
                    onClick={() => generateCodes(false)}
                  >
                    {busy ? "Generating..." : "Generate Codes"}
                  </button>
                ) : (
                  <button
                    type="button"
                    data-testid="regenerate-codes"
                    style={{
                      ...styles.button,
                      ...styles.danger,
                      ...(busy ? styles.disabled : {}),
                    }}
                    disabled={busy}
                    onClick={beginRegeneration}
                  >
                    Regenerate Codes
                  </button>
                )}
              </div>

              {showRegenerationConfirmation && (
                <div style={styles.confirmation} role="alert">
                  <strong>Regenerate recovery codes?</strong>
                  <p style={styles.muted}>
                    All existing recovery codes will become invalid. Save the
                    new codes securely when they are displayed.
                  </p>
                  <div style={styles.actions}>
                    <button
                      type="button"
                      data-testid="confirm-regeneration"
                      style={{
                        ...styles.button,
                        ...styles.danger,
                        ...(busy ? styles.disabled : {}),
                      }}
                      disabled={busy}
                      onClick={() => generateCodes(true)}
                    >
                      Confirm regeneration
                    </button>
                    <button
                      type="button"
                      data-testid="cancel-regeneration"
                      style={{ ...styles.button, ...styles.secondary }}
                      disabled={busy}
                      onClick={cancelRegeneration}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </section>

            <section style={styles.panel}>
              <h2>Recovery-code usage</h2>
              {status.codes.length === 0 ? (
                <p style={styles.muted}>
                  No recovery codes have been generated.
                </p>
              ) : (
                <div data-testid="recovery-code-list">
                  {status.codes.map((code) => {
                    const isUsed = Boolean(code.usedAt);

                    return (
                      <div
                        key={code.id}
                        style={styles.row}
                        data-testid="recovery-code-item"
                      >
                        <div>
                          <strong>Recovery code</strong>
                          <div style={styles.muted}>
                            {code.createdAt
                              ? `Created ${new Date(code.createdAt).toLocaleString()}`
                              : "Creation date unavailable"}
                          </div>
                        </div>
                        <span
                          style={{
                            ...styles.status,
                            ...(isUsed ? styles.used : styles.available),
                          }}
                        >
                          {isUsed ? "Used" : "Available"}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </>
        )}

        {disclosedCodes.length > 0 && (
          <section
            style={{
              ...styles.panel,
              border: "1px solid #e8c77d",
              background: "#fffdf7",
            }}
            data-testid="one-time-disclosure"
            aria-label="One-time recovery-code disclosure"
          >
            <h2>Save your recovery codes</h2>
            <p style={styles.muted}>
              These codes are shown only once. Store them somewhere secure. You
              will not be able to view them again after dismissing this message.
            </p>

            <div style={styles.codeList}>
              {disclosedCodes.map((code, index) => (
                <code
                  key={`${index}-${code}`}
                  style={styles.code}
                  data-testid="generated-code"
                >
                  {code}
                </code>
              ))}
            </div>

            <button
              type="button"
              data-testid="acknowledge-disclosure"
              style={{ ...styles.button, ...styles.primary }}
              onClick={acknowledgeDisclosure}
            >
              I have saved these codes
            </button>
          </section>
        )}
      </div>
    </main>
  );
}
