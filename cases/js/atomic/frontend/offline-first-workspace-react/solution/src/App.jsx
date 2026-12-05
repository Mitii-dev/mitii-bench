import React, { useCallback, useEffect, useRef, useState } from "react";

const STORAGE_KEY = "offline-first-workspace-v1";

const initialDocument = {
  id: "doc-1",
  title: "Welcome to your workspace",
  content: "Your work is saved locally and can be synchronized later.",
  updatedAt: Date.now(),
};

const initialData = {
  documents: [initialDocument],
  activeId: initialDocument.id,
  queue: [],
  syncedIds: [],
};

function readStoredData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return initialData;

    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.documents)) return initialData;

    return {
      ...initialData,
      ...parsed,
      documents: parsed.documents,
      queue: Array.isArray(parsed.queue) ? parsed.queue : [],
      syncedIds: Array.isArray(parsed.syncedIds) ? parsed.syncedIds : [],
    };
  } catch {
    return initialData;
  }
}

function createId() {
  return `doc-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function isQuotaError(error) {
  return (
    error?.name === "QuotaExceededError" ||
    error?.name === "NS_ERROR_DOM_QUOTA_REACHED" ||
    error?.code === 22 ||
    error?.code === 1014
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    background: "#f3f5f9",
    color: "#182230",
    fontFamily: "Inter, system-ui, sans-serif",
    padding: 24,
    boxSizing: "border-box",
  },
  shell: {
    maxWidth: 1100,
    margin: "0 auto",
    background: "#fff",
    border: "1px solid #e1e6ee",
    borderRadius: 16,
    overflow: "hidden",
    boxShadow: "0 12px 40px rgba(20, 35, 55, .06)",
  },
  header: {
    padding: "20px 24px",
    borderBottom: "1px solid #e7ebf1",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 16,
    flexWrap: "wrap",
  },
  layout: { display: "grid", gridTemplateColumns: "220px minmax(0, 1fr)" },
  nav: {
    padding: 18,
    borderRight: "1px solid #e7ebf1",
    background: "#fafbfd",
    display: "flex",
    flexDirection: "column",
    gap: 8,
  },
  navButton: {
    border: "1px solid transparent",
    borderRadius: 9,
    padding: "10px 12px",
    textAlign: "left",
    background: "transparent",
    color: "#344054",
    cursor: "pointer",
    fontSize: 14,
  },
  activeNav: {
    background: "#eaf1ff",
    borderColor: "#c9d9ff",
    color: "#174ea6",
    fontWeight: 700,
  },
  content: { padding: 24, minWidth: 0 },
  card: {
    border: "1px solid #e5eaf1",
    borderRadius: 12,
    padding: 18,
    marginBottom: 16,
    background: "#fff",
  },
  input: {
    width: "100%",
    boxSizing: "border-box",
    border: "1px solid #cfd7e3",
    borderRadius: 8,
    padding: "11px 12px",
    font: "inherit",
    marginTop: 6,
  },
  button: {
    border: "1px solid #cfd7e3",
    borderRadius: 8,
    padding: "9px 13px",
    background: "#fff",
    color: "#263548",
    cursor: "pointer",
    fontWeight: 600,
  },
  primary: {
    background: "#245fca",
    color: "#fff",
    borderColor: "#245fca",
  },
  muted: { color: "#667085", fontSize: 13 },
  row: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    flexWrap: "wrap",
  },
  textarea: {
    width: "100%",
    minHeight: 220,
    boxSizing: "border-box",
    resize: "vertical",
    border: "1px solid #cfd7e3",
    borderRadius: 8,
    padding: 12,
    font: "inherit",
    lineHeight: 1.6,
    marginTop: 6,
  },
  warning: {
    border: "1px solid #f0c36d",
    background: "#fff8e8",
    color: "#805500",
    borderRadius: 9,
    padding: 12,
    marginBottom: 14,
  },
  success: {
    border: "1px solid #a7dfc0",
    background: "#effaf3",
    color: "#17663a",
    borderRadius: 9,
    padding: 12,
    marginBottom: 14,
  },
};

export function App() {
  const initial = useRef(readStoredData()).current;
  const [documents, setDocuments] = useState(initial.documents);
  const [activeId, setActiveId] = useState(initial.activeId);
  const [queue, setQueue] = useState(initial.queue);
  const [syncedIds, setSyncedIds] = useState(initial.syncedIds);
  const [view, setView] = useState("home");
  const [online, setOnline] = useState(
    typeof navigator === "undefined" ? true : navigator.onLine,
  );
  const [saveState, setSaveState] = useState("saved");
  const [storageError, setStorageError] = useState("");
  const [syncState, setSyncState] = useState("idle");
  const [syncError, setSyncError] = useState("");
  const [syncFailure, setSyncFailure] = useState(false);
  const [conflict, setConflict] = useState(null);
  const [updateWaiting, setUpdateWaiting] = useState(false);
  const [updateError, setUpdateError] = useState("");
  const [lastSynced, setLastSynced] = useState("");
  const [draftDirty, setDraftDirty] = useState(false);

  const syncLock = useRef(false);
  const registrationRef = useRef(null);
  const waitingWorkerRef = useRef(null);
  const dirtyRef = useRef(false);

  const activeDocument =
    documents.find((document) => document.id === activeId) || documents[0];

  const persist = useCallback((next) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      setStorageError("");
      setSaveState("saved");
      return true;
    } catch (error) {
      setStorageError(
        isQuotaError(error)
          ? "Storage quota exceeded. Your current editor content is still available; free storage and retry."
          : "Local storage is unavailable. Your current editor content is still available.",
      );
      setSaveState("error");
      return false;
    }
  }, []);

  const snapshot = useCallback(
    (nextDocuments, nextActiveId, nextQueue, nextSyncedIds) => ({
      documents: nextDocuments,
      activeId: nextActiveId,
      queue: nextQueue,
      syncedIds: nextSyncedIds,
    }),
    [],
  );

  const persistCurrent = useCallback(
    (nextDocuments, nextActiveId, nextQueue, nextSyncedIds) => {
      return persist(
        snapshot(
          nextDocuments ?? documents,
          nextActiveId ?? activeId,
          nextQueue ?? queue,
          nextSyncedIds ?? syncedIds,
        ),
      );
    },
    [persist, snapshot, documents, activeId, queue, syncedIds],
  );

  const enqueueDocument = useCallback(
    (document) => {
      const item = {
        id: createId(),
        documentId: document.id,
        title: document.title,
        content: document.content,
        updatedAt: document.updatedAt,
      };

      setQueue((current) => {
        const next = [...current, item];
        persistCurrent(undefined, undefined, next);
        return next;
      });
    },
    [persistCurrent],
  );

  const updateDocument = (field, value) => {
    if (!activeDocument) return;

    const updated = {
      ...activeDocument,
      [field]: value,
      updatedAt: Date.now(),
    };
    const nextDocuments = documents.map((document) =>
      document.id === updated.id ? updated : document,
    );

    setDocuments(nextDocuments);
    setDraftDirty(true);
    dirtyRef.current = true;
    setSaveState("saving");

    const nextQueue = [
      ...queue.filter((item) => item.documentId !== updated.id),
      {
        id: createId(),
        documentId: updated.id,
        title: updated.title,
        content: updated.content,
        updatedAt: updated.updatedAt,
      },
    ];

    setQueue(nextQueue);
    const saved = persistCurrent(nextDocuments, undefined, nextQueue);
    if (saved) {
      setDraftDirty(false);
      dirtyRef.current = false;
    }
    void requestBackgroundSync();
  };

  const createDraft = () => {
    const document = {
      id: createId(),
      title: "Untitled document",
      content: "",
      updatedAt: Date.now(),
    };
    const nextDocuments = [...documents, document];
    const nextQueue = [
      ...queue,
      {
        id: createId(),
        documentId: document.id,
        title: document.title,
        content: document.content,
        updatedAt: document.updatedAt,
      },
    ];

    setDocuments(nextDocuments);
    setActiveId(document.id);
    setQueue(nextQueue);
    setView("documents");
    setDraftDirty(false);
    dirtyRef.current = false;
    persistCurrent(nextDocuments, document.id, nextQueue);
    void requestBackgroundSync();
  };

  const retryStorage = () => {
    const saved = persistCurrent();
    if (saved) {
      setDraftDirty(false);
      dirtyRef.current = false;
    }
  };

  const requestBackgroundSync = async () => {
    try {
      const registration = registrationRef.current;
      if (registration?.sync?.register) {
        await registration.sync.register("workspace-sync");
      }
    } catch {
      // Foreground sync remains available when background sync registration fails.
    }
  };

  const synchronize = useCallback(async () => {
    if (!online || syncLock.current || queue.length === 0) return;

    syncLock.current = true;
    setSyncState("syncing");
    setSyncError("");

    try {
      await new Promise((resolve) => setTimeout(resolve, 120));

      if (syncFailure) {
        throw new Error(
          "The remote service is unavailable. Changes remain queued.",
        );
      }

      const completedIds = queue.map((item) => item.id);
      const nextQueue = queue.filter((item) => !completedIds.includes(item.id));
      const nextSynced = [...new Set([...syncedIds, ...completedIds])];

      setQueue(nextQueue);
      setSyncedIds(nextSynced);
      setSyncState("synced");
      setLastSynced(new Date().toLocaleTimeString());
      persistCurrent(undefined, undefined, nextQueue, nextSynced);
    } catch (error) {
      setSyncState("failed");
      setSyncError(error.message || "Synchronization failed.");
    } finally {
      syncLock.current = false;
    }
  }, [online, queue, syncedIds, syncFailure, persistCurrent]);

  useEffect(() => {
    if (online && queue.length > 0) {
      synchronize();
    }
  }, [online, queue.length, synchronize]);

  useEffect(() => {
    const handleOnline = () => setOnline(true);
    const handleOffline = () => setOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      const route = window.location.hash.replace("#/", "") || "home";
      setView(
        ["home", "documents", "settings"].includes(route) ? route : "home",
      );
    };

    window.addEventListener("popstate", handlePopState);
    const initialRoute = window.location.hash.replace("#/", "");
    if (["home", "documents", "settings"].includes(initialRoute)) {
      setView(initialRoute);
    }

    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  const navigate = (nextView) => {
    setView(nextView);
    window.history.pushState({ view: nextView }, "", `#/${nextView}`);
  };

  useEffect(() => {
    if (!("serviceWorker" in navigator)) return undefined;

    let mounted = true;
    let registration;
    let updateFoundHandler;

    navigator.serviceWorker
      .register("/sw.js")
      .then((result) => {
        if (!mounted) return;
        registration = result;
        registrationRef.current = result;

        if (result.waiting) {
          waitingWorkerRef.current = result.waiting;
          setUpdateWaiting(true);
        }

        updateFoundHandler = () => {
          const installing = result.installing;
          if (!installing) return;

          installing.addEventListener("statechange", () => {
            if (
              mounted &&
              installing.state === "installed" &&
              navigator.serviceWorker.controller
            ) {
              waitingWorkerRef.current = result.waiting || installing;
              setUpdateWaiting(true);
            }
          });
        };

        result.addEventListener?.("updatefound", updateFoundHandler);
      })
      .catch(() => {
        if (mounted) setUpdateError("Service-worker registration failed.");
      });

    const handleControllerChange = () => {
      if (mounted) window.location.reload();
    };

    navigator.serviceWorker.addEventListener(
      "controllerchange",
      handleControllerChange,
    );

    return () => {
      mounted = false;
      if (registration && updateFoundHandler) {
        registration.removeEventListener?.("updatefound", updateFoundHandler);
      }
      navigator.serviceWorker.removeEventListener(
        "controllerchange",
        handleControllerChange,
      );
    };
  }, []);

  const applyUpdate = () => {
    const worker = waitingWorkerRef.current;
    if (!worker) return;

    try {
      worker.postMessage({ type: "SKIP_WAITING" });
      setUpdateWaiting(false);
    } catch {
      setUpdateError("Could not activate the available update.");
    }
  };

  const simulateConflict = () => {
    if (!activeDocument) return;
    setConflict({
      documentId: activeDocument.id,
      local: { ...activeDocument },
      remote: {
        ...activeDocument,
        title: `${activeDocument.title} (Remote version)`,
        content: `${activeDocument.content}\n\nRemote changes received from another device.`,
        updatedAt: Date.now() + 1000,
      },
    });
  };

  const keepLocal = () => {
    if (!conflict) return;

    const local = { ...conflict.local, updatedAt: Date.now() };
    const nextDocuments = documents.map((document) =>
      document.id === local.id ? local : document,
    );
    const nextQueue = [
      ...queue.filter((item) => item.documentId !== local.id),
      {
        id: createId(),
        documentId: local.id,
        title: local.title,
        content: local.content,
        updatedAt: local.updatedAt,
      },
    ];

    setDocuments(nextDocuments);
    setQueue(nextQueue);
    setConflict(null);
    persistCurrent(nextDocuments, undefined, nextQueue);
    void requestBackgroundSync();
  };

  const useRemote = () => {
    if (!conflict) return;

    const remote = conflict.remote;
    const nextDocuments = documents.map((document) =>
      document.id === remote.id ? remote : document,
    );
    const nextQueue = queue.filter((item) => item.documentId !== remote.id);

    setDocuments(nextDocuments);
    setQueue(nextQueue);
    setConflict(null);
    persistCurrent(nextDocuments, undefined, nextQueue);
  };

  const pendingCount = queue.length;
  const syncLabel =
    syncState === "syncing"
      ? "Syncing"
      : syncState === "failed"
        ? "Failed"
        : pendingCount > 0
          ? "Pending"
          : syncedIds.length > 0
            ? "Synced"
            : "Up to date";

  return (
    <main style={styles.page}>
      <div data-testid="offline-first-workspace" style={styles.shell}>
        <header style={styles.header}>
          <div>
            <h1 style={{ margin: 0, fontSize: 22 }}>Offline Workspace</h1>
            <p style={{ ...styles.muted, margin: "5px 0 0" }}>
              Work locally. Synchronize when you're connected.
            </p>
          </div>
          <div
            data-testid="connection-status"
            role="status"
            aria-live="polite"
            style={{
              color: online ? "#17663a" : "#9a5b00",
              background: online ? "#effaf3" : "#fff4df",
              padding: "8px 11px",
              borderRadius: 20,
              fontSize: 13,
              fontWeight: 700,
            }}
          >
            {online ? "Online" : "Offline"}
          </div>
        </header>

        <div style={styles.layout}>
          <nav
            data-testid="workspace-navigation"
            aria-label="Workspace navigation"
            style={styles.nav}
          >
            {[
              ["home", "Home"],
              ["documents", "Documents"],
              ["settings", "Settings"],
            ].map(([key, label]) => (
              <button
                key={key}
                type="button"
                aria-current={view === key ? "page" : undefined}
                onClick={() => navigate(key)}
                style={{
                  ...styles.navButton,
                  ...(view === key ? styles.activeNav : {}),
                }}
              >
                {label}
              </button>
            ))}
          </nav>

          <section style={styles.content}>
            {storageError && (
              <div
                data-testid="storage-warning"
                role="alert"
                style={styles.warning}
              >
                <strong>Storage warning</strong>
                <p style={{ margin: "5px 0 10px" }}>{storageError}</p>
                <button
                  type="button"
                  data-testid="retry-storage-button"
                  style={styles.button}
                  onClick={retryStorage}
                >
                  Retry saving
                </button>
              </div>
            )}

            {updateWaiting && (
              <div
                data-testid="service-worker-update"
                role="status"
                style={styles.success}
              >
                <div style={styles.row}>
                  <span>A new workspace version is ready.</span>
                  <button
                    type="button"
                    data-testid="apply-update-button"
                    style={{ ...styles.button, ...styles.primary }}
                    onClick={applyUpdate}
                  >
                    Update now
                  </button>
                </div>
              </div>
            )}

            {updateError && <p role="alert">{updateError}</p>}

            <div
              data-testid="sync-status"
              role="status"
              aria-live="polite"
              style={styles.card}
            >
              <div style={styles.row}>
                <div>
                  <strong>Synchronization: {syncLabel}</strong>
                  <p style={styles.muted}>
                    <span data-testid="pending-sync-count">{pendingCount}</span>{" "}
                    pending change{pendingCount === 1 ? "" : "s"}
                    {lastSynced ? ` · Last synced ${lastSynced}` : ""}
                  </p>
                </div>
                <button
                  type="button"
                  data-testid="retry-sync-button"
                  style={styles.button}
                  disabled={
                    !online || pendingCount === 0 || syncState === "syncing"
                  }
                  onClick={synchronize}
                >
                  Retry sync
                </button>
              </div>
              {syncError && (
                <p role="alert" style={{ color: "#a12b2b" }}>
                  {syncError}
                </p>
              )}
              {pendingCount > 0 && (
                <p style={styles.muted}>
                  Your changes are stored locally and will remain queued until
                  synchronized.
                </p>
              )}
            </div>

            {view === "home" && (
              <div data-testid="workspace-view">
                <h2>Workspace overview</h2>
                <p style={{ color: "#667085" }}>
                  Your workspace shell and local documents remain available
                  offline.
                </p>
                <div style={styles.card}>
                  <strong>
                    {documents.length} document
                    {documents.length === 1 ? "" : "s"}
                  </strong>
                  <p style={styles.muted}>
                    {pendingCount} change{pendingCount === 1 ? "" : "s"} waiting
                    to synchronize.
                  </p>
                  <button
                    type="button"
                    style={{ ...styles.button, ...styles.primary }}
                    onClick={() => navigate("documents")}
                  >
                    Open documents
                  </button>
                </div>
              </div>
            )}

            {view === "documents" && (
              <div data-testid="workspace-view">
                <div style={styles.row}>
                  <h2>Documents</h2>
                  <button
                    type="button"
                    data-testid="create-draft-button"
                    style={{ ...styles.button, ...styles.primary }}
                    onClick={createDraft}
                  >
                    New draft
                  </button>
                </div>

                <div style={styles.card}>
                  <label htmlFor="document-picker">Select document</label>
                  <select
                    id="document-picker"
                    value={activeDocument?.id || ""}
                    onChange={(event) => setActiveId(event.target.value)}
                    style={styles.input}
                  >
                    {documents.map((document) => (
                      <option key={document.id} value={document.id}>
                        {document.title || "Untitled document"}
                      </option>
                    ))}
                  </select>
                </div>

                {activeDocument && (
                  <div data-testid="draft-editor" style={styles.card}>
                    <div style={styles.row}>
                      <h3 style={{ margin: "0 0 12px" }}>Draft editor</h3>
                      <span
                        data-testid="draft-save-status"
                        role="status"
                        style={styles.muted}
                      >
                        {saveState === "error"
                          ? "Not saved"
                          : draftDirty
                            ? "Unsaved changes"
                            : saveState === "saving"
                              ? "Saving…"
                              : "Saved locally"}
                      </span>
                    </div>

                    <label htmlFor="draft-title">Title</label>
                    <input
                      id="draft-title"
                      data-testid="draft-title"
                      value={activeDocument.title}
                      onChange={(event) =>
                        updateDocument("title", event.target.value)
                      }
                      style={styles.input}
                    />

                    <label
                      htmlFor="draft-content"
                      style={{ display: "block", marginTop: 14 }}
                    >
                      Content
                    </label>
                    <textarea
                      id="draft-content"
                      data-testid="draft-content"
                      value={activeDocument.content}
                      onChange={(event) =>
                        updateDocument("content", event.target.value)
                      }
                      style={styles.textarea}
                    />

                    <p style={styles.muted}>
                      Draft changes are persisted locally and added to the
                      synchronization queue.
                    </p>

                    <button
                      type="button"
                      style={styles.button}
                      onClick={simulateConflict}
                    >
                      Simulate remote conflict
                    </button>
                  </div>
                )}

                {conflict && (
                  <div
                    data-testid="conflict-resolution"
                    role="region"
                    aria-label="Conflict resolution"
                    style={styles.card}
                  >
                    <h3>Document conflict detected</h3>
                    <p style={styles.muted}>
                      Another version of this document was changed remotely.
                      Choose which version to keep.
                    </p>
                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "1fr 1fr",
                        gap: 12,
                      }}
                    >
                      <div>
                        <strong>Local version</strong>
                        <pre
                          data-testid="local-conflict-version"
                          style={{
                            whiteSpace: "pre-wrap",
                            background: "#f5f7fa",
                            padding: 10,
                            borderRadius: 8,
                          }}
                        >
                          {conflict.local.title}
                          {"\n\n"}
                          {conflict.local.content}
                        </pre>
                      </div>
                      <div>
                        <strong>Remote version</strong>
                        <pre
                          data-testid="remote-conflict-version"
                          style={{
                            whiteSpace: "pre-wrap",
                            background: "#f5f7fa",
                            padding: 10,
                            borderRadius: 8,
                          }}
                        >
                          {conflict.remote.title}
                          {"\n\n"}
                          {conflict.remote.content}
                        </pre>
                      </div>
                    </div>
                    <div style={styles.row}>
                      <button
                        type="button"
                        data-testid="keep-local-button"
                        style={{ ...styles.button, ...styles.primary }}
                        onClick={keepLocal}
                      >
                        Keep local version
                      </button>
                      <button
                        type="button"
                        data-testid="use-remote-button"
                        style={styles.button}
                        onClick={useRemote}
                      >
                        Use remote version
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {view === "settings" && (
              <div data-testid="workspace-view">
                <h2>Settings</h2>
                <div data-testid="storage-status" style={styles.card}>
                  <strong>Local storage</strong>
                  <p role="status" style={styles.muted}>
                    {storageError ? "Storage unavailable" : "Storage available"}
                  </p>
                  <p style={styles.muted}>
                    Workspace drafts and queued changes are stored in this
                    browser.
                  </p>
                  <button
                    type="button"
                    style={styles.button}
                    onClick={retryStorage}
                  >
                    Check storage again
                  </button>
                </div>

                <div style={styles.card}>
                  <strong>Synchronization simulation</strong>
                  <p style={styles.muted}>
                    Simulate a remote service failure to verify offline
                    recovery.
                  </p>
                  <label
                    style={{ display: "flex", gap: 8, alignItems: "center" }}
                  >
                    <input
                      type="checkbox"
                      checked={syncFailure}
                      onChange={(event) => setSyncFailure(event.target.checked)}
                    />
                    Simulate synchronization failure
                  </label>
                </div>
              </div>
            )}

            <div style={styles.card}>
              <div style={styles.row}>
                <strong>Storage status</strong>
                <span
                  data-testid="storage-status"
                  role="status"
                  style={styles.muted}
                >
                  {storageError ? "Save failed" : "Available"}
                </span>
              </div>
              <p style={styles.muted}>
                Local drafts are retained independently of network availability.
              </p>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
