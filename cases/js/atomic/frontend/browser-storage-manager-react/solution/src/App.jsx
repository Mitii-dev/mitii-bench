import React, { useCallback, useEffect, useMemo, useState } from "react";

const DB_NAME = "browser-storage-manager";
const DB_VERSION = 1;
const STORE_NAME = "records";
const LOCAL_KEY = "browser-storage-manager:local";
const SESSION_KEY = "browser-storage-manager:session";

const STORE_LABELS = {
  local: "Local Storage",
  session: "Session Storage",
  indexedDB: "IndexedDB",
};

let fallbackIndexedRecords = [];

function makeId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function isExpired(record, now = Date.now()) {
  return (
    typeof record.expiresAt === "number" &&
    Number.isFinite(record.expiresAt) &&
    record.expiresAt <= now
  );
}

function readWebStorage(storage, storageKey) {
  try {
    const raw = storage.getItem(storageKey);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeWebStorage(storage, storageKey, records) {
  storage.setItem(storageKey, JSON.stringify(records));
}

function openDatabase() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB is unavailable in this browser."));
      return;
    }

    let request;
    try {
      request = indexedDB.open(DB_NAME, DB_VERSION);
    } catch (error) {
      reject(error);
      return;
    }

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "id" });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error || new Error("Unable to open IndexedDB."));
    request.onblocked = () =>
      reject(new Error("IndexedDB is blocked by another connection."));
  });
}

async function withIndexedStore(mode, operation) {
  const db = await openDatabase();

  return new Promise((resolve, reject) => {
    let transaction;
    try {
      transaction = db.transaction(STORE_NAME, mode);
      const store = transaction.objectStore(STORE_NAME);
      const request = operation(store);

      request.onsuccess = () => resolve(request.result);
      request.onerror = () =>
        reject(request.error || new Error("IndexedDB operation failed."));
      transaction.onabort = () =>
        reject(
          transaction.error || new Error("IndexedDB transaction aborted."),
        );
      transaction.oncomplete = () => db.close();
    } catch (error) {
      db.close();
      reject(error);
    }
  });
}

async function getIndexedRecords() {
  if (typeof indexedDB === "undefined") {
    return [...fallbackIndexedRecords];
  }

  return withIndexedStore("readonly", (store) => store.getAll());
}

async function putIndexedRecord(record) {
  if (typeof indexedDB === "undefined") {
    fallbackIndexedRecords = [
      ...fallbackIndexedRecords.filter((item) => item.key !== record.key),
      record,
    ];
    return;
  }

  await withIndexedStore("readwrite", (store) =>
    store.put({ ...record, id: record.key }),
  );
}

async function deleteIndexedRecord(key) {
  if (typeof indexedDB === "undefined") {
    fallbackIndexedRecords = fallbackIndexedRecords.filter(
      (item) => item.key !== key,
    );
    return;
  }

  await withIndexedStore("readwrite", (store) => store.delete(key));
}

async function replaceIndexedRecords(records) {
  if (typeof indexedDB === "undefined") {
    fallbackIndexedRecords = [...records];
    return;
  }

  const db = await openDatabase();

  await new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, "readwrite");
    const store = transaction.objectStore(STORE_NAME);
    store.clear();

    records.forEach((record) => {
      store.put({ ...record, id: record.key });
    });

    transaction.oncomplete = resolve;
    transaction.onerror = () =>
      reject(
        transaction.error || new Error("Unable to import IndexedDB data."),
      );
    transaction.onabort = () =>
      reject(transaction.error || new Error("IndexedDB import aborted."));
  });

  db.close();
}

function validateImport(data) {
  if (
    !data ||
    data.version !== 1 ||
    !data.stores ||
    typeof data.stores !== "object"
  ) {
    throw new Error("Unsupported backup format.");
  }

  const names = ["local", "session", "indexedDB"];
  const validated = {};

  for (const name of names) {
    const records = data.stores[name];
    if (!Array.isArray(records)) {
      throw new Error(`The ${name} storage data must be an array.`);
    }

    validated[name] = records.map((record) => {
      if (
        !record ||
        typeof record.key !== "string" ||
        !record.key.trim() ||
        !Object.prototype.hasOwnProperty.call(record, "value") ||
        (record.expiresAt !== undefined &&
          (typeof record.expiresAt !== "number" ||
            !Number.isFinite(record.expiresAt)))
      ) {
        throw new Error(`The ${name} backup contains an invalid record.`);
      }

      return {
        key: record.key,
        value: record.value,
        ...(record.expiresAt === undefined
          ? {}
          : { expiresAt: record.expiresAt }),
      };
    });
  }

  return validated;
}

