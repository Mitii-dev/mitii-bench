import { useMemo, useState } from "react";

const SYSTEM_A = [
  {
    id: "A-1001",
    name: "Maya Chen",
    email: "maya.chen@example.com",
    phone: "555-0101",
    amount: 1250,
    status: "Paid",
    source: "System A",
    file: "system-a-november.csv",
  },
  {
    id: "A-1002",
    name: "Jordan Lee",
    email: "jordan.lee@example.com",
    phone: "555-0102",
    amount: 840,
    status: "Pending",
    source: "System A",
    file: "system-a-november.csv",
  },
  {
    id: "A-1003",
    name: "Sam Rivera",
    email: "sam.rivera@example.com",
    phone: "555-0103",
    amount: 420,
    status: "Paid",
    source: "System A",
    file: "system-a-november.csv",
  },
  {
    id: "A-1004",
    name: "Taylor Brooks",
    email: "taylor.brooks@example.com",
    phone: "555-0104",
    amount: 600,
    status: "Pending",
    source: "System A",
    file: "system-a-november.csv",
  },
];

const SYSTEM_B = [
  {
    id: "B-501",
    name: "Maya Chen",
    email: "maya.chen@example.com",
    phone: "555-0101",
    amount: 1250,
    status: "Paid",
    source: "System B",
    file: "system-b-november.csv",
  },
  {
    id: "B-502",
    name: "Jordan Lee",
    email: "jordan.lee@legacy.example.com",
    phone: "555-0102",
    amount: 840.5,
    status: "Pending",
    source: "System B",
    file: "system-b-november.csv",
  },
  {
    id: "B-503",
    name: "Sam Rivera",
    email: "sam.r@legacy.example.com",
    phone: "555-0103",
    amount: 425,
    status: "Paid",
    source: "System B",
    file: "system-b-november.csv",
  },
  {
    id: "B-504",
    name: "Casey Morgan",
    email: "casey.morgan@example.com",
    phone: "555-0199",
    amount: 300,
    status: "Pending",
    source: "System B",
    file: "system-b-november.csv",
  },
];

const FIELDS = ["name", "email", "phone", "amount", "status"];

const initialPairs = [
  {
    id: "PAIR-001",
    a: SYSTEM_A[0],
    b: SYSTEM_B[0],
    type: "Exact",
  },
  {
    id: "PAIR-002",
    a: SYSTEM_A[1],
    b: SYSTEM_B[1],
    type: "Partial",
  },
  {
    id: "PAIR-003",
    a: SYSTEM_A[2],
    b: SYSTEM_B[2],
    type: "Partial",
  },
  {
    id: "PAIR-004",
    a: SYSTEM_A[3],
    b: null,
    type: "Unmatched",
  },
  {
    id: "PAIR-005",
    a: null,
    b: SYSTEM_B[3],
    type: "Unmatched",
  },
];

const styles = {
  page: {
    minHeight: "100vh",
    background: "#f4f6fa",
    color: "#172033",
    padding: 24,
    fontFamily: "Inter, Arial, sans-serif",
  },
  container: { maxWidth: 1240, margin: "0 auto" },
  panel: {
    background: "#fff",
    border: "1px solid #e1e6ef",
    borderRadius: 12,
    padding: 18,
    marginBottom: 16,
  },
  muted: { color: "#64748b", fontSize: 13 },
  button: {
    border: "1px solid #cbd5e1",
    borderRadius: 7,
    padding: "8px 12px",
    background: "#fff",
    cursor: "pointer",
    fontWeight: 600,
  },
  primary: {
    border: "1px solid #2448a5",
    borderRadius: 7,
    padding: "9px 14px",
    background: "#2448a5",
    color: "#fff",
    cursor: "pointer",
    fontWeight: 600,
  },
  input: {
    border: "1px solid #cbd5e1",
    borderRadius: 6,
    padding: 8,
    width: "100%",
    boxSizing: "border-box",
  },
  label: {
    display: "block",
    fontSize: 12,
    color: "#475569",
    marginBottom: 5,
    fontWeight: 600,
  },
};

function normalize(value) {
  return String(value ?? "")
    .trim()
    .toLowerCase();
}

function formatValue(value) {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "number") {
    return value.toLocaleString("en-US", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    });
  }
  return String(value);
}

