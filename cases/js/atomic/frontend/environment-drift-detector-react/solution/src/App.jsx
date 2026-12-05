import { useState } from "react";

const SECRET_TERMS = [
  "secret",
  "token",
  "password",
  "api_key",
  "apikey",
  "private_key",
  "privatekey",
  "credential",
  "auth",
];

const MASK = "••••••";

function isSecretKey(key) {
  const normalized = key.toLowerCase();
  return SECRET_TERMS.some((term) => normalized.includes(term));
}

function parseEnv(text, label) {
  const values = new Map();
  const lines = text.split(/\r?\n/);

  for (let index = 0; index < lines.length; index += 1) {
    let line = lines[index].trim();

    if (!line || line.startsWith("#")) continue;

    if (line.startsWith("export ")) {
      line = line.slice(7).trim();
    }

    const separator = line.indexOf("=");

    if (separator < 1) {
      throw new Error(`${label}: invalid assignment on line ${index + 1}.`);
    }

    const key = line.slice(0, separator).trim();
    let value = line.slice(separator + 1).trim();

    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)) {
      throw new Error(`${label}: invalid key on line ${index + 1}.`);
    }

    if (values.has(key)) {
      throw new Error(`${label}: duplicate key "${key}" on line ${index + 1}.`);
    }

    const startsWithQuote = value.startsWith('"') || value.startsWith("'");
    const quote = value[0];

    if (startsWithQuote) {
      if (value.length < 2 || value[value.length - 1] !== quote) {
        throw new Error(`${label}: unmatched quote on line ${index + 1}.`);
      }

      value = value.slice(1, -1);
    }

    values.set(key, value);
  }

  return values;
}

function compareConfigs(reference, comparison) {
  const referenceValues = parseEnv(reference, "Reference configuration");
  const comparisonValues = parseEnv(comparison, "Comparison configuration");

  const keys = [
    ...new Set([...referenceValues.keys(), ...comparisonValues.keys()]),
  ].sort((a, b) => a.localeCompare(b));

  return keys.map((key) => {
    const hasReference = referenceValues.has(key);
    const hasComparison = comparisonValues.has(key);
    const referenceValue = referenceValues.get(key);
    const comparisonValue = comparisonValues.get(key);

    let status;

    if (!hasReference) {
      status = "Extra in comparison";
    } else if (!hasComparison) {
      status = "Missing in comparison";
    } else if (referenceValue !== comparisonValue) {
      status = "Different";
    } else {
      status = "Matching";
    }

    const secret = isSecretKey(key);

    return {
      key,
      status,
      referenceValue: hasReference ? (secret ? MASK : referenceValue) : "—",
      comparisonValue: hasComparison ? (secret ? MASK : comparisonValue) : "—",
      secret,
    };
  });
}

function countStatus(rows, status) {
  return rows.filter((row) => row.status === status).length;
}

const initialReference = [
  "APP_NAME=Mitii",
  "API_URL=https://api.example.com",
  "LOG_LEVEL=info",
  "DATABASE_PASSWORD=reference-secret",
  "CACHE_ENABLED=true",
].join("\n");

const initialComparison = [
  "APP_NAME=Mitii",
  "API_URL=https://staging.example.com",
  "LOG_LEVEL=debug",
  "DATABASE_PASSWORD=staging-secret",
  "NEW_RELIC_TOKEN=sample-token",
].join("\n");

const styles = {
  page: {
    maxWidth: 1000,
    margin: "0 auto",
    padding: 24,
    color: "#172033",
    fontFamily: "Arial, sans-serif",
  },
  heading: {
    marginBottom: 8,
  },
  description: {
    color: "#64748b",
    marginTop: 0,
    marginBottom: 24,
  },
  inputs: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
    gap: 16,
  },
  field: {
    display: "flex",
    flexDirection: "column",
    gap: 8,
  },
  textarea: {
    width: "100%",
    minHeight: 190,
    boxSizing: "border-box",
    padding: 12,
    border: "1px solid #cbd5e1",
    borderRadius: 8,
    fontFamily: "monospace",
    fontSize: 13,
    resize: "vertical",
  },
  button: {
    marginTop: 16,
    padding: "11px 18px",
    border: 0,
    borderRadius: 7,
    background: "#1d4ed8",
    color: "#fff",
    fontWeight: 600,
    cursor: "pointer",
  },
  error: {
    marginTop: 16,
    padding: 12,
    borderRadius: 7,
    background: "#fef2f2",
    color: "#b91c1c",
  },
  results: {
    marginTop: 28,
  },
  summary: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))",
    gap: 10,
    margin: "16px 0",
  },
  metric: {
    padding: 14,
    border: "1px solid #e2e8f0",
    borderRadius: 8,
  },
  metricValue: {
    display: "block",
    fontSize: 23,
    fontWeight: 700,
    marginTop: 6,
  },
  tableWrap: {
    overflowX: "auto",
  },
  table: {
    width: "100%",
    borderCollapse: "collapse",
    fontSize: 13,
  },
  cell: {
    padding: 11,
    textAlign: "left",
    borderBottom: "1px solid #e2e8f0",
    verticalAlign: "top",
  },
  code: {
    fontFamily: "monospace",
    overflowWrap: "anywhere",
  },
};

