import { useCallback, useEffect, useRef, useState } from "react";

const API = "/api/webauthn";

function base64UrlToBuffer(value) {
  if (typeof value !== "string" || !value) {
    throw new Error("Invalid WebAuthn binary value.");
  }

  const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);

  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }

  return bytes.buffer;
}

function bufferToBase64Url(value) {
  const bytes = new Uint8Array(value);
  let binary = "";

  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }

  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function prepareCreationOptions(options) {
  if (
    !options ||
    typeof options.challenge !== "string" ||
    !options.rp ||
    !options.user ||
    typeof options.user.id !== "string" ||
    !Array.isArray(options.pubKeyCredParams)
  ) {
    throw new Error("The registration options are invalid.");
  }

  return {
    ...options,
    challenge: base64UrlToBuffer(options.challenge),
    user: {
      ...options.user,
      id: base64UrlToBuffer(options.user.id),
    },
    excludeCredentials: (options.excludeCredentials || []).map(
      (credential) => ({
        ...credential,
        id: base64UrlToBuffer(credential.id),
      }),
    ),
  };
}

function serializeCredential(credential) {
  if (
    !credential ||
    !credential.response ||
    !credential.response.clientDataJSON ||
    !credential.response.attestationObject
  ) {
    throw new Error("The browser returned an invalid credential.");
  }

  return {
    id: credential.id,
    rawId: bufferToBase64Url(credential.rawId),
    type: credential.type,
    response: {
      clientDataJSON: bufferToBase64Url(credential.response.clientDataJSON),
      attestationObject: bufferToBase64Url(
        credential.response.attestationObject,
      ),
      transports:
        typeof credential.response.getTransports === "function"
          ? credential.response.getTransports()
          : [],
    },
  };
}

function getBrowserCapability() {
  if (typeof window === "undefined" || typeof navigator === "undefined") {
    return {
      supported: false,
      message: "WebAuthn is unavailable in this environment.",
    };
  }

  if (!window.isSecureContext) {
    return {
      supported: false,
      message: "Passkeys require a secure context (HTTPS or localhost).",
    };
  }

  if (
    !window.PublicKeyCredential ||
    !navigator.credentials ||
    typeof navigator.credentials.create !== "function"
  ) {
    return {
      supported: false,
      message: "This browser does not support WebAuthn passkey registration.",
    };
  }

  return {
    supported: true,
    message: "This browser supports passkey registration.",
  };
}

function getBrowserErrorMessage(error) {
  if (error?.name === "NotAllowedError") {
    return "Passkey registration was cancelled or not allowed.";
  }

  if (error?.name === "InvalidStateError") {
    return "This authenticator already has a matching credential.";
  }

  if (error?.name === "NotSupportedError") {
    return "The authenticator does not support the requested options.";
  }

  if (error?.name === "SecurityError") {
    return "The request was blocked by browser security requirements.";
  }

  if (error?.name === "AbortError") {
    return "The passkey operation was interrupted.";
  }

  return error?.message || "An unexpected WebAuthn error occurred.";
}

async function readJson(response) {
  let data = {};

  try {
    data = await response.json();
  } catch {
    data = {};
  }

  if (!response.ok) {
    throw new Error(
      data.message ||
        data.error ||
        `Request failed with status ${response.status}.`,
    );
  }

  return data;
}