function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes < 0) return "Unavailable";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function getErrorMessage(error) {
  if (
    error?.name === "QuotaExceededError" ||
    error?.code === 22 ||
    error?.code === 1014
  ) {
    return "Storage is full. Remove expired records and retry the write.";
  }

  return error?.message || "The storage operation failed.";
}

const styles = {
  page: {
    minHeight: "100vh",
    padding: "32px 18px",
    background: "#f3f5f9",
    color: "#172033",
    fontFamily: "Inter, system-ui, sans-serif",
  },
  shell: { maxWidth: 1050, margin: "0 auto" },
  header: { marginBottom: 24 },
  title: { fontSize: 28, margin: "0 0 8px", letterSpacing: "-0.7px" },
  muted: { color: "#68748a", fontSize: 13 },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
    gap: 14,
  },
  card: {
    background: "#fff",
    border: "1px solid #e2e7ef",
    borderRadius: 12,
    padding: 18,
    boxShadow: "0 3px 12px rgba(20, 35, 60, 0.04)",
  },
  tabs: { display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 16 },
  tab: {
    border: "1px solid #d7deea",
    background: "#fff",
    color: "#35425a",
    borderRadius: 8,
    padding: "9px 13px",
    cursor: "pointer",
    fontWeight: 600,
  },
  activeTab: {
    background: "#263f75",
    color: "#fff",
    borderColor: "#263f75",
  },
  input: {
    width: "100%",
    boxSizing: "border-box",
    border: "1px solid #d7deea",
    borderRadius: 8,
    padding: "10px 11px",
    font: "inherit",
    marginTop: 6,
  },
  button: {
    border: 0,
    borderRadius: 8,
    background: "#263f75",
    color: "#fff",
    padding: "10px 13px",
    fontWeight: 650,
    cursor: "pointer",
  },
  secondary: {
    border: "1px solid #d7deea",
    borderRadius: 8,
    background: "#fff",
    color: "#35425a",
    padding: "9px 12px",
    fontWeight: 600,
    cursor: "pointer",
  },
  danger: {
    border: "1px solid #f0c6c6",
    borderRadius: 8,
    background: "#fff6f6",
    color: "#a52e2e",
    padding: "8px 10px",
    cursor: "pointer",
  },
  row: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
    flexWrap: "wrap",
  },
  sectionTitle: { margin: "0 0 14px", fontSize: 16 },
  record: {
    padding: "12px 0",
    borderBottom: "1px solid #edf0f5",
    display: "flex",
    justifyContent: "space-between",
    gap: 12,
    alignItems: "center",
  },
  error: {
    background: "#fff0f0",
    border: "1px solid #f3c4c4",
    color: "#962e2e",
    borderRadius: 8,
    padding: 12,
    marginBottom: 14,
  },
  success: {
    background: "#effaf3",
    border: "1px solid #c9ead3",
    color: "#23643a",
    borderRadius: 8,
    padding: 12,
    marginBottom: 14,
  },
  textarea: {
    width: "100%",
    minHeight: 130,
    boxSizing: "border-box",
    border: "1px solid #d7deea",
    borderRadius: 8,
    padding: 10,
    fontFamily: "monospace",
    fontSize: 12,
    marginTop: 8,
  },
};

