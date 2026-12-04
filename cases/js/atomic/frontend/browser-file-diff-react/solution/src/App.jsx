import { useState } from "react";

const MAX_EDIT_DISTANCE = 256;
const MAX_RENDERED_ROWS = 1000;

const styles = {
  page: {
    maxWidth: "1000px",
    margin: "32px auto",
    padding: "24px",
    fontFamily: "Arial, sans-serif",
    color: "#1f2937",
  },
  panel: {
    border: "1px solid #d1d5db",
    borderRadius: "10px",
    padding: "18px",
    marginTop: "18px",
  },
  fileGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
    gap: "16px",
  },
  fileInput: {
    display: "block",
    width: "100%",
    marginTop: "10px",
  },
  button: {
    padding: "11px 18px",
    marginTop: "18px",
    border: 0,
    borderRadius: "7px",
    background: "#2563eb",
    color: "white",
    fontWeight: 600,
    cursor: "pointer",
  },
  disabledButton: {
    background: "#9ca3af",
    cursor: "not-allowed",
  },
  status: {
    padding: "10px 12px",
    borderRadius: "7px",
    background: "#f3f4f6",
  },
  error: {
    padding: "10px 12px",
    borderRadius: "7px",
    background: "#fee2e2",
    color: "#991b1b",
  },
  diffContainer: {
    maxHeight: "560px",
    overflow: "auto",
    border: "1px solid #d1d5db",
    borderRadius: "8px",
    marginTop: "14px",
  },
  diffRow: {
    display: "grid",
    gridTemplateColumns: "48px 48px 90px minmax(0, 1fr)",
    gap: "8px",
    padding: "5px 10px",
    borderBottom: "1px solid #e5e7eb",
    fontFamily: "monospace",
    fontSize: "13px",
    whiteSpace: "pre",
  },
  lineNumber: {
    color: "#6b7280",
    textAlign: "right",
  },
  code: {
    overflowX: "auto",
  },
};

function splitLines(text) {
  if (text.length === 0) {
    return [];
  }

  return text.split(/\r\n|\n|\r/);
}

function fallbackDiff(oldLines, newLines) {
  let prefix = 0;

  while (
    prefix < oldLines.length &&
    prefix < newLines.length &&
    oldLines[prefix] === newLines[prefix]
  ) {
    prefix++;
  }

  let oldEnd = oldLines.length;
  let newEnd = newLines.length;

  while (
    oldEnd > prefix &&
    newEnd > prefix &&
    oldLines[oldEnd - 1] === newLines[newEnd - 1]
  ) {
    oldEnd--;
    newEnd--;
  }

  const operations = [];

  for (let i = 0; i < prefix; i++) {
    operations.push({ type: "unchanged", value: oldLines[i] });
  }

  for (let i = prefix; i < oldEnd; i++) {
    operations.push({ type: "removed", value: oldLines[i] });
  }

  for (let i = prefix; i < newEnd; i++) {
    operations.push({ type: "added", value: newLines[i] });
  }

  for (let i = oldEnd; i < oldLines.length; i++) {
    operations.push({ type: "unchanged", value: oldLines[i] });
  }

  return operations;
}

function backtrack(trace, oldLines, newLines) {
  let x = oldLines.length;
  let y = newLines.length;
  const operations = [];

  for (let d = trace.length - 1; d >= 0; d--) {
    const vector = trace[d];
    const diagonal = x - y;

    const left = vector.get(diagonal - 1) ?? Number.NEGATIVE_INFINITY;
    const right = vector.get(diagonal + 1) ?? Number.NEGATIVE_INFINITY;

    const previousDiagonal =
      diagonal === -d || (diagonal !== d && left < right)
        ? diagonal + 1
        : diagonal - 1;

    const previousX = vector.get(previousDiagonal) ?? 0;
    const previousY = previousX - previousDiagonal;

    while (x > previousX && y > previousY) {
      operations.push({
        type: "unchanged",
        value: oldLines[x - 1],
      });

      x--;
      y--;
    }

    if (d === 0) {
      break;
    }

    if (x === previousX) {
      y--;

      operations.push({
        type: "added",
        value: newLines[y],
      });
    } else {
      x--;

      operations.push({
        type: "removed",
        value: oldLines[x],
      });
    }
  }

  while (x > 0 && y > 0) {
    operations.push({
      type: "unchanged",
      value: oldLines[x - 1],
    });

    x--;
    y--;
  }

  while (x > 0) {
    x--;

    operations.push({
      type: "removed",
      value: oldLines[x],
    });
  }

  while (y > 0) {
    y--;

    operations.push({
      type: "added",
      value: newLines[y],
    });
  }

  return operations.reverse();
}