function getInitialChoices(pair) {
  const choices = {};
  FIELDS.forEach((field) => {
    choices[field] =
      pair.a && pair.b && pair.a[field] === pair.b[field] ? "same" : "A";
  });
  return choices;
}

function Stat({ label, value, testId }) {
  return (
    <div
      style={{
        border: "1px solid #e2e8f0",
        borderRadius: 9,
        padding: 14,
        background: "#fff",
      }}
    >
      <div style={styles.muted}>{label}</div>
      <strong data-testid={testId} style={{ fontSize: 25 }}>
        {value}
      </strong>
    </div>
  );
}

export function App() {
  const [pairs, setPairs] = useState(initialPairs);
  const [selectedId, setSelectedId] = useState("PAIR-001");
  const [filter, setFilter] = useState("All");
  const [choices, setChoices] = useState(() =>
    Object.fromEntries(
      initialPairs.map((pair) => [pair.id, getInitialChoices(pair)]),
    ),
  );
  const [manualValues, setManualValues] = useState({});
  const [audit, setAudit] = useState([]);
  const [report, setReport] = useState(null);
  const [notice, setNotice] = useState("");

  const selected = pairs.find((pair) => pair.id === selectedId) ?? null;

  const counts = useMemo(() => {
    return {
      total: pairs.length,
      exact: pairs.filter((pair) => pair.type === "Exact").length,
      partial: pairs.filter((pair) => pair.type === "Partial").length,
      unmatched: pairs.filter((pair) => pair.type === "Unmatched").length,
      resolved: pairs.filter((pair) => pair.resolved).length,
    };
  }, [pairs]);

  const visiblePairs = useMemo(() => {
    return pairs.filter((pair) => {
      if (filter === "All") return true;
      if (filter === "Resolved") return Boolean(pair.resolved);
      if (filter === "Unresolved") return !pair.resolved;
      return pair.type === filter;
    });
  }, [pairs, filter]);

  function updateChoice(field, value) {
    setChoices((current) => ({
      ...current,
      [selected.id]: {
        ...(current[selected.id] ?? {}),
        [field]: value,
      },
    }));
    setReport(null);
  }

  function updateManualValue(field, value) {
    setManualValues((current) => ({
      ...current,
      [selected.id]: {
        ...(current[selected.id] ?? {}),
        [field]: value,
      },
    }));
    setReport(null);
  }

  function applyResolution() {
    if (!selected || !selected.a || !selected.b) {
      setNotice("A resolution requires records from both systems.");
      return;
    }

    if (selected.resolved) {
      setNotice("This record pair has already been resolved.");
      return;
    }

    const pairChoices = choices[selected.id] ?? {};
    const pairManual = manualValues[selected.id] ?? {};
    const resolvedValues = {};
    const changedFields = [];

    FIELDS.forEach((field) => {
      const choice = pairChoices[field] ?? "A";
      let value;

      if (choice === "B") value = selected.b[field];
      else if (choice === "Manual") value = pairManual[field] ?? "";
      else value = selected.a[field];

      resolvedValues[field] = value;

      if (
        (choice !== "same" && String(value) !== String(selected.a[field])) ||
        (choice !== "same" && String(value) !== String(selected.b[field]))
      ) {
        changedFields.push({
          field,
          selectedFrom: choice,
          value: formatValue(value),
        });
      }
    });

    const timestamp = new Date().toISOString();
    const entry = {
      id: `AUD-${Date.now()}`,
      pairId: selected.id,
      recordA: selected.a.id,
      recordB: selected.b.id,
      changedFields,
      values: resolvedValues,
      timestamp,
      action: "Resolution applied",
    };

    setPairs((current) =>
      current.map((pair) =>
        pair.id === selected.id
          ? { ...pair, resolved: true, resolvedValues }
          : pair,
      ),
    );
    setAudit((current) => [entry, ...current]);
    setNotice(`Resolution applied to ${selected.id}.`);
    setReport(null);
  }

  function generateReport() {
    const reportData = {
      generatedAt: new Date().toISOString(),
      totals: {
        total: counts.total,
        exact: counts.exact,
        partial: counts.partial,
        unmatched: counts.unmatched,
        resolved: counts.resolved,
        unresolved: counts.total - counts.resolved,
      },
      audit: audit.map((entry) => ({ ...entry })),
    };

    setReport(reportData);
    setNotice("Audit report generated.");
  }

  function exportReport() {
    if (!report) return;

    const content = JSON.stringify(report, null, 2);
    const blob = new Blob([content], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "reconciliation-audit-report.json";
    anchor.click();
    URL.revokeObjectURL(url);
  }

  function selectFilter(value) {
    setFilter(value);
    setNotice("");
  }

  const fieldChoice = (field) => choices[selected?.id]?.[field] ?? "A";

  return (
    <main style={styles.page} data-testid="reconciliation-workspace">
      <div style={styles.container}>
        <header
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 16,
            flexWrap: "wrap",
            marginBottom: 20,
          }}
        >
          <div>
            <div style={{ ...styles.muted, marginBottom: 5 }}>
              DATA OPERATIONS / QUALITY CONTROL
            </div>
            <h1 style={{ margin: 0, fontSize: 28 }}>Data Reconciliation</h1>
            <p style={styles.muted}>
              Compare source records, resolve discrepancies, and maintain an
              audit trail.
            </p>
          </div>
          <button
            type="button"
            style={styles.primary}
            data-testid="generate-report"
            onClick={generateReport}
          >
            Generate audit report
          </button>
        </header>

        <section style={styles.panel} data-testid="reconciliation-summary">
          <h2 style={{ fontSize: 17, marginTop: 0 }}>
            Reconciliation overview
          </h2>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(145px, 1fr))",
              gap: 12,
            }}
          >
            <Stat
              label="Record pairs"
              value={counts.total}
              testId="total-records"
            />
            <Stat
              label="Exact matches"
              value={counts.exact}
              testId="exact-match-count"
            />
            <Stat
              label="Partial matches"
              value={counts.partial}
              testId="partial-match-count"
            />
            <Stat
              label="Unmatched"
              value={counts.unmatched}
              testId="unmatched-count"
            />
            <Stat
              label="Resolved"
              value={counts.resolved}
              testId="resolved-count"
            />
          </div>
        </section>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "minmax(260px, 0.85fr) minmax(0, 1.6fr)",
            gap: 16,
            alignItems: "start",
          }}
        >
          <section style={styles.panel}>
            <h2 style={{ fontSize: 17, marginTop: 0 }}>Reconciliation queue</h2>
            <label htmlFor="match-filter" style={styles.label}>
              Filter records
            </label>
            <select
              id="match-filter"
              data-testid="match-filter"
              value={filter}
              onChange={(event) => selectFilter(event.target.value)}
              style={{ ...styles.input, marginBottom: 14 }}
            >
              {[
                "All",
                "Exact",
                "Partial",
                "Unmatched",
                "Resolved",
                "Unresolved",
              ].map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>

            <div data-testid="reconciliation-list">
              {visiblePairs.length === 0 ? (
                <p role="status" style={styles.muted}>
                  No reconciliation entries match this filter.
                </p>
              ) : (
                visiblePairs.map((pair) => (
                  <button
                    type="button"
                    key={pair.id}
                    data-testid="reconciliation-item"
                    aria-pressed={selectedId === pair.id}
                    onClick={() => {
                      setSelectedId(pair.id);
                      setNotice("");
                    }}
                    style={{
                      display: "block",
                      width: "100%",
                      textAlign: "left",
                      padding: 12,
                      marginBottom: 8,
                      borderRadius: 8,
                      border:
                        selectedId === pair.id
                          ? "2px solid #3158b8"
                          : "1px solid #e2e8f0",
                      background: selectedId === pair.id ? "#f1f5ff" : "#fff",
                      cursor: "pointer",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        gap: 8,
                      }}
                    >
                      <strong style={{ color: "#172033" }}>{pair.id}</strong>
                      <span style={styles.muted}>
                        {pair.resolved ? "Resolved" : pair.type}
                      </span>
                    </div>
                    <div style={{ ...styles.muted, marginTop: 5 }}>
                      {pair.a?.name ?? "No System A record"}
                    </div>
                    <div style={styles.muted}>
                      {pair.b?.name ?? "No System B record"}
                    </div>
                  </button>
                ))
              )}
            </div>
          </section>

          <section style={styles.panel} data-testid="comparison-panel">
            <h2 style={{ fontSize: 17, marginTop: 0 }}>Record comparison</h2>

            {!selected ? (
              <p style={styles.muted}>Select a reconciliation entry.</p>
            ) : (
              <>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    flexWrap: "wrap",
                    gap: 8,
                    marginBottom: 14,
                  }}
                >
                  <div>
                    <strong>{selected.id}</strong>
                    <div style={styles.muted}>
                      {selected.type} match ·{" "}
                      {selected.resolved ? "Resolved" : "Awaiting resolution"}
                    </div>
                  </div>
                  {selected.resolved && (
                    <span
                      style={{
                        background: "#dcfce7",
                        color: "#166534",
                        borderRadius: 20,
                        padding: "5px 10px",
                        fontSize: 12,
                      }}
                    >
                      Resolved
                    </span>
                  )}
                </div>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: 12,
                    marginBottom: 18,
                  }}
                >
                  <div
                    data-testid="provenance-system-a"
                    style={{
                      border: "1px solid #e2e8f0",
                      padding: 12,
                      borderRadius: 8,
                    }}
                  >
                    <strong>System A</strong>
                    <div style={styles.muted}>
                      {selected.a
                        ? `${selected.a.id} · ${selected.a.file}`
                        : "No matching source record"}
                    </div>
                  </div>
                  <div
                    data-testid="provenance-system-b"
                    style={{
                      border: "1px solid #e2e8f0",
                      padding: 12,
                      borderRadius: 8,
                    }}
                  >
                    <strong>System B</strong>
                    <div style={styles.muted}>
                      {selected.b
                        ? `${selected.b.id} · ${selected.b.file}`
                        : "No matching source record"}
                    </div>
                  </div>
                </div>

                {selected.a && selected.b ? (
                  <>
                    <h3 style={{ fontSize: 15 }}>Field-level comparison</h3>
                    <div style={{ overflowX: "auto" }}>
                      <table
                        style={{
                          width: "100%",
                          borderCollapse: "collapse",
                          fontSize: 13,
                        }}
                      >
                        <thead>
                          <tr
                            style={{ background: "#f8fafc", textAlign: "left" }}
                          >
                            {[
                              "Field",
                              "System A",
                              "System B",
                              "Comparison",
                            ].map((heading) => (
                              <th
                                key={heading}
                                style={{
                                  padding: 10,
                                  borderBottom: "1px solid #e2e8f0",
                                }}
                              >
                                {heading}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {FIELDS.map((field) => {
                            const equal =
                              String(selected.a[field]) ===
                              String(selected.b[field]);

                            return (
                              <tr
                                key={field}
                                data-testid="field-comparison"
                                style={{
                                  background: equal ? "#f0fdf4" : "#fff7ed",
                                }}
                              >
                                <td style={{ padding: 10, fontWeight: 600 }}>
                                  {field}
                                </td>
                                <td style={{ padding: 10 }}>
                                  {formatValue(selected.a[field])}
                                </td>
                                <td style={{ padding: 10 }}>
                                  {formatValue(selected.b[field])}
                                </td>
                                <td style={{ padding: 10 }}>
                                  {equal ? "Equal" : "Different"}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>

                    <section style={{ marginTop: 20 }}>
                      <h3 style={{ fontSize: 15 }}>Resolve field conflicts</h3>
                      {selected.resolved ? (
                        <p role="status" style={{ color: "#166534" }}>
                          This record pair has been resolved. Its source values
                          and provenance remain available above.
                        </p>
                      ) : (
                        <>
                          {FIELDS.map((field) => (
                            <div
                              key={field}
                              data-testid="resolution-control"
                              style={{
                                display: "grid",
                                gridTemplateColumns:
                                  "100px minmax(120px, 1fr) minmax(120px, 1fr)",
                                gap: 10,
                                alignItems: "center",
                                marginBottom: 10,
                              }}
                            >
                              <strong style={{ fontSize: 13 }}>{field}</strong>
                              <select
                                aria-label={`Resolution for ${field}`}
                                value={fieldChoice(field)}
                                onChange={(event) =>
                                  updateChoice(field, event.target.value)
                                }
                                style={styles.input}
                              >
                                <option value="A">Use System A</option>
                                <option value="B">Use System B</option>
                                <option value="Manual">Manual value</option>
                              </select>
                              {fieldChoice(field) === "Manual" ? (
                                <input
                                  data-testid="manual-value"
                                  aria-label={`Manual value for ${field}`}
                                  value={
                                    manualValues[selected.id]?.[field] ?? ""
                                  }
                                  onChange={(event) =>
                                    updateManualValue(field, event.target.value)
                                  }
                                  style={styles.input}
                                />
                              ) : (
                                <span style={styles.muted}>
                                  {fieldChoice(field) === "B"
                                    ? formatValue(selected.b[field])
                                    : formatValue(selected.a[field])}
                                </span>
                              )}
                            </div>
                          ))}
                          <button
                            type="button"
                            data-testid="apply-resolution"
                            style={styles.primary}
                            onClick={applyResolution}
                          >
                            Apply resolution
                          </button>
                        </>
                      )}
                    </section>

                    {selected.resolved && (
                      <section style={{ marginTop: 18 }}>
                        <h3 style={{ fontSize: 15 }}>Resolved values</h3>
                        <ul>
                          {FIELDS.map((field) => (
                            <li key={field}>
                              <strong>{field}:</strong>{" "}
                              {formatValue(selected.resolvedValues?.[field])}
                            </li>
                          ))}
                        </ul>
                      </section>
                    )}
                  </>
                ) : (
                  <div
                    role="status"
                    style={{
                      padding: 14,
                      background: "#fffbeb",
                      borderRadius: 8,
                      color: "#92400e",
                    }}
                  >
                    This entry is unmatched. A counterpart is not available for
                    field-level comparison or conflict resolution.
                  </div>
                )}
              </>
            )}
          </section>
        </div>

        {notice && (
          <p role="status" style={{ color: "#334155" }}>
            {notice}
          </p>
        )}

        <section style={styles.panel} data-testid="audit-history">
          <h2 style={{ fontSize: 17, marginTop: 0 }}>Audit history</h2>
          {audit.length === 0 ? (
            <p style={styles.muted}>
              No resolution activity has been recorded.
            </p>
          ) : (
            <div>
              {audit.map((entry) => (
                <article
                  key={entry.id}
                  style={{
                    borderTop: "1px solid #e2e8f0",
                    padding: "12px 0",
                  }}
                >
                  <strong>
                    {entry.action}: {entry.pairId}
                  </strong>
                  <div style={styles.muted}>
                    {entry.recordA} ↔ {entry.recordB} ·{" "}
                    {new Date(entry.timestamp).toLocaleString()}
                  </div>
                  <ul style={{ marginBottom: 0 }}>
                    {entry.changedFields.map((change) => (
                      <li key={change.field}>
                        {change.field}: {change.value} ({change.selectedFrom})
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          )}
        </section>

        {report && (
          <section
            style={styles.panel}
            data-testid="audit-report"
            aria-live="polite"
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 12,
                flexWrap: "wrap",
              }}
            >
              <div>
                <h2 style={{ fontSize: 17, margin: 0 }}>Audit report</h2>
                <p style={styles.muted}>
                  Generated {new Date(report.generatedAt).toLocaleString()}
                </p>
              </div>
              <button
                type="button"
                style={styles.button}
                onClick={exportReport}
              >
                Export JSON
              </button>
            </div>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))",
                gap: 10,
                marginTop: 12,
              }}
            >
              {Object.entries(report.totals).map(([key, value]) => (
                <div
                  key={key}
                  style={{
                    background: "#f8fafc",
                    padding: 10,
                    borderRadius: 7,
                  }}
                >
                  <div style={styles.muted}>{key}</div>
                  <strong>{value}</strong>
                </div>
              ))}
            </div>
            <h3 style={{ fontSize: 14 }}>
              Resolution events: {report.audit.length}
            </h3>
            {report.audit.length === 0 ? (
              <p style={styles.muted}>No resolution events were recorded.</p>
            ) : (
              <ul>
                {report.audit.map((entry) => (
                  <li key={entry.id}>
                    {entry.pairId}: {entry.changedFields.length} changed fields
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
      </div>
    </main>
  );
}