export function App() {
  const [activeStore, setActiveStore] = useState("local");
  const [records, setRecords] = useState(() => ({
    local: readWebStorage(window.localStorage, LOCAL_KEY),
    session: readWebStorage(window.sessionStorage, SESSION_KEY),
    indexedDB: [],
  }));
  const [loading, setLoading] = useState(true);
  const [keyInput, setKeyInput] = useState("");
  const [valueInput, setValueInput] = useState("");
  const [ttlInput, setTtlInput] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [pendingRecord, setPendingRecord] = useState(null);
  const [quota, setQuota] = useState(null);
  const [quotaStatus, setQuotaStatus] = useState("idle");
  const [persistence, setPersistence] = useState("unknown");
  const [backupText, setBackupText] = useState("");
  const [importText, setImportText] = useState("");

  const loadAllRecords = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const local = readWebStorage(window.localStorage, LOCAL_KEY);
      const session = readWebStorage(window.sessionStorage, SESSION_KEY);

      setRecords((current) => ({
        ...current,
        local,
        session,
      }));

      const indexed = await getIndexedRecords();

      setRecords((current) => ({
        ...current,
        indexedDB: indexed.map(({ id, ...record }) => record),
      }));
    } catch (loadError) {
      setError(getErrorMessage(loadError));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAllRecords();
  }, [loadAllRecords]);

  const refreshQuota = useCallback(async () => {
    setQuotaStatus("loading");
    setError("");

    try {
      if (!navigator.storage?.estimate) {
        setQuota(null);
        setQuotaStatus("unsupported");
        return;
      }

      const estimate = await navigator.storage.estimate();
      setQuota({
        usage: estimate.usage ?? 0,
        quota: estimate.quota ?? 0,
      });
      setQuotaStatus("ready");
    } catch {
      setQuota(null);
      setQuotaStatus("error");
    }
  }, []);

  useEffect(() => {
    refreshQuota();
  }, [refreshQuota]);

  const currentRecords = records[activeStore];
  const expiredCount = useMemo(
    () => currentRecords.filter((record) => isExpired(record)).length,
    [currentRecords],
  );

  const updateStore = async (storeName, nextRecords) => {
    if (storeName === "local") {
      writeWebStorage(window.localStorage, LOCAL_KEY, nextRecords);
    } else if (storeName === "session") {
      writeWebStorage(window.sessionStorage, SESSION_KEY, nextRecords);
    } else {
      await replaceIndexedRecords(nextRecords);
    }

    setRecords((current) => ({ ...current, [storeName]: nextRecords }));
  };

  const saveRecord = async (record, storeName = activeStore) => {
    const nextRecords = [
      ...records[storeName].filter((item) => item.key !== record.key),
      record,
    ];

    try {
      if (storeName === "local") {
        writeWebStorage(window.localStorage, LOCAL_KEY, nextRecords);
      } else if (storeName === "session") {
        writeWebStorage(window.sessionStorage, SESSION_KEY, nextRecords);
      } else {
        await putIndexedRecord(record);
      }

      setRecords((current) => ({ ...current, [storeName]: nextRecords }));
      setPendingRecord(null);
      setError("");
      setSuccess(`Saved "${record.key}" to ${STORE_LABELS[storeName]}.`);
      return true;
    } catch (writeError) {
      setPendingRecord({ record, storeName });
      setError(getErrorMessage(writeError));
      setSuccess("");
      return false;
    }
  };

  const handleAddRecord = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    const key = keyInput.trim();
    if (!key) {
      setError("Enter a key before saving.");
      return;
    }

    const ttl = ttlInput.trim() === "" ? null : Number(ttlInput);
    if (ttl !== null && (!Number.isFinite(ttl) || ttl <= 0)) {
      setError("Expiration must be a positive number of seconds.");
      return;
    }

    const record = {
      key,
      value: valueInput,
      ...(ttl === null ? {} : { expiresAt: Date.now() + ttl * 1000 }),
    };

    const saved = await saveRecord(record);
    if (saved) {
      setKeyInput("");
      setValueInput("");
      setTtlInput("");
    }
  };

  const removeRecord = async (key) => {
    setError("");
    setSuccess("");

    try {
      const nextRecords = records[activeStore].filter(
        (record) => record.key !== key,
      );

      if (activeStore === "local") {
        writeWebStorage(window.localStorage, LOCAL_KEY, nextRecords);
      } else if (activeStore === "session") {
        writeWebStorage(window.sessionStorage, SESSION_KEY, nextRecords);
      } else {
        await deleteIndexedRecord(key);
      }

      setRecords((current) => ({
        ...current,
        [activeStore]: nextRecords,
      }));
      setSuccess(`Removed "${key}".`);
    } catch (removeError) {
      setError(getErrorMessage(removeError));
    }
  };

  const clearExpired = async (storeName = activeStore) => {
    const nextRecords = records[storeName].filter(
      (record) => !isExpired(record),
    );

    try {
      await updateStore(storeName, nextRecords);
      return nextRecords.length;
    } catch (cleanupError) {
      setError(getErrorMessage(cleanupError));
      throw cleanupError;
    }
  };

  const handleClearExpired = async () => {
    setError("");
    setSuccess("");

    try {
      const remaining = await clearExpired(activeStore);
      setSuccess(
        `Removed expired records. ${remaining} record${remaining === 1 ? "" : "s"} remain.`,
      );
    } catch {
      // The cleanup error is already displayed.
    }
  };

  const handleClearAll = async () => {
    setError("");
    setSuccess("");

    try {
      await updateStore(activeStore, []);
      setSuccess(`Cleared ${STORE_LABELS[activeStore]}.`);
    } catch (clearError) {
      setError(getErrorMessage(clearError));
    }
  };

  const handleRecovery = async () => {
    if (!pendingRecord) return;

    const { record, storeName } = pendingRecord;
    try {
      const remaining = records[storeName].filter((item) => !isExpired(item));

      if (storeName === "local") {
        writeWebStorage(window.localStorage, LOCAL_KEY, remaining);
      } else if (storeName === "session") {
        writeWebStorage(window.sessionStorage, SESSION_KEY, remaining);
      } else {
        await replaceIndexedRecords(remaining);
      }

      setRecords((current) => ({ ...current, [storeName]: remaining }));
      setPendingRecord(null);
      await saveRecord(record, storeName);
    } catch (recoveryError) {
      setError(getErrorMessage(recoveryError));
    }
  };

  const requestPersistence = async () => {
    setError("");

    try {
      if (!navigator.storage?.persist) {
        setPersistence("unsupported");
        return;
      }

      const granted = await navigator.storage.persist();
      setPersistence(granted ? "granted" : "denied");
    } catch {
      setPersistence("error");
    }
  };

  const handleExport = async () => {
    try {
      const indexed = await getIndexedRecords();
      const payload = {
        version: 1,
        exportedAt: new Date().toISOString(),
        stores: {
          local: readWebStorage(window.localStorage, LOCAL_KEY),
          session: readWebStorage(window.sessionStorage, SESSION_KEY),
          indexedDB: indexed.map(({ id, ...record }) => record),
        },
      };

      setBackupText(JSON.stringify(payload, null, 2));
      setError("");
      setSuccess("Backup generated.");
    } catch (exportError) {
      setError(getErrorMessage(exportError));
    }
  };

  const handleImport = async () => {
    setError("");
    setSuccess("");

    let validated;
    try {
      validated = validateImport(JSON.parse(importText));
    } catch (importError) {
      setError(importError.message || "The backup JSON is invalid.");
      return;
    }

    try {
      // Validate the complete payload before writing any storage.
      writeWebStorage(window.localStorage, LOCAL_KEY, validated.local);
      writeWebStorage(window.sessionStorage, SESSION_KEY, validated.session);
      await replaceIndexedRecords(validated.indexedDB);

      setRecords(validated);
      setSuccess("Backup imported successfully.");
      setPendingRecord(null);
    } catch (importError) {
      setError(getErrorMessage(importError));
      await loadAllRecords();
    }
  };

  const usagePercent =
    quota?.quota > 0
      ? Math.min(100, Math.round((quota.usage / quota.quota) * 100))
      : 0;

  return (
    <main style={styles.page} data-testid="browser-storage-manager">
      <div style={styles.shell}>
        <header style={styles.header}>
          <p style={{ ...styles.muted, margin: "0 0 6px" }}>
            BROWSER UTILITIES / STORAGE
          </p>
          <h1 style={styles.title}>Browser Storage Manager</h1>
          <p style={{ ...styles.muted, margin: 0 }}>
            Inspect, maintain, and back up data stored by this browser.
          </p>
        </header>

        {error && (
          <div role="alert" style={styles.error} data-testid="storage-error">
            <div style={styles.row}>
              <span>{error}</span>
              {pendingRecord && (
                <button style={styles.button} onClick={handleRecovery}>
                  Clear expired data and retry
                </button>
              )}
            </div>
          </div>
        )}

        {success && (
          <div role="status" style={styles.success}>
            {success}
          </div>
        )}

        <section
          style={{ ...styles.card, marginBottom: 16 }}
          data-testid="storage-overview"
        >
          <div style={styles.row}>
            <div>
              <h2 style={styles.sectionTitle}>Storage overview</h2>
              <p style={{ ...styles.muted, margin: 0 }}>
                Select a storage area to inspect its records.
              </p>
            </div>
            <button style={styles.secondary} onClick={loadAllRecords}>
              Refresh records
            </button>
          </div>

          <div style={{ ...styles.grid, marginTop: 16 }}>
            {Object.keys(STORE_LABELS).map((storeName) => (
              <div
                key={storeName}
                style={{
                  border: "1px solid #e7ebf2",
                  borderRadius: 9,
                  padding: 13,
                  background: activeStore === storeName ? "#f1f5fc" : "#fff",
                }}
              >
                <div style={styles.muted}>{STORE_LABELS[storeName]}</div>
                <strong style={{ fontSize: 24 }}>
                  {records[storeName].length}
                </strong>
                <div style={styles.muted}>records</div>
              </div>
            ))}
          </div>
        </section>

        <section style={{ ...styles.card, marginBottom: 16 }}>
          <div style={styles.tabs} aria-label="Storage types">
            {Object.keys(STORE_LABELS).map((storeName) => (
              <button
                key={storeName}
                type="button"
                data-testid={`storage-tab-${storeName}`}
                aria-pressed={activeStore === storeName}
                style={{
                  ...styles.tab,
                  ...(activeStore === storeName ? styles.activeTab : {}),
                }}
                onClick={() => {
                  setActiveStore(storeName);
                  setError("");
                  setSuccess("");
                }}
              >
                {STORE_LABELS[storeName]}
              </button>
            ))}
          </div>

          <div style={styles.row}>
            <h2 style={styles.sectionTitle}>
              {STORE_LABELS[activeStore]} records
            </h2>
            <span style={styles.muted}>
              {currentRecords.length} total · {expiredCount} expired
            </span>
          </div>

          <form onSubmit={handleAddRecord} style={{ marginBottom: 18 }}>
            <div style={styles.grid}>
              <label>
                <span style={styles.muted}>Key</span>
                <input
                  style={styles.input}
                  value={keyInput}
                  onChange={(event) => setKeyInput(event.target.value)}
                  placeholder="e.g. user-preferences"
                  aria-label="Record key"
                />
              </label>
              <label>
                <span style={styles.muted}>Value</span>
                <input
                  style={styles.input}
                  value={valueInput}
                  onChange={(event) => setValueInput(event.target.value)}
                  placeholder="Enter a value"
                  aria-label="Record value"
                />
              </label>
              <label>
                <span style={styles.muted}>Expires in seconds (optional)</span>
                <input
                  style={styles.input}
                  type="number"
                  value={ttlInput}
                  onChange={(event) => setTtlInput(event.target.value)}
                  placeholder="Never expires"
                  aria-label="Expiration in seconds"
                />
              </label>
            </div>
            <button type="submit" style={{ ...styles.button, marginTop: 12 }}>
              Add record
            </button>
          </form>

          <div data-testid="storage-record-list">
            {loading ? (
              <p style={styles.muted}>Loading records…</p>
            ) : currentRecords.length === 0 ? (
              <p style={styles.muted}>No records in this storage area.</p>
            ) : (
              currentRecords.map((record) => (
                <div key={record.key} style={styles.record}>
                  <div style={{ minWidth: 0 }}>
                    <strong style={{ overflowWrap: "anywhere" }}>
                      {record.key}
                    </strong>
                    <div style={{ ...styles.muted, overflowWrap: "anywhere" }}>
                      {typeof record.value === "string"
                        ? record.value
                        : JSON.stringify(record.value)}
                    </div>
                    <div style={styles.muted}>
                      {record.expiresAt
                        ? isExpired(record)
                          ? "Expired"
                          : `Expires ${new Date(record.expiresAt).toLocaleString()}`
                        : "No expiration"}
                    </div>
                  </div>
                  <button
                    type="button"
                    style={styles.danger}
                    aria-label={`Delete ${record.key}`}
                    onClick={() => removeRecord(record.key)}
                  >
                    Delete
                  </button>
                </div>
              ))
            )}
          </div>
        </section>

        <div style={{ ...styles.grid, marginBottom: 16 }}>
          <section style={styles.card} data-testid="quota-panel">
            <h2 style={styles.sectionTitle}>Quota and persistence</h2>
            {quotaStatus === "ready" && quota ? (
              <>
                <div style={styles.row}>
                  <span style={styles.muted}>Storage used</span>
                  <strong>{formatBytes(quota.usage)}</strong>
                </div>
                <div style={styles.row}>
                  <span style={styles.muted}>Estimated quota</span>
                  <strong>{formatBytes(quota.quota)}</strong>
                </div>
                <div
                  style={{
                    height: 9,
                    background: "#e8edf5",
                    borderRadius: 20,
                    overflow: "hidden",
                    margin: "13px 0 6px",
                  }}
                >
                  <div
                    style={{
                      width: `${usagePercent}%`,
                      height: "100%",
                      background: "#5478bd",
                    }}
                  />
                </div>
                <p style={styles.muted}>
                  {usagePercent}% of estimated quota used
                </p>
              </>
            ) : (
              <p style={styles.muted}>
                {quotaStatus === "loading"
                  ? "Checking browser quota…"
                  : quotaStatus === "unsupported"
                    ? "Quota estimation is not supported by this browser."
                    : "Quota information is currently unavailable."}
              </p>
            )}
            <div style={{ ...styles.row, marginTop: 12 }}>
              <button style={styles.secondary} onClick={refreshQuota}>
                Refresh quota
              </button>
              <button style={styles.button} onClick={requestPersistence}>
                Request persistence
              </button>
            </div>
            <p style={styles.muted} role="status">
              Persistence: {persistence}
            </p>
          </section>

          <section style={styles.card} data-testid="cleanup-panel">
            <h2 style={styles.sectionTitle}>Cleanup policies</h2>
            <p style={styles.muted}>
              Cleanup applies to the currently selected storage area:{" "}
              <strong>{STORE_LABELS[activeStore]}</strong>.
            </p>
            <p>
              <strong>{expiredCount}</strong> expired record
              {expiredCount === 1 ? "" : "s"} found.
            </p>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button style={styles.secondary} onClick={handleClearExpired}>
                Remove expired
              </button>
              <button style={styles.danger} onClick={handleClearAll}>
                Clear selected storage
              </button>
            </div>
          </section>
        </div>

        <section style={styles.card} data-testid="backup-panel">
          <h2 style={styles.sectionTitle}>Export and import</h2>
          <p style={styles.muted}>
            Back up all three storage areas in a versioned JSON file.
          </p>
          <button style={styles.button} onClick={handleExport}>
            Generate JSON backup
          </button>

          <label style={{ display: "block", marginTop: 14 }}>
            <span style={styles.muted}>Exported backup</span>
            <textarea
              style={styles.textarea}
              aria-label="Exported backup"
              value={backupText}
              onChange={(event) => setBackupText(event.target.value)}
              placeholder="Generate a backup to view its JSON here."
            />
          </label>

          <label style={{ display: "block", marginTop: 14 }}>
            <span style={styles.muted}>Import backup JSON</span>
            <textarea
              style={styles.textarea}
              aria-label="Import backup JSON"
              value={importText}
              onChange={(event) => setImportText(event.target.value)}
              placeholder="Paste a version 1 backup JSON object here."
            />
          </label>
          <button
            style={{ ...styles.button, marginTop: 10 }}
            onClick={handleImport}
            disabled={!importText.trim()}
          >
            Import backup
          </button>
        </section>
      </div>
    </main>
  );
}
