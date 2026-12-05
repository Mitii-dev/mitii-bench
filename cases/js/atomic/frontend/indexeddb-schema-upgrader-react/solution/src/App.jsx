import { useEffect, useRef, useState } from "react";
import { addRecord, getRecords, openDatabase } from "./database.js";

export function App() {
  const databaseRef = useRef(null);

  const [databaseName, setDatabaseName] = useState("mitii-schema-demo");
  const [targetVersion, setTargetVersion] = useState("1");
  const [currentVersion, setCurrentVersion] = useState(null);
  const [migrationStatus, setMigrationStatus] = useState("Not connected");
  const [rollbackStatus, setRollbackStatus] = useState("No rollback required");
  const [blockedStatus, setBlockedStatus] = useState("No blocked upgrade");
  const [error, setError] = useState("");
  const [recordTitle, setRecordTitle] = useState("");
  const [recordCategory, setRecordCategory] = useState("");
  const [records, setRecords] = useState([]);
  const [isOpening, setIsOpening] = useState(false);

  useEffect(() => {
    return () => {
      databaseRef.current?.close();
      databaseRef.current = null;
    };
  }, []);

  async function refreshRecords(db = databaseRef.current) {
    if (!db || !db.objectStoreNames.contains("records")) {
      setRecords([]);
      return;
    }

    try {
      setRecords(await getRecords(db));
    } catch (cause) {
      setError(cause.message || "Unable to load records.");
    }
  }

  async function handleUpgrade() {
    if (isOpening) return;

    setError("");
    setRollbackStatus("No rollback required");
    setBlockedStatus("No blocked upgrade");
    setIsOpening(true);

    // Close this application's connection before requesting a new version.
    databaseRef.current?.close();
    databaseRef.current = null;
    setRecords([]);

    try {
      const result = await openDatabase(databaseName, Number(targetVersion), {
        onBlocked: () => {
          setBlockedStatus(
            "Upgrade blocked: another connection is still open.",
          );
          setMigrationStatus("Waiting for other connections to close");
        },
        onMigration: ({ oldVersion, newVersion }) => {
          setMigrationStatus(
            `Migrating database from v${oldVersion} to v${newVersion}...`,
          );
        },
        onVersionChange: () => {
          databaseRef.current = null;
          setCurrentVersion(null);
          setRecords([]);
          setMigrationStatus(
            "Connection closed because another tab requested an upgrade.",
          );
        },
        onClose: () => {
          if (databaseRef.current) {
            databaseRef.current = null;
            setCurrentVersion(null);
            setRecords([]);
          }
        },
      });

      databaseRef.current = result.db;
      setCurrentVersion(result.db.version);
      setMigrationStatus(
        result.upgraded
          ? `Upgrade committed successfully at v${result.db.version}.`
          : `Connected to existing database v${result.db.version}.`,
      );
      setRollbackStatus("No rollback required");
      setBlockedStatus("No blocked upgrade");
      await refreshRecords(result.db);
    } catch (cause) {
      setMigrationStatus("Upgrade failed");
      setRollbackStatus(
        "Upgrade did not commit. The previous committed database version remains intact.",
      );
      setError(cause.message || "Unable to upgrade database.");
    } finally {
      setIsOpening(false);
    }
  }

  function closeConnection() {
    databaseRef.current?.close();
    databaseRef.current = null;
    setCurrentVersion(null);
    setRecords([]);
    setMigrationStatus("Connection closed");
  }

  async function handleAddRecord() {
    const db = databaseRef.current;

    if (!db || !recordTitle.trim() || !recordCategory.trim()) {
      return;
    }

    setError("");

    try {
      await addRecord(db, {
        title: recordTitle,
        category: recordCategory,
      });

      setRecordTitle("");
      setRecordCategory("");
      await refreshRecords(db);
    } catch (cause) {
      setError(cause.message || "Unable to add record.");
    }
  }

  const connected = Boolean(databaseRef.current);

  return (
    <main
      style={{
        maxWidth: 780,
        margin: "36px auto",
        padding: 24,
        fontFamily: "Arial, sans-serif",
        color: "#202938",
      }}
    >
      <h1>IndexedDB Schema Upgrade Tool</h1>
      <p>
        Manage database versions, migrations, rollback behavior, and open
        connections.
      </p>

      <section>
        <h2>Database configuration</h2>

        <label htmlFor="database-name">Database name</label>
        <input
          id="database-name"
          data-testid="database-name"
          value={databaseName}
          onChange={(event) => setDatabaseName(event.target.value)}
          style={{ display: "block", width: "100%", margin: "6px 0 14px" }}
        />

        <label htmlFor="target-version">Target version</label>
        <select
          id="target-version"
          data-testid="target-version"
          value={targetVersion}
          onChange={(event) => setTargetVersion(event.target.value)}
          style={{ display: "block", margin: "6px 0 14px" }}
        >
          <option value="1">Version 1</option>
          <option value="2">Version 2</option>
          <option value="3">Version 3</option>
        </select>

        <button
          data-testid="upgrade-database"
          onClick={handleUpgrade}
          disabled={isOpening || !databaseName.trim()}
        >
          {isOpening ? "Opening..." : "Open / Upgrade database"}
        </button>

        <button
          data-testid="close-database"
          onClick={closeConnection}
          disabled={!connected}
          style={{ marginLeft: 8 }}
        >
          Close connection
        </button>

        <p>
          Current committed version:{" "}
          <strong data-testid="current-version">
            {currentVersion ?? "Not connected"}
          </strong>
        </p>

        <p data-testid="migration-status" role="status">
          {migrationStatus}
        </p>

        <p data-testid="rollback-status">{rollbackStatus}</p>

        <p data-testid="blocked-status" role="status">
          {blockedStatus}
        </p>
      </section>

      <section style={{ marginTop: 28 }}>
        <h2>Add a record</h2>

        <input
          data-testid="record-title"
          aria-label="Record title"
          placeholder="Record title"
          value={recordTitle}
          onChange={(event) => setRecordTitle(event.target.value)}
          disabled={!connected}
        />

        <input
          data-testid="record-category"
          aria-label="Record category"
          placeholder="Record category"
          value={recordCategory}
          onChange={(event) => setRecordCategory(event.target.value)}
          disabled={!connected}
          style={{ marginLeft: 8 }}
        />

        <button
          data-testid="add-record"
          onClick={handleAddRecord}
          disabled={!connected || !recordTitle.trim() || !recordCategory.trim()}
          style={{ display: "block", marginTop: 10 }}
        >
          Add record
        </button>

        <h3>Stored records</h3>

        <div data-testid="records-list" aria-live="polite">
          {records.length === 0 ? (
            <p>No records found.</p>
          ) : (
            records.map((record) => (
              <article
                key={record.id}
                style={{
                  border: "1px solid #d7dce2",
                  borderRadius: 8,
                  padding: 12,
                  marginTop: 8,
                }}
              >
                <strong>{record.title}</strong>
                <p>Category: {record.category}</p>
                {record.status && <p>Status: {record.status}</p>}
                {record.normalizedTitle && (
                  <p>Normalized: {record.normalizedTitle}</p>
                )}
              </article>
            ))
          )}
        </div>
      </section>

      {error && (
        <p
          data-testid="database-error"
          role="alert"
          style={{ color: "#b42318", marginTop: 20 }}
        >
          {error}
        </p>
      )}
    </main>
  );
}