function Metric({ label, value, testId }) {
  return (
    <div style={styles.metric}>
      <span>{label}</span>
      <strong style={styles.metricValue} data-testid={testId}>
        {value}
      </strong>
    </div>
  );
}

export function App() {
  const [reference, setReference] = useState(initialReference);
  const [comparison, setComparison] = useState(initialComparison);
  const [rows, setRows] = useState(null);
  const [error, setError] = useState("");

  function handleCompare() {
    try {
      const result = compareConfigs(reference, comparison);
      setRows(result);
      setError("");
    } catch (err) {
      setRows(null);
      setError(
        err instanceof Error
          ? err.message
          : "Unable to compare configurations.",
      );
    }
  }

  const matching = rows ? countStatus(rows, "Matching") : 0;
  const different = rows ? countStatus(rows, "Different") : 0;
  const missing = rows ? countStatus(rows, "Missing in comparison") : 0;
  const extra = rows ? countStatus(rows, "Extra in comparison") : 0;

  return (
    <main style={styles.page} data-testid="environment-drift-detector">
      <h1 style={styles.heading}>Environment Drift Detector</h1>
      <p style={styles.description}>
        Compare environment configurations and identify missing or divergent
        keys. Sensitive values are masked in the results.
      </p>

      <div style={styles.inputs}>
        <label style={styles.field}>
          <strong>Reference environment</strong>
          <textarea
            style={styles.textarea}
            data-testid="reference-config"
            aria-label="Reference environment"
            spellCheck="false"
            value={reference}
            onChange={(event) => setReference(event.target.value)}
          />
        </label>

        <label style={styles.field}>
          <strong>Comparison environment</strong>
          <textarea
            style={styles.textarea}
            data-testid="comparison-config"
            aria-label="Comparison environment"
            spellCheck="false"
            value={comparison}
            onChange={(event) => setComparison(event.target.value)}
          />
        </label>
      </div>

      <button
        type="button"
        style={styles.button}
        data-testid="compare-environments"
        onClick={handleCompare}
      >
        Compare environments
      </button>

      {error && (
        <div role="alert" style={styles.error} data-testid="comparison-error">
          {error}
        </div>
      )}

      {rows && (
        <section style={styles.results} data-testid="drift-results">
          <h2>Comparison results</h2>

          <div style={styles.summary}>
            <Metric
              label="Total keys"
              value={rows.length}
              testId="total-keys"
            />
            <Metric label="Matching" value={matching} testId="matching-count" />
            <Metric
              label="Different"
              value={different}
              testId="different-count"
            />
            <Metric label="Missing" value={missing} testId="missing-count" />
            <Metric label="Extra" value={extra} testId="extra-count" />
          </div>

          {rows.length === 0 ? (
            <p>No configuration keys found in either environment.</p>
          ) : (
            <div style={styles.tableWrap}>
              <table style={styles.table}>
                <thead>
                  <tr>
                    <th style={styles.cell}>Key</th>
                    <th style={styles.cell}>Status</th>
                    <th style={styles.cell}>Reference value</th>
                    <th style={styles.cell}>Comparison value</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.key} data-testid="drift-row">
                      <td
                        style={{ ...styles.cell, ...styles.code }}
                        data-testid="drift-key"
                      >
                        {row.key}
                      </td>
                      <td style={styles.cell} data-testid="drift-status">
                        {row.status}
                      </td>
                      <td
                        style={{ ...styles.cell, ...styles.code }}
                        data-testid="reference-value"
                      >
                        {row.secret && row.referenceValue !== "—" ? (
                          <span data-testid="secret-value">
                            {row.referenceValue}
                          </span>
                        ) : (
                          row.referenceValue
                        )}
                      </td>
                      <td
                        style={{ ...styles.cell, ...styles.code }}
                        data-testid="comparison-value"
                      >
                        {row.secret && row.comparisonValue !== "—" ? (
                          <span data-testid="secret-value">
                            {row.comparisonValue}
                          </span>
                        ) : (
                          row.comparisonValue
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </main>
  );
}