export function App() {
  const [capability] = useState(getBrowserCapability);
  const [credentials, setCredentials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [registering, setRegistering] = useState(false);
  const [busyIds, setBusyIds] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [editingName, setEditingName] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const mountedRef = useRef(false);
  const controllersRef = useRef(new Set());
  const registeringRef = useRef(false);
  const busyIdsRef = useRef(new Set());

  const request = useCallback(async (url, options = {}) => {
    const controller = new AbortController();
    controllersRef.current.add(controller);

    try {
      const response = await fetch(url, {
        ...options,
        signal: controller.signal,
      });

      return await readJson(response);
    } finally {
      controllersRef.current.delete(controller);
    }
  }, []);

  const loadCredentials = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const data = await request(`${API}/credentials`);

      if (!mountedRef.current) return;

      if (!Array.isArray(data.credentials)) {
        throw new Error("The credential list response is invalid.");
      }

      setCredentials(data.credentials);
    } catch (loadError) {
      if (mountedRef.current && loadError.name !== "AbortError") {
        setError(loadError.message || "Unable to load passkeys.");
      }
    } finally {
      if (mountedRef.current) {
        setLoading(false);
      }
    }
  }, [request]);

  useEffect(() => {
    mountedRef.current = true;
    loadCredentials();

    return () => {
      mountedRef.current = false;

      controllersRef.current.forEach((controller) => {
        controller.abort();
      });

      controllersRef.current.clear();
    };
  }, [loadCredentials]);

  const registerPasskey = async () => {
    if (!capability.supported || registeringRef.current) return;

    registeringRef.current = true;
    setRegistering(true);
    setError("");
    setSuccess("");

    try {
      const optionsData = await request(`${API}/registration/options`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });

      if (!mountedRef.current) return;

      const publicKey = prepareCreationOptions(optionsData);

      const credential = await navigator.credentials.create({
        publicKey,
      });

      if (!mountedRef.current) return;

      if (!credential) {
        throw new Error("The browser did not return a passkey.");
      }

      const payload = serializeCredential(credential);

      const verification = await request(`${API}/registration/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!mountedRef.current) return;

      if (!verification.credential || !verification.credential.id) {
        throw new Error(
          "The server did not confirm the registered credential.",
        );
      }

      setSuccess("Passkey registered successfully.");
      await loadCredentials();
    } catch (registrationError) {
      if (mountedRef.current && registrationError.name !== "AbortError") {
        setError(getBrowserErrorMessage(registrationError));
      }
    } finally {
      registeringRef.current = false;

      if (mountedRef.current) {
        setRegistering(false);
      }
    }
  };

  const beginRename = (credential) => {
    setError("");
    setSuccess("");
    setEditingId(credential.id);
    setEditingName(credential.name || "");
  };

  const cancelRename = () => {
    setEditingId(null);
    setEditingName("");
  };

  const saveRename = async (credentialId) => {
    const name = editingName.trim();

    if (!name) {
      setError("Credential name cannot be blank.");
      return;
    }

    if (busyIdsRef.current.has(credentialId)) return;

    busyIdsRef.current.add(credentialId);
    setBusyIds((current) => [...current, credentialId]);
    setError("");
    setSuccess("");

    try {
      const data = await request(
        `${API}/credentials/${encodeURIComponent(credentialId)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name }),
        },
      );

      if (!mountedRef.current) return;

      if (!data.credential || data.credential.id !== credentialId) {
        throw new Error("The server returned an invalid credential.");
      }

      setCredentials((current) =>
        current.map((credential) =>
          credential.id === credentialId ? data.credential : credential,
        ),
      );

      setEditingId(null);
      setEditingName("");
      setSuccess("Passkey renamed successfully.");
    } catch (renameError) {
      if (mountedRef.current && renameError.name !== "AbortError") {
        setError(renameError.message || "Unable to rename this passkey.");
      }
    } finally {
      busyIdsRef.current.delete(credentialId);

      if (mountedRef.current) {
        setBusyIds((current) => current.filter((id) => id !== credentialId));
      }
    }
  };

  const revokeCredential = async (credentialId) => {
    if (busyIdsRef.current.has(credentialId)) return;

    busyIdsRef.current.add(credentialId);
    setBusyIds((current) => [...current, credentialId]);
    setError("");
    setSuccess("");

    try {
      await request(`${API}/credentials/${encodeURIComponent(credentialId)}`, {
        method: "DELETE",
      });

      if (!mountedRef.current) return;

      setCredentials((current) =>
        current.filter((credential) => credential.id !== credentialId),
      );

      if (editingId === credentialId) {
        cancelRename();
      }

      setSuccess("Passkey revoked successfully.");
    } catch (revokeError) {
      if (mountedRef.current && revokeError.name !== "AbortError") {
        setError(revokeError.message || "Unable to revoke this passkey.");
      }
    } finally {
      busyIdsRef.current.delete(credentialId);

      if (mountedRef.current) {
        setBusyIds((current) => current.filter((id) => id !== credentialId));
      }
    }
  };

  return (
    <main style={styles.page}>
      <section style={styles.container}>
        <header style={styles.header}>
          <div>
            <p style={styles.eyebrow}>ACCOUNT SECURITY</p>
            <h1 style={styles.title}>Passkey manager</h1>
            <p style={styles.subtitle}>
              Manage the devices and passkeys connected to your account.
            </p>
          </div>
          <span style={styles.headerIcon} aria-hidden="true">
            <svg
              viewBox="0 0 24 24"
              width="28"
              height="28"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
            >
              <circle cx="8" cy="15" r="4" />
              <path d="M11 12l8-8 2 2-2 2 2 2-3 3-2-2-3 3" />
            </svg>
          </span>
        </header>

        <div
          data-testid="browser-capability"
          role="status"
          style={{
            ...styles.capability,
            ...(capability.supported
              ? styles.capabilitySupported
              : styles.capabilityUnsupported),
          }}
        >
          <span style={styles.capabilityDot} />
          {capability.message}
        </div>

        <section style={styles.registerPanel}>
          <div>
            <h2 style={styles.sectionTitle}>Add a passkey</h2>
            <p style={styles.muted}>
              Register this device as a passwordless sign-in method.
            </p>
          </div>

          <button
            data-testid="register-passkey"
            type="button"
            disabled={!capability.supported || registering}
            onClick={registerPasskey}
            style={{
              ...styles.primaryButton,
              ...(!capability.supported || registering
                ? styles.disabledButton
                : {}),
            }}
          >
            {registering ? "Registering..." : "Register passkey"}
          </button>
        </section>

        {error && (
          <div data-testid="error-message" role="alert" style={styles.error}>
            {error}
          </div>
        )}

        {success && (
          <div
            data-testid="success-message"
            role="status"
            style={styles.success}
          >
            {success}
          </div>
        )}

        <section style={styles.credentialsSection}>
          <div style={styles.listHeader}>
            <div>
              <h2 style={styles.sectionTitle}>Your passkeys</h2>
              <p style={styles.muted}>
                {credentials.length}{" "}
                {credentials.length === 1 ? "credential" : "credentials"}
              </p>
            </div>

            <button
              type="button"
              onClick={loadCredentials}
              disabled={loading}
              style={styles.refreshButton}
            >
              {loading ? "Refreshing..." : "Refresh"}
            </button>
          </div>

          {loading ? (
            <p style={styles.emptyText}>Loading passkeys...</p>
          ) : credentials.length === 0 ? (
            <div data-testid="empty-credentials" style={styles.empty}>
              <div style={styles.emptyIcon}>⌁</div>
              <strong>No passkeys registered</strong>
              <p style={styles.muted}>Register a passkey to get started.</p>
            </div>
          ) : (
            <div data-testid="credential-list" style={styles.list}>
              {credentials.map((credential) => {
                const busy = busyIds.includes(credential.id);
                const editing = editingId === credential.id;

                return (
                  <article
                    key={credential.id}
                    data-testid={`credential-${credential.id}`}
                    style={styles.credential}
                  >
                    <div style={styles.credentialIcon} aria-hidden="true">
                      <svg
                        viewBox="0 0 24 24"
                        width="21"
                        height="21"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.7"
                      >
                        <circle cx="8" cy="15" r="4" />
                        <path d="M11 12l8-8 2 2-2 2 2 2-3 3-2-2-3 3" />
                      </svg>
                    </div>

                    <div style={styles.credentialContent}>
                      {editing ? (
                        <form
                          onSubmit={(event) => {
                            event.preventDefault();
                            saveRename(credential.id);
                          }}
                          style={styles.renameForm}
                        >
                          <label
                            htmlFor={`rename-input-${credential.id}`}
                            style={styles.srOnly}
                          >
                            Passkey name
                          </label>
                          <input
                            id={`rename-input-${credential.id}`}
                            data-testid={`rename-input-${credential.id}`}
                            value={editingName}
                            onChange={(event) =>
                              setEditingName(event.target.value)
                            }
                            disabled={busy}
                            autoFocus
                            style={styles.renameInput}
                          />
                          <button
                            type="submit"
                            data-testid={`save-rename-${credential.id}`}
                            disabled={busy}
                            style={styles.smallPrimary}
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={cancelRename}
                            disabled={busy}
                            style={styles.smallSecondary}
                          >
                            Cancel
                          </button>
                        </form>
                      ) : (
                        <strong style={styles.credentialName}>
                          {credential.name}
                        </strong>
                      )}

                      <span style={styles.credentialMeta}>
                        Added{" "}
                        {credential.createdAt
                          ? new Date(credential.createdAt).toLocaleDateString()
                          : "date unavailable"}
                      </span>

                      <span style={styles.credentialMeta}>
                        Transports:{" "}
                        {Array.isArray(credential.transports) &&
                        credential.transports.length
                          ? credential.transports.join(", ")
                          : "Not specified"}
                      </span>
                    </div>

                    <div style={styles.actions}>
                      {!editing && (
                        <button
                          type="button"
                          data-testid={`rename-${credential.id}`}
                          disabled={busy}
                          onClick={() => beginRename(credential)}
                          style={styles.actionButton}
                        >
                          Rename
                        </button>
                      )}
                      <button
                        type="button"
                        data-testid={`revoke-${credential.id}`}
                        disabled={busy}
                        onClick={() => revokeCredential(credential.id)}
                        style={styles.revokeButton}
                      >
                        {busy ? "Saving..." : "Revoke"}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </section>
    </main>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    boxSizing: "border-box",
    padding: "56px 20px",
    background: "#f4f6fa",
    color: "#172033",
    fontFamily: "Inter, system-ui, sans-serif",
  },
  container: {
    maxWidth: 780,
    margin: "0 auto",
  },
  header: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 20,
    marginBottom: 28,
  },
  eyebrow: {
    color: "#64748b",
    fontSize: 11,
    fontWeight: 800,
    letterSpacing: 1.8,
    margin: "0 0 9px",
  },
  title: {
    fontSize: 32,
    letterSpacing: -0.8,
    margin: "0 0 8px",
  },
  subtitle: {
    color: "#64748b",
    margin: 0,
    lineHeight: 1.6,
  },
  headerIcon: {
    display: "grid",
    placeItems: "center",
    width: 54,
    height: 54,
    borderRadius: 15,
    background: "#e0eaff",
    color: "#315fbd",
    flexShrink: 0,
  },
  capability: {
    display: "flex",
    alignItems: "center",
    gap: 10,
    padding: "13px 16px",
    borderRadius: 10,
    fontSize: 13,
    marginBottom: 20,
  },
  capabilitySupported: {
    background: "#eaf7ef",
    color: "#17643b",
  },
  capabilityUnsupported: {
    background: "#fff2e8",
    color: "#9a4b18",
  },
  capabilityDot: {
    width: 8,
    height: 8,
    borderRadius: "50%",
    background: "currentColor",
    flexShrink: 0,
  },
  registerPanel: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 20,
    padding: 22,
    border: "1px solid #e2e8f0",
    borderRadius: 14,
    background: "#ffffff",
    marginBottom: 22,
  },
  sectionTitle: {
    fontSize: 17,
    margin: "0 0 6px",
  },
  muted: {
    color: "#718096",
    fontSize: 13,
    lineHeight: 1.5,
    margin: 0,
  },
  primaryButton: {
    border: 0,
    borderRadius: 8,
    padding: "12px 17px",
    color: "#ffffff",
    background: "#315fbd",
    fontWeight: 700,
    cursor: "pointer",
    whiteSpace: "nowrap",
  },
  disabledButton: {
    opacity: 0.5,
    cursor: "not-allowed",
  },
  error: {
    background: "#fff0f0",
    border: "1px solid #fecaca",
    color: "#a12b2b",
    padding: 13,
    borderRadius: 9,
    fontSize: 13,
    marginBottom: 16,
  },
  success: {
    background: "#eaf7ef",
    border: "1px solid #bbebca",
    color: "#17643b",
    padding: 13,
    borderRadius: 9,
    fontSize: 13,
    marginBottom: 16,
  },
  credentialsSection: {
    padding: 22,
    background: "#ffffff",
    border: "1px solid #e2e8f0",
    borderRadius: 14,
  },
  listHeader: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 16,
    marginBottom: 18,
  },
  refreshButton: {
    background: "#ffffff",
    border: "1px solid #cbd5e1",
    borderRadius: 7,
    padding: "8px 12px",
    color: "#334155",
    cursor: "pointer",
  },
  empty: {
    display: "grid",
    justifyItems: "center",
    textAlign: "center",
    padding: "34px 16px",
    border: "1px dashed #cbd5e1",
    borderRadius: 10,
  },
  emptyIcon: {
    display: "grid",
    placeItems: "center",
    width: 42,
    height: 42,
    borderRadius: 12,
    background: "#eef2ff",
    color: "#315fbd",
    fontSize: 28,
    marginBottom: 12,
  },
  emptyText: {
    color: "#64748b",
    fontSize: 13,
  },
  list: {
    display: "grid",
    gap: 12,
  },
  credential: {
    display: "flex",
    alignItems: "flex-start",
    gap: 14,
    padding: 15,
    border: "1px solid #e2e8f0",
    borderRadius: 10,
  },
  credentialIcon: {
    display: "grid",
    placeItems: "center",
    width: 38,
    height: 38,
    borderRadius: 10,
    background: "#eef2ff",
    color: "#315fbd",
    flexShrink: 0,
  },
  credentialContent: {
    display: "grid",
    gap: 5,
    flex: 1,
    minWidth: 0,
  },
  credentialName: {
    fontSize: 14,
    overflowWrap: "anywhere",
  },
  credentialMeta: {
    color: "#718096",
    fontSize: 11,
    overflowWrap: "anywhere",
  },
  actions: {
    display: "flex",
    flexWrap: "wrap",
    gap: 7,
    justifyContent: "flex-end",
  },
  actionButton: {
    background: "#ffffff",
    border: "1px solid #cbd5e1",
    borderRadius: 6,
    padding: "7px 9px",
    color: "#334155",
    fontSize: 12,
    cursor: "pointer",
  },
  revokeButton: {
    background: "#fff5f5",
    border: "1px solid #fecaca",
    borderRadius: 6,
    padding: "7px 9px",
    color: "#b42323",
    fontSize: 12,
    cursor: "pointer",
  },
  renameForm: {
    display: "flex",
    flexWrap: "wrap",
    gap: 6,
  },
  renameInput: {
    minWidth: 120,
    flex: 1,
    border: "1px solid #cbd5e1",
    borderRadius: 6,
    padding: "7px 9px",
    fontSize: 13,
  },
  smallPrimary: {
    border: 0,
    borderRadius: 6,
    padding: "7px 10px",
    background: "#315fbd",
    color: "#ffffff",
    cursor: "pointer",
  },
  smallSecondary: {
    border: "1px solid #cbd5e1",
    borderRadius: 6,
    padding: "7px 10px",
    background: "#ffffff",
    color: "#334155",
    cursor: "pointer",
  },
  srOnly: {
    position: "absolute",
    width: 1,
    height: 1,
    padding: 0,
    margin: -1,
    overflow: "hidden",
    clip: "rect(0, 0, 0, 0)",
    whiteSpace: "nowrap",
    border: 0,
  },
};
