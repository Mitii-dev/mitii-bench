import { useMemo, useRef, useState } from "react";

const TARGETS = ["name", "email", "phone", "age"];
const TRANSFORMS = ["none", "trim", "lowercase", "number"];

const initialRecords = [
  {
    name: "Existing User",
    email: "existing@example.com",
    phone: "9000000000",
    age: 30,
  },
];

const styles = {
  page: {
    maxWidth: 1200,
    margin: "0 auto",
    padding: 24,
    fontFamily: "Arial, sans-serif",
    color: "#202938",
  },
  card: {
    border: "1px solid #dce2ea",
    borderRadius: 10,
    padding: 18,
    marginBottom: 18,
    background: "#fff",
  },
  button: {
    padding: "9px 14px",
    borderRadius: 6,
    border: "1px solid #cbd5e1",
    cursor: "pointer",
    background: "#fff",
    marginRight: 8,
  },
  primary: {
    background: "#243b70",
    color: "#fff",
    border: "1px solid #243b70",
  },
  input: {
    padding: 8,
    border: "1px solid #cbd5e1",
    borderRadius: 5,
    width: "100%",
    boxSizing: "border-box",
  },
  table: { width: "100%", borderCollapse: "collapse", fontSize: 13 },
  cell: { borderBottom: "1px solid #e5e7eb", padding: 10, textAlign: "left" },
  muted: { color: "#64748b", fontSize: 13 },
};

function parseCSV(text) {
  const rows = [];
  let row = [];
  let value = "";
  let quoted = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];

    if (char === '"') {
      if (quoted && text[i + 1] === '"') {
        value += '"';
        i++;
      } else {
        quoted = !quoted;
      }
    } else if (char === "," && !quoted) {
      row.push(value);
      value = "";
    } else if ((char === "\n" || char === "\r") && !quoted) {
      if (char === "\r" && text[i + 1] === "\n") i++;
      row.push(value);
      if (row.some((cell) => cell.trim() !== "")) rows.push(row);
      row = [];
      value = "";
    } else {
      value += char;
    }
  }

  if (quoted) throw new Error("CSV contains an unclosed quoted field.");

  row.push(value);
  if (row.some((cell) => cell.trim() !== "")) rows.push(row);

  if (!rows.length) throw new Error("The uploaded file is empty.");

  const headers = rows[0].map((header) => header.trim());

  if (headers.some((header) => !header)) {
    throw new Error("Every CSV column must have a header.");
  }

  if (
    new Set(headers.map((header) => header.toLowerCase())).size !==
    headers.length
  ) {
    throw new Error("Duplicate CSV headers are not supported.");
  }

  const records = rows.slice(1).map((cells, index) => {
    if (cells.length !== headers.length) {
      throw new Error(`Row ${index + 2} has an incorrect number of columns.`);
    }
    return Object.fromEntries(headers.map((header, i) => [header, cells[i]]));
  });

  if (!records.length)
    throw new Error("The CSV file contains headers but no records.");

  return { headers, records };
}

function transformValue(value, transform) {
  const original = String(value ?? "");

  switch (transform) {
    case "trim":
      return original.trim();
    case "lowercase":
      return original.trim().toLowerCase();
    case "number":
      return original.trim() === "" ? "" : Number(original);
    default:
      return original;
  }
}

function getValidationErrors(record) {
  const errors = [];

  if (!String(record.name ?? "").trim()) {
    errors.push("Name is required.");
  }

  const email = String(record.email ?? "").trim();

  if (!email) {
    errors.push("Email is required.");
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.push("Email address is invalid.");
  }

  const age = String(record.age ?? "").trim();

  if (age !== "") {
    const numericAge = Number(age);

    if (!Number.isSafeInteger(numericAge) || numericAge < 0) {
      errors.push("Age must be a non-negative integer.");
    }
  }

  return errors;
}

