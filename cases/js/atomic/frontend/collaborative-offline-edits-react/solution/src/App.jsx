import { useMemo, useState } from "react";

const INITIAL_DOCUMENT = {
  title: "Architecture Notes",
  body: "Use REST for the public API.",
};

const FIELDS = ["title", "body"];

export function mergeDocuments(baseDocument, pendingEdits, remoteDocument) {
  const mergedDocument = { ...remoteDocument };
  const nextRemoteDocument = { ...remoteDocument };
  const conflicts = [];

  for (const field of FIELDS) {
    const hasLocalEdit = Object.prototype.hasOwnProperty.call(
      pendingEdits,
      field,
    );
    const localValue = pendingEdits[field];
    const localChanged = hasLocalEdit && localValue !== baseDocument[field];
    const remoteChanged = remoteDocument[field] !== baseDocument[field];

    if (!localChanged) {
      continue;
    }

    if (!remoteChanged || localValue === remoteDocument[field]) {
      mergedDocument[field] = localValue;
      nextRemoteDocument[field] = localValue;
      continue;
    }

    conflicts.push({
      field,
      baseValue: baseDocument[field],
      localValue,
      remoteValue: remoteDocument[field],
    });
  }

  return {
    mergedDocument,
    nextRemoteDocument,
    conflicts,
  };
}

const buttonStyle = {
  padding: "9px 13px",
  border: "1px solid #cbd5e1",
  borderRadius: 7,
  background: "#ffffff",
  color: "#0f172a",
  cursor: "pointer",
  fontSize: 13,
};

const panelStyle = {
  padding: 16,
  border: "1px solid #e2e8f0",
  borderRadius: 10,
  background: "#ffffff",
};