export function diffLines(oldText, newText) {
  const oldLines = splitLines(oldText);
  const newLines = splitLines(newText);

  const trace = [];
  const vector = new Map([[1, 0]]);
  const maxDistance = Math.min(
    oldLines.length + newLines.length,
    MAX_EDIT_DISTANCE,
  );

  let completed = false;

  for (let distance = 0; distance <= maxDistance; distance++) {
    trace.push(new Map(vector));

    for (let diagonal = -distance; diagonal <= distance; diagonal += 2) {
      const left = vector.get(diagonal - 1) ?? Number.NEGATIVE_INFINITY;
      const right = vector.get(diagonal + 1) ?? Number.NEGATIVE_INFINITY;

      let x;

      if (diagonal === -distance || (diagonal !== distance && left < right)) {
        x = vector.get(diagonal + 1) ?? 0;
      } else {
        x = (vector.get(diagonal - 1) ?? 0) + 1;
      }

      let y = x - diagonal;

      while (
        x < oldLines.length &&
        y < newLines.length &&
        oldLines[x] === newLines[y]
      ) {
        x++;
        y++;
      }

      vector.set(diagonal, x);

      if (x >= oldLines.length && y >= newLines.length) {
        completed = true;
        break;
      }
    }

    if (completed) {
      break;
    }
  }

  if (!completed) {
    return fallbackDiff(oldLines, newLines);
  }

  return backtrack(trace, oldLines, newLines);
}

function createDiffRows(operations) {
  let oldLine = 1;
  let newLine = 1;

  return operations.map((operation, index) => {
    const row = {
      id: index,
      type: operation.type,
      value: operation.value,
      oldLine: null,
      newLine: null,
    };

    if (operation.type === "unchanged") {
      row.oldLine = oldLine++;
      row.newLine = newLine++;
    } else if (operation.type === "removed") {
      row.oldLine = oldLine++;
    } else {
      row.newLine = newLine++;
    }

    return row;
  });
}