function downloadCSV(filename, rows) {
  const escape = (value) => {
    const text = String(value ?? "");
    return `"${text.replace(/"/g, '""')}"`;
  };

  const csv = rows.map((row) => row.map(escape).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");

  anchor.href = url;
  anchor.download = filename;
  anchor.click();

  URL.revokeObjectURL(url);
}

export function App() {
  const fileInput = useRef(null);

  const [file, setFile] = useState(null);
  const [headers, setHeaders] = useState([]);
  const [sourceRows, setSourceRows] = useState([]);
  const [mappings, setMappings] = useState({});
  const [transforms, setTransforms] = useState({});
  const [importedRecords, setImportedRecords] = useState(initialRecords);
  const [history, setHistory] = useState([]);
  const [dryRunResult, setDryRunResult] = useState(null);
  const [selectedPage, setSelectedPage] = useState(0);
  const [selectedReport, setSelectedReport] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [dragging, setDragging] = useState(false);

  const pageSize = 5;

  function invalidateDryRun() {
    setDryRunResult(null);
    setSuccess("");
  }

  function handleFile(fileObject) {
    setError("");
    setSuccess("");
    setDryRunResult(null);

    if (!fileObject) return;

    if (!fileObject.name.toLowerCase().endsWith(".csv")) {
      setError("Please upload a CSV file.");
      return;
    }

    if (fileObject.size > 5 * 1024 * 1024) {
      setError("File size must not exceed 5 MB.");
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      try {
        const parsed = parseCSV(String(reader.result ?? ""));
        const nextMappings = {};

        TARGETS.forEach((target) => {
          const matchingHeader = parsed.headers.find(
            (header) => header.toLowerCase() === target,
          );
          nextMappings[target] = matchingHeader || "";
        });

        setFile(fileObject);
        setHeaders(parsed.headers);
        setSourceRows(parsed.records);
        setMappings(nextMappings);
        setTransforms({});
        setSelectedPage(0);
      } catch (err) {
        setError(err.message);
        setFile(null);
        setHeaders([]);
        setSourceRows([]);
        setMappings({});
        setTransforms({});
      }
    };

    reader.onerror = () => setError("Unable to read the uploaded file.");
    reader.readAsText(fileObject);
  }

  function updateMapping(target, source) {
    setMappings((previous) => ({ ...previous, [target]: source }));
    invalidateDryRun();
  }

  function updateTransform(target, transform) {
    setTransforms((previous) => ({ ...previous, [target]: transform }));
    invalidateDryRun();
  }

  const mappedRows = useMemo(() => {
    return sourceRows.map((source, index) => {
      const record = {};

      TARGETS.forEach((target) => {
        const sourceColumn = mappings[target];
        const raw = sourceColumn ? (source[sourceColumn] ?? "") : "";
        record[target] = transformValue(raw, transforms[target] || "none");
      });

      const errors = getValidationErrors(record);

      return {
        id: index + 1,
        source,
        record,
        errors,
        duplicate: false,
      };
    });
  }, [sourceRows, mappings, transforms]);

  const duplicateRows = useMemo(() => {
    const seen = new Set();

    return mappedRows.map((row) => {
      const email = String(row.record.email ?? "")
        .trim()
        .toLowerCase();
      const duplicate =
        Boolean(email) &&
        (seen.has(email) ||
          importedRecords.some(
            (record) =>
              String(record.email ?? "")
                .trim()
                .toLowerCase() === email,
          ));

      if (email) seen.add(email);

      return { ...row, duplicate };
    });
  }, [mappedRows, importedRecords]);

  const summary = useMemo(() => {
    const invalid = duplicateRows.filter((row) => row.errors.length > 0).length;
    const duplicates = duplicateRows.filter((row) => row.duplicate).length;
    const eligible = duplicateRows.filter(
      (row) => !row.errors.length && !row.duplicate,
    ).length;

    return {
      total: duplicateRows.length,
      invalid,
      duplicates,
      eligible,
    };
  }, [duplicateRows]);

  const visibleRows = duplicateRows.slice(
    selectedPage * pageSize,
    (selectedPage + 1) * pageSize,
  );

  const canCommit =
    dryRunResult &&
    dryRunResult.signature ===
      JSON.stringify({
        mappings,
        transforms,
        sourceRows,
        importedRecords,
      }) &&
    dryRunResult.eligible > 0 &&
    file;

  function runDryRun() {
    if (!file || !sourceRows.length) {
      setError("Upload a CSV file before running a dry run.");
      return;
    }

    setError("");

    const signature = JSON.stringify({
      mappings,
      transforms,
      sourceRows,
      importedRecords,
    });

    setDryRunResult({
      ...summary,
      signature,
      createdAt: new Date().toISOString(),
    });

    setSuccess("Dry run completed. No records were modified.");
  }

  function commitImport() {
    if (!canCommit) {
      setError("Run a fresh dry run before committing.");
      return;
    }

    const eligibleRows = duplicateRows.filter(
      (row) => !row.errors.length && !row.duplicate,
    );

    if (!eligibleRows.length) return;

    const id = `IMP-${Date.now()}`;
    const snapshot = [...importedRecords];

    const imported = eligibleRows.map((row) => ({
      ...row.record,
      importId: id,
    }));

    const entry = {
      id,
      filename: file.name,
      timestamp: new Date().toISOString(),
      status: "Committed",
      total: summary.total,
      imported: imported.length,
      invalid: summary.invalid,
      duplicates: summary.duplicates,
      records: imported,
      snapshot,
    };

    setImportedRecords((previous) => [...previous, ...imported]);
    setHistory((previous) => [entry, ...previous]);
    setDryRunResult(null);
    setSuccess(`${imported.length} records imported successfully.`);
    setError("");
  }

  function rollbackImport() {
    const latest = history.find((entry) => entry.status === "Committed");

    if (!latest) {
      setError("There is no committed import available to rollback.");
      return;
    }

    setImportedRecords(latest.snapshot);

    setHistory((previous) =>
      previous.map((entry) =>
        entry.id === latest.id
          ? {
              ...entry,
              status: "Rolled back",
              rolledBackAt: new Date().toISOString(),
            }
          : entry,
      ),
    );

    setDryRunResult(null);
    setSuccess(`Import ${latest.id} was rolled back.`);
    setError("");
  }

  function resetFile() {
    setFile(null);
    setHeaders([]);
    setSourceRows([]);
    setMappings({});
    setTransforms({});
    setDryRunResult(null);
    setSelectedPage(0);
    setError("");
    setSuccess("");
    if (fileInput.current) fileInput.current.value = "";
  }

  function reportRows(entry) {
    return [
      ["Import ID", entry.id],
      ["Filename", entry.filename],
      ["Timestamp", entry.timestamp],
      ["Status", entry.status],
      ["Total Rows", entry.total],
      ["Imported Rows", entry.imported],
      ["Invalid Rows", entry.invalid],
      ["Duplicate Rows", entry.duplicates],
    ];
  }

  return (
    <main data-testid="data-import" style={styles.page}>
      <header style={{ marginBottom: 24 }}>
        <p style={styles.muted}>DATA MANAGEMENT / IMPORT CENTER</p>
        <h1>Data Import</h1>
        <p style={styles.muted}>
          Upload, validate, transform, and manage your imported records.
        </p>
        <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
          <span>
            Imported records: <strong>{importedRecords.length}</strong>
          </span>
          <span>
            Import jobs: <strong>{history.length}</strong>
          </span>
        </div>
      </header>

      {error && (
        <div role="alert" style={{ ...styles.card, color: "#b91c1c" }}>
          {error}
        </div>
      )}

      {success && (
        <div role="status" style={{ ...styles.card, color: "#15803d" }}>
          {success}
        </div>
      )}

      <section style={styles.card}>
        <h2>1. Upload file</h2>
        <div
          data-testid="file-upload"
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => {
            event.preventDefault();
            setDragging(false);
            handleFile(event.dataTransfer.files?.[0]);
          }}
          style={{
            padding: 28,
            textAlign: "center",
            border: `2px dashed ${dragging ? "#243b70" : "#cbd5e1"}`,
            borderRadius: 8,
            background: dragging ? "#eef2ff" : "#f8fafc",
          }}
        >
          <h3>Upload your CSV file</h3>
          <p style={styles.muted}>
            Drag and drop a file here, or select a file.
          </p>
          <input
            ref={fileInput}
            aria-label="Upload CSV file"
            type="file"
            accept=".csv,text/csv"
            onChange={(event) => handleFile(event.target.files?.[0])}
          />
        </div>

        {file && (
          <div style={{ marginTop: 14 }}>
            <strong>{file.name}</strong>
            <p style={styles.muted}>
              {(file.size / 1024).toFixed(2)} KB · {sourceRows.length} records ·{" "}
              {headers.length} columns
            </p>
            <button style={styles.button} onClick={resetFile}>
              Remove file
            </button>
          </div>
        )}
      </section>

      {file && (
        <>
          <section data-testid="column-mapping" style={styles.card}>
            <h2>2. Column mapping</h2>
            <p style={styles.muted}>
              Match source columns with the fields in your destination dataset.
            </p>

            {TARGETS.map((target) => (
              <div
                key={target}
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: 12,
                  marginBottom: 14,
                  alignItems: "center",
                }}
              >
                <label htmlFor={`mapping-${target}`}>
                  <strong>{target}</strong>
                  {target === "name" || target === "email" ? " *" : ""}
                </label>
                <select
                  id={`mapping-${target}`}
                  aria-label={`Map ${target}`}
                  value={mappings[target] || ""}
                  onChange={(event) =>
                    updateMapping(target, event.target.value)
                  }
                  style={styles.input}
                >
                  <option value="">Not mapped</option>
                  {headers.map((header) => {
                    const usedElsewhere = TARGETS.some(
                      (other) => other !== target && mappings[other] === header,
                    );

                    return (
                      <option
                        key={header}
                        value={header}
                        disabled={usedElsewhere}
                      >
                        {header}
                      </option>
                    );
                  })}
                </select>
              </div>
            ))}
          </section>

          <section data-testid="transformation-debugger" style={styles.card}>
            <h2>3. Transformation debugger</h2>
            <p style={styles.muted}>
              Configure transformations and inspect original and transformed
              values.
            </p>

            {TARGETS.map((target) => (
              <div key={target} style={{ marginBottom: 16 }}>
                <label htmlFor={`transform-${target}`}>
                  <strong>{target}</strong>
                </label>
                <select
                  id={`transform-${target}`}
                  aria-label={`Transform ${target}`}
                  value={transforms[target] || "none"}
                  onChange={(event) =>
                    updateTransform(target, event.target.value)
                  }
                  style={{ ...styles.input, marginTop: 6 }}
                >
                  {TRANSFORMS.map((transform) => (
                    <option key={transform} value={transform}>
                      {transform}
                    </option>
                  ))}
                </select>

                {mappings[target] && (
                  <p style={styles.muted}>
                    Original:{" "}
                    {String(sourceRows[0]?.[mappings[target]] ?? "(empty)")}
                    {" → "}
                    Transformed:{" "}
                    {String(
                      transformValue(
                        sourceRows[0]?.[mappings[target]],
                        transforms[target] || "none",
                      ),
                    )}
                  </p>
                )}
              </div>
            ))}
          </section>

          <section data-testid="duplicate-detection" style={styles.card}>
            <h2>4. Duplicate detection</h2>
            <p style={styles.muted}>
              Duplicate matching uses normalized email addresses.
            </p>
            <p>
              Duplicate rows: <strong>{summary.duplicates}</strong>
            </p>
            <p>
              Existing records: <strong>{importedRecords.length}</strong>
            </p>
          </section>

          <section data-testid="import-preview" style={styles.card}>
            <h2>5. Data preview and validation</h2>
            <p style={styles.muted}>
              Showing {visibleRows.length} of {duplicateRows.length} records.
            </p>

            <div style={{ overflowX: "auto" }}>
              <table style={styles.table}>
                <thead>
                  <tr>
                    {["Row", ...TARGETS, "Status", "Validation"].map(
                      (column) => (
                        <th key={column} style={styles.cell}>
                          {column}
                        </th>
                      ),
                    )}
                  </tr>
                </thead>
                <tbody>
                  {visibleRows.map((row) => (
                    <tr key={row.id}>
                      <td style={styles.cell}>{row.id}</td>
                      {TARGETS.map((target) => (
                        <td key={target} style={styles.cell}>
                          {String(row.record[target] ?? "") || "—"}
                        </td>
                      ))}
                      <td style={styles.cell}>
                        {row.duplicate
                          ? "Duplicate"
                          : row.errors.length
                            ? "Invalid"
                            : "Valid"}
                      </td>
                      <td style={styles.cell}>
                        {[
                          ...row.errors,
                          ...(row.duplicate
                            ? ["Duplicate email address."]
                            : []),
                        ].join(" ") || "No errors"}
                      </td>
                    </tr>
                  ))}
                  {!visibleRows.length && (
                    <tr>
                      <td colSpan={7} style={styles.cell}>
                        No records available.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div style={{ marginTop: 14 }}>
              <button
                style={styles.button}
                disabled={selectedPage === 0}
                onClick={() => setSelectedPage((page) => page - 1)}
              >
                Previous
              </button>
              <span>
                {" "}
                Page {selectedPage + 1} of{" "}
                {Math.max(1, Math.ceil(duplicateRows.length / pageSize))}{" "}
              </span>
              <button
                style={styles.button}
                disabled={(selectedPage + 1) * pageSize >= duplicateRows.length}
                onClick={() => setSelectedPage((page) => page + 1)}
              >
                Next
              </button>
            </div>
          </section>

          <section style={styles.card}>
            <h2>6. Dry run and commit</h2>
            <p style={styles.muted}>
              Evaluate the import before changing the destination dataset.
            </p>

            <div style={{ display: "flex", flexWrap: "wrap", gap: 20 }}>
              {[
                ["Total rows", summary.total],
                ["Eligible", summary.eligible],
                ["Invalid", summary.invalid],
                ["Duplicates", summary.duplicates],
              ].map(([label, value]) => (
                <div key={label}>
                  <p style={styles.muted}>{label}</p>
                  <strong style={{ fontSize: 22 }}>{value}</strong>
                </div>
              ))}
            </div>

            <div style={{ marginTop: 18 }}>
              <button
                data-testid="dry-run"
                style={{ ...styles.button, ...styles.primary }}
                onClick={runDryRun}
              >
                Run dry run
              </button>
              <button
                data-testid="commit-import"
                style={{ ...styles.button, ...styles.primary }}
                disabled={!canCommit}
                onClick={commitImport}
              >
                Commit import
              </button>
            </div>

            {dryRunResult && (
              <div role="status" style={{ marginTop: 16 }}>
                <strong>Dry run completed</strong>
                <p>Total: {dryRunResult.total}</p>
                <p>Eligible: {dryRunResult.eligible}</p>
                <p>Invalid: {dryRunResult.invalid}</p>
                <p>Duplicates: {dryRunResult.duplicates}</p>
              </div>
            )}
          </section>
        </>
      )}

      <section data-testid="import-history" style={styles.card}>
        <h2>7. Import history and reports</h2>
        <div style={{ marginBottom: 16 }}>
          <button
            data-testid="rollback-import"
            style={styles.button}
            disabled={!history.some((entry) => entry.status === "Committed")}
            onClick={rollbackImport}
          >
            Rollback latest commit
          </button>
        </div>

        <div style={{ overflowX: "auto" }}>
          <table style={styles.table}>
            <thead>
              <tr>
                {[
                  "Import ID",
                  "Filename",
                  "Date",
                  "Status",
                  "Total",
                  "Imported",
                  "Invalid",
                  "Duplicates",
                  "Report",
                ].map((column) => (
                  <th key={column} style={styles.cell}>
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {history.map((entry) => (
                <tr key={entry.id}>
                  <td style={styles.cell}>{entry.id}</td>
                  <td style={styles.cell}>{entry.filename}</td>
                  <td style={styles.cell}>
                    {new Date(entry.timestamp).toLocaleString()}
                  </td>
                  <td style={styles.cell}>{entry.status}</td>
                  <td style={styles.cell}>{entry.total}</td>
                  <td style={styles.cell}>{entry.imported}</td>
                  <td style={styles.cell}>{entry.invalid}</td>
                  <td style={styles.cell}>{entry.duplicates}</td>
                  <td style={styles.cell}>
                    <button
                      style={styles.button}
                      onClick={() => setSelectedReport(entry)}
                    >
                      View
                    </button>
                    <button
                      style={styles.button}
                      onClick={() =>
                        downloadCSV(`${entry.id}-report.csv`, reportRows(entry))
                      }
                    >
                      Download
                    </button>
                  </td>
                </tr>
              ))}
              {!history.length && (
                <tr>
                  <td colSpan={9} style={styles.cell}>
                    No imports have been committed.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {selectedReport && (
          <div
            data-testid="import-report"
            style={{
              marginTop: 18,
              padding: 16,
              background: "#f8fafc",
              borderRadius: 8,
            }}
          >
            <h3>Import report: {selectedReport.id}</h3>
            {reportRows(selectedReport).map(([label, value]) => (
              <p key={label}>
                <strong>{label}:</strong> {value}
              </p>
            ))}
            <button
              style={styles.button}
              onClick={() => setSelectedReport(null)}
            >
              Close report
            </button>
          </div>
        )}
      </section>
    </main>
  );
}

export default App;