export function App() {
  const [connectionStatus, setConnectionStatus] = useState("online");
  const [baseDocument, setBaseDocument] = useState(INITIAL_DOCUMENT);
  const [workingDocument, setWorkingDocument] = useState(INITIAL_DOCUMENT);
  const [remoteDocument, setRemoteDocument] = useState(INITIAL_DOCUMENT);
  const [pendingEdits, setPendingEdits] = useState({});
  const [unresolvedConflicts, setUnresolvedConflicts] = useState([]);
  const [syncMessage, setSyncMessage] = useState("All changes synchronized.");

  const pendingCount = Object.keys(pendingEdits).length;
  const hasRemoteChanges = FIELDS.some(
    (field) => remoteDocument[field] !== baseDocument[field],
  );

  const canSync =
    connectionStatus === "online" && (pendingCount > 0 || hasRemoteChanges);

  const updateField = (field, value) => {
    setWorkingDocument((current) => ({ ...current, [field]: value }));
    setSyncMessage("Local document updated.");

    if (connectionStatus === "offline") {
      setPendingEdits((current) => ({
        ...current,
        [field]: value,
      }));
      return;
    }

    setRemoteDocument((current) => ({ ...current, [field]: value }));
    setBaseDocument((current) => ({ ...current, [field]: value }));
  };

  const toggleConnection = () => {
    setConnectionStatus((current) =>
      current === "online" ? "offline" : "online",
    );
    setSyncMessage(
      connectionStatus === "online"
        ? "You are offline. Changes will be queued."
        : "Connection restored. Synchronize to merge changes.",
    );
  };

  const simulateRemoteUpdate = () => {
    const remoteBody = "Remote update: use GraphQL for the public API.";

    setRemoteDocument((current) => ({
      ...current,
      body: remoteBody,
    }));

    if (connectionStatus === "online") {
      setWorkingDocument((current) => ({
        ...current,
        ...(Object.prototype.hasOwnProperty.call(pendingEdits, "body")
          ? {}
          : { body: remoteBody }),
      }));
    }

    setSyncMessage("A remote update is available.");
  };

  const synchronize = () => {
    if (!canSync) {
      return;
    }

    const result = mergeDocuments(baseDocument, pendingEdits, remoteDocument);

    setWorkingDocument(result.mergedDocument);
    setRemoteDocument(result.nextRemoteDocument);
    setBaseDocument(result.nextRemoteDocument);
    setPendingEdits({});
    setUnresolvedConflicts((current) => {
      const existingFields = new Set(current.map((item) => item.field));
      const newConflicts = result.conflicts.filter(
        (item) => !existingFields.has(item.field),
      );
      return [...current, ...newConflicts];
    });

    setSyncMessage(
      result.conflicts.length > 0
        ? `${result.conflicts.length} conflict(s) require resolution.`
        : "Synchronization complete. All changes merged.",
    );
  };

  const resolveConflict = (field, choice) => {
    const conflict = unresolvedConflicts.find((item) => item.field === field);

    if (!conflict) {
      return;
    }

    const value =
      choice === "local" ? conflict.localValue : conflict.remoteValue;

    setWorkingDocument((current) => ({ ...current, [field]: value }));
    setRemoteDocument((current) => ({ ...current, [field]: value }));
    setBaseDocument((current) => ({ ...current, [field]: value }));

    setUnresolvedConflicts((current) =>
      current.filter((item) => item.field !== field),
    );

    setSyncMessage(`Conflict for ${field} resolved using the ${choice} value.`);
  };

  const remotePreview = useMemo(
    () => `Title: ${remoteDocument.title}\nBody: ${remoteDocument.body}`,
    [remoteDocument],
  );

  return (
    <main
      data-testid="offline-editor"
      style={{
        minHeight: "100vh",
        padding: 24,
        boxSizing: "border-box",
        background: "#f1f5f9",
        color: "#0f172a",
        fontFamily: "Arial, sans-serif",
      }}
    >
      <div style={{ maxWidth: 900, margin: "0 auto" }}>
        <header
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 12,
            marginBottom: 20,
          }}
        >
          <div>
            <h1 style={{ margin: 0, fontSize: 25 }}>Collaborative Document</h1>
            <p style={{ color: "#64748b", marginBottom: 0 }}>
              Edit offline and synchronize when reconnected.
            </p>
          </div>

          <button
            type="button"
            data-testid="connection-toggle"
            onClick={toggleConnection}
            style={buttonStyle}
          >
            Switch to {connectionStatus === "online" ? "offline" : "online"}
          </button>
        </header>

        <section style={{ ...panelStyle, marginBottom: 16 }}>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "space-between",
              gap: 12,
            }}
          >
            <strong data-testid="connection-status">
              Connection: {connectionStatus}
            </strong>
            <span data-testid="pending-edit-count">
              Pending edits: {pendingCount}
            </span>
            <span data-testid="unresolved-conflict-count">
              Unresolved conflicts: {unresolvedConflicts.length}
            </span>
          </div>
          <p role="status" style={{ color: "#475569", marginBottom: 0 }}>
            {syncMessage}
          </p>
        </section>

        <section style={{ ...panelStyle, marginBottom: 16 }}>
          <h2 style={{ marginTop: 0, fontSize: 18 }}>Local document</h2>

          <label
            htmlFor="document-title-input"
            style={{ display: "block", fontWeight: 600, marginBottom: 6 }}
          >
            Title
          </label>
          <input
            id="document-title-input"
            data-testid="document-title"
            value={workingDocument.title}
            onChange={(event) => updateField("title", event.target.value)}
            style={{
              display: "block",
              boxSizing: "border-box",
              width: "100%",
              padding: 10,
              border: "1px solid #cbd5e1",
              borderRadius: 7,
              marginBottom: 14,
            }}
          />

          <label
            htmlFor="document-body-input"
            style={{ display: "block", fontWeight: 600, marginBottom: 6 }}
          >
            Body
          </label>
          <textarea
            id="document-body-input"
            data-testid="document-body"
            value={workingDocument.body}
            onChange={(event) => updateField("body", event.target.value)}
            rows={5}
            style={{
              display: "block",
              boxSizing: "border-box",
              width: "100%",
              padding: 10,
              border: "1px solid #cbd5e1",
              borderRadius: 7,
              resize: "vertical",
            }}
          />
        </section>

        <section style={{ ...panelStyle, marginBottom: 16 }}>
          <h2 style={{ marginTop: 0, fontSize: 18 }}>Remote document</h2>
          <pre
            data-testid="remote-document"
            style={{
              whiteSpace: "pre-wrap",
              overflowWrap: "anywhere",
              padding: 12,
              borderRadius: 7,
              background: "#f8fafc",
              color: "#334155",
              fontFamily: "inherit",
            }}
          >
            {remotePreview}
          </pre>

          <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
            <button
              type="button"
              data-testid="remote-update"
              onClick={simulateRemoteUpdate}
              style={buttonStyle}
            >
              Simulate remote update
            </button>

            <button
              type="button"
              data-testid="sync-button"
              onClick={synchronize}
              disabled={!canSync}
              style={{
                ...buttonStyle,
                background: canSync ? "#1d4ed8" : "#e2e8f0",
                color: canSync ? "#ffffff" : "#64748b",
                borderColor: canSync ? "#1d4ed8" : "#cbd5e1",
                cursor: canSync ? "pointer" : "not-allowed",
              }}
            >
              Synchronize changes
            </button>
          </div>
        </section>

        <section
          data-testid="conflict-list"
          style={panelStyle}
          aria-label="Unresolved conflicts"
        >
          <h2 style={{ marginTop: 0, fontSize: 18 }}>
            Unresolved conflicts ({unresolvedConflicts.length})
          </h2>

          {unresolvedConflicts.length === 0 ? (
            <p style={{ color: "#64748b" }}>No unresolved conflicts.</p>
          ) : (
            <div style={{ display: "grid", gap: 12 }}>
              {unresolvedConflicts.map((conflict) => (
                <article
                  key={conflict.field}
                  data-testid={`conflict-${conflict.field}`}
                  style={{
                    padding: 13,
                    border: "1px solid #f59e0b",
                    borderRadius: 8,
                    background: "#fffbeb",
                  }}
                >
                  <h3 style={{ margin: "0 0 10px", fontSize: 15 }}>
                    Conflict: {conflict.field}
                  </h3>

                  <div style={{ display: "grid", gap: 8, fontSize: 13 }}>
                    <p style={{ margin: 0 }}>
                      <strong>Local value:</strong> {conflict.localValue}
                    </p>
                    <p style={{ margin: 0 }}>
                      <strong>Remote value:</strong> {conflict.remoteValue}
                    </p>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      gap: 8,
                      marginTop: 12,
                    }}
                  >
                    <button
                      type="button"
                      data-testid={`keep-local-${conflict.field}`}
                      onClick={() => resolveConflict(conflict.field, "local")}
                      style={buttonStyle}
                    >
                      Keep local
                    </button>
                    <button
                      type="button"
                      data-testid={`accept-remote-${conflict.field}`}
                      onClick={() => resolveConflict(conflict.field, "remote")}
                      style={buttonStyle}
                    >
                      Accept remote
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