function formatBytes(bytes) {
  if (bytes < 1024) {
    return `${bytes} B`;
  }

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function summarize(rows) {
  return rows.reduce(
    (summary, row) => {
      summary[row.type]++;
      return summary;
    },
    { added: 0, removed: 0, unchanged: 0 },
  );
}

export function App() {
  const [fileA, setFileA] = useState(null);
  const [fileB, setFileB] = useState(null);
  const [comparison, setComparison] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const handleFileChange = (setter) => (event) => {
    const selectedFile = event.target.files?.[0] ?? null;

    setter(selectedFile);
    setComparison(null);
    setError("");
  };

  const handleCompare = async () => {
    if (!fileA || !fileB || busy) {
      return;
    }

    setBusy(true);
    setError("");
    setComparison(null);

    try {
      const [oldText, newText] = await Promise.all([
        fileA.text(),
        fileB.text(),
      ]);

      const operations = diffLines(oldText, newText);
      const rows = createDiffRows(operations);

      setComparison({
        rows,
        summary: summarize(rows),
        totalRows: rows.length,
      });
    } catch (readError) {
      setError(
        readError?.message || "Unable to read one or both selected files.",
      );
    } finally {
      setBusy(false);
    }
  };

  const visibleRows = comparison?.rows.slice(0, MAX_RENDERED_ROWS) ?? [];

  return (
    <main style={styles.page}>
      <h1>Local File Comparison Tool</h1>
      <p>
        Compare two text files locally and inspect their line-level differences.
      </p>

      <section style={styles.panel} aria-label="Select files">
        <div style={styles.fileGrid}>
          <div>
            <label htmlFor="file-a-input">Original file</label>

            <input
              id="file-a-input"
              data-testid="file-a-input"
              type="file"
              accept="text/*,.txt,.md,.json,.csv,.log"
              onChange={handleFileChange(setFileA)}
              style={styles.fileInput}
            />

            <p data-testid="file-a-name">
              {fileA
                ? `${fileA.name} (${formatBytes(fileA.size)})`
                : "No file selected"}
            </p>
          </div>

          <div>
            <label htmlFor="file-b-input">Modified file</label>

            <input
              id="file-b-input"
              data-testid="file-b-input"
              type="file"
              accept="text/*,.txt,.md,.json,.csv,.log"
              onChange={handleFileChange(setFileB)}
              style={styles.fileInput}
            />

            <p data-testid="file-b-name">
              {fileB
                ? `${fileB.name} (${formatBytes(fileB.size)})`
                : "No file selected"}
            </p>
          </div>
        </div>

        <button
          type="button"
          data-testid="compare-files"
          disabled={!fileA || !fileB || busy}
          onClick={handleCompare}
          style={{
            ...styles.button,
            ...(!fileA || !fileB || busy ? styles.disabledButton : {}),
          }}
        >
          {busy ? "Comparing..." : "Compare Files"}
        </button>
      </section>

      <p
        data-testid="comparison-status"
        role="status"
        aria-live="polite"
        style={styles.status}
      >
        {busy
          ? "Reading and comparing files..."
          : comparison
            ? "Comparison completed."
            : "Select two text files to compare."}
      </p>

      {error && (
        <p data-testid="file-error" role="alert" style={styles.error}>
          {error}
        </p>
      )}

      {comparison && (
        <section style={styles.panel} aria-label="Comparison results">
          <h2>Comparison Summary</h2>

          <div data-testid="diff-summary">
            <p>Added: {comparison.summary.added}</p>
            <p>Removed: {comparison.summary.removed}</p>
            <p>Unchanged: {comparison.summary.unchanged}</p>
            <p>Total diff rows: {comparison.totalRows}</p>
          </div>

          <h2>Line Differences</h2>

          <div
            data-testid="diff-output"
            style={styles.diffContainer}
            aria-label="Line differences"
          >
            {visibleRows.length === 0 ? (
              <p style={{ padding: "12px" }}>
                The selected files are identical.
              </p>
            ) : (
              visibleRows.map((row) => (
                <div
                  key={row.id}
                  data-testid="diff-line"
                  data-change={row.type}
                  style={{
                    ...styles.diffRow,
                    background:
                      row.type === "added"
                        ? "#dcfce7"
                        : row.type === "removed"
                          ? "#fee2e2"
                          : "#ffffff",
                  }}
                >
                  <span style={styles.lineNumber}>{row.oldLine ?? "—"}</span>

                  <span style={styles.lineNumber}>{row.newLine ?? "—"}</span>

                  <strong>
                    {row.type === "added"
                      ? "+"
                      : row.type === "removed"
                        ? "−"
                        : " "}
                  </strong>

                  <code style={styles.code}>{row.value || " "}</code>
                </div>
              ))
            )}
          </div>

          {comparison.totalRows > MAX_RENDERED_ROWS && (
            <p role="status">
              Showing the first {MAX_RENDERED_ROWS.toLocaleString()} of{" "}
              {comparison.totalRows.toLocaleString()} diff rows. Summary counts
              include all rows.
            </p>
          )}
        </section>
      )}
    </main>
  );
}
