import { useMemo, useState } from "react";

const LICENSE_POLICY = {
  MIT: "Allowed",
  ISC: "Allowed",
  "BSD-2-Clause": "Allowed",
  "BSD-3-Clause": "Allowed",
  "0BSD": "Allowed",
  "Apache-2.0": "Allowed",

  "MPL-2.0": "Review",
  "LGPL-2.1-only": "Review",
  "LGPL-3.0-only": "Review",
  "EPL-2.0": "Review",

  "GPL-2.0-only": "Prohibited",
  "GPL-3.0-only": "Prohibited",
  "AGPL-3.0-only": "Prohibited",
  "SSPL-1.0": "Prohibited",
};

const SAMPLE_INVENTORY = [
  { name: "react", version: "19.0.0", license: "MIT" },
  { name: "express", version: "5.0.0", license: "MIT" },
  { name: "legacy-engine", version: "2.4.1", license: "GPL-3.0-only" },
  { name: "editor-core", version: "4.2.0", license: "MPL-2.0" },
  { name: "utility-kit", version: "1.1.0", license: "MIT OR Apache-2.0" },
  { name: "unknown-tool", version: "0.9.0", license: "Custom-License-1.0" },
];

const STATUS_ORDER = {
  Allowed: 0,
  Unknown: 1,
  Review: 2,
  Prohibited: 3,
};

function tokenize(expression) {
  const tokens = expression.match(/\(|\)|\bAND\b|\bOR\b|[A-Za-z0-9.-]+/g);

  if (!tokens || tokens.join("").length === 0) {
    throw new Error("Empty license expression.");
  }

  const remainder = expression.replace(
    /\(|\)|\bAND\b|\bOR\b|[A-Za-z0-9.-]+/g,
    "",
  );

  if (remainder.trim()) {
    throw new Error("Unsupported characters in license expression.");
  }

  return tokens;
}

function parseLicenseExpression(expression) {
  const tokens = tokenize(expression);
  let position = 0;

  function parsePrimary() {
    const token = tokens[position];

    if (!token) {
      throw new Error("Unexpected end of license expression.");
    }

    if (token === "(") {
      position += 1;
      const node = parseOr();

      if (tokens[position] !== ")") {
        throw new Error("Missing closing parenthesis.");
      }

      position += 1;
      return node;
    }

    if (token === ")" || token === "AND" || token === "OR") {
      throw new Error("Unexpected operator in license expression.");
    }

    position += 1;
    return { type: "license", value: token };
  }

  function parseAnd() {
    let node = parsePrimary();

    while (tokens[position] === "AND") {
      position += 1;
      node = {
        type: "and",
        left: node,
        right: parsePrimary(),
      };
    }

    return node;
  }

  function parseOr() {
    let node = parseAnd();

    while (tokens[position] === "OR") {
      position += 1;
      node = {
        type: "or",
        left: node,
        right: parseAnd(),
      };
    }

    return node;
  }

  const result = parseOr();

  if (position !== tokens.length) {
    throw new Error("Unexpected token in license expression.");
  }

  return result;
}

function combineStatus(left, right, operator) {
  const statuses = [left, right];

  if (operator === "and") {
    return statuses.reduce((worst, current) =>
      STATUS_ORDER[current] > STATUS_ORDER[worst] ? current : worst,
    );
  }

  return statuses.reduce((best, current) =>
    STATUS_ORDER[current] < STATUS_ORDER[best] ? current : best,
  );
}

function evaluateLicenseNode(node) {
  if (node.type === "license") {
    return LICENSE_POLICY[node.value] || "Unknown";
  }

  const left = evaluateLicenseNode(node.left);
  const right = evaluateLicenseNode(node.right);

  return combineStatus(left, right, node.type);
}

function classifyLicense(expression) {
  try {
    return evaluateLicenseNode(parseLicenseExpression(expression));
  } catch {
    return "Unknown";
  }
}

function validateInventory(value) {
  if (!Array.isArray(value)) {
    throw new Error("Inventory must be a JSON array.");
  }

  if (value.length === 0) {
    throw new Error("Inventory must contain at least one dependency.");
  }

  const seen = new Set();

  return value.map((dependency, index) => {
    if (
      !dependency ||
      typeof dependency !== "object" ||
      Array.isArray(dependency)
    ) {
      throw new Error(`Dependency at index ${index} must be an object.`);
    }

    const { name, version, license } = dependency;

    if (
      typeof name !== "string" ||
      !name.trim() ||
      typeof version !== "string" ||
      !version.trim() ||
      typeof license !== "string" ||
      !license.trim()
    ) {
      throw new Error(
        `Dependency at index ${index} must have non-empty name, version, and license strings.`,
      );
    }

    const key = name.trim().toLowerCase();

    if (seen.has(key)) {
      throw new Error(`Duplicate dependency name: ${name.trim()}.`);
    }

    seen.add(key);

    return {
      name: name.trim(),
      version: version.trim(),
      license: license.trim(),
    };
  });
}

function auditDependencies(dependencies) {
  return dependencies.map((dependency) => ({
    ...dependency,
    status: classifyLicense(dependency.license),
  }));
}

const initialInventory = JSON.stringify(SAMPLE_INVENTORY, null, 2);

const styles = {
  page: {
    maxWidth: 1080,
    margin: "32px auto",
    padding: "0 20px",
    color: "#202938",
    fontFamily: "Arial, sans-serif",
  },
  panel: {
    border: "1px solid #dce2ea",
    borderRadius: 10,
    padding: 18,
    marginBottom: 18,
    background: "#fff",
  },
  textarea: {
    width: "100%",
    minHeight: 210,
    boxSizing: "border-box",
    padding: 12,
    border: "1px solid #cbd5e1",
    borderRadius: 7,
    fontFamily: "monospace",
    fontSize: 13,
    lineHeight: 1.5,
  },
  button: {
    border: 0,
    borderRadius: 7,
    padding: "10px 16px",
    background: "#243b63",
    color: "#fff",
    fontWeight: 600,
    cursor: "pointer",
    marginTop: 12,
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(145px, 1fr))",
    gap: 12,
  },
  metric: {
    border: "1px solid #dce2ea",
    borderRadius: 8,
    padding: 14,
    background: "#f8fafc",
  },
  metricValue: {
    display: "block",
    fontSize: 25,
    fontWeight: 700,
    marginTop: 6,
  },
  tableWrap: {
    overflowX: "auto",
  },
  table: {
    width: "100%",
    borderCollapse: "collapse",
    textAlign: "left",
    fontSize: 14,
  },
  cell: {
    padding: "12px 10px",
    borderBottom: "1px solid #e5eaf0",
    verticalAlign: "top",
  },
  error: {
    color: "#a61b1b",
    background: "#fff1f1",
    padding: 12,
    borderRadius: 7,
    marginTop: 12,
  },
  filters: {
    display: "flex",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 14,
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
  const [inventoryText, setInventoryText] = useState(initialInventory);
  const [dependencies, setDependencies] = useState(() =>
    auditDependencies(SAMPLE_INVENTORY),
  );
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("All");

  const summary = useMemo(() => {
    const counts = {
      total: dependencies.length,
      Allowed: 0,
      Review: 0,
      Prohibited: 0,
      Unknown: 0,
    };

    dependencies.forEach((dependency) => {
      counts[dependency.status] += 1;
    });

    return counts;
  }, [dependencies]);

  const conflicts = useMemo(
    () =>
      dependencies.filter(
        (dependency) =>
          dependency.status === "Prohibited" || dependency.status === "Unknown",
      ),
    [dependencies],
  );

  const visibleDependencies = useMemo(() => {
    if (filter === "Conflicts") return conflicts;
    if (filter === "Unknown") {
      return dependencies.filter(
        (dependency) => dependency.status === "Unknown",
      );
    }

    return dependencies;
  }, [dependencies, conflicts, filter]);

  function runAudit() {
    try {
      const parsed = JSON.parse(inventoryText);
      const validated = validateInventory(parsed);
      const results = auditDependencies(validated);

      setDependencies(results);
      setError("");
      setFilter("All");
    } catch (auditError) {
      setError(
        auditError instanceof Error
          ? auditError.message
          : "Unable to audit dependency inventory.",
      );
    }
  }

  return (
    <main style={styles.page} data-testid="dependency-license-audit">
      <header style={{ marginBottom: 22 }}>
        <p style={{ color: "#64748b", marginBottom: 6 }}>SOFTWARE COMPLIANCE</p>
        <h1 style={{ margin: "0 0 8px" }}>Dependency License Audit</h1>
        <p style={{ color: "#64748b", margin: 0 }}>
          Review dependency licenses and identify policy conflicts.
        </p>
      </header>

      <section style={styles.panel}>
        <h2 style={{ marginTop: 0 }}>Dependency inventory</h2>
        <label htmlFor="dependency-inventory">JSON dependency inventory</label>
        <textarea
          id="dependency-inventory"
          data-testid="dependency-inventory"
          aria-label="Dependency inventory JSON"
          style={styles.textarea}
          value={inventoryText}
          onChange={(event) => setInventoryText(event.target.value)}
          spellCheck="false"
        />
        <button
          type="button"
          data-testid="audit-dependencies"
          style={styles.button}
          onClick={runAudit}
        >
          Audit Dependencies
        </button>

        {error && (
          <div role="alert" data-testid="audit-error" style={styles.error}>
            {error}
          </div>
        )}
      </section>

      <section
        style={styles.panel}
        data-testid="license-summary"
        aria-label="License audit summary"
      >
        <h2 style={{ marginTop: 0 }}>Audit summary</h2>
        <div style={styles.grid}>
          <Metric
            label="Total dependencies"
            value={summary.total}
            testId="total-count"
          />
          <Metric
            label="Allowed"
            value={summary.Allowed}
            testId="allowed-count"
          />
          <Metric label="Review" value={summary.Review} testId="review-count" />
          <Metric
            label="Prohibited"
            value={summary.Prohibited}
            testId="prohibited-count"
          />
          <Metric
            label="Unknown"
            value={summary.Unknown}
            testId="unknown-count"
          />
        </div>
      </section>

      <section style={styles.panel}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 12,
          }}
        >
          <div>
            <h2 style={{ margin: "0 0 5px" }}>Policy conflicts</h2>
            <p style={{ margin: 0, color: "#64748b" }}>
              Prohibited licenses and unrecognized license expressions.
            </p>
          </div>
          <strong data-testid="policy-conflicts">
            {conflicts.length} conflict{conflicts.length === 1 ? "" : "s"}
          </strong>
        </div>

        <div style={{ ...styles.grid, marginTop: 16 }}>
          {conflicts.length === 0 ? (
            <p>No policy conflicts detected.</p>
          ) : (
            conflicts.map((dependency) => (
              <div
                key={dependency.name}
                style={{
                  border: "1px solid #f0caca",
                  borderRadius: 7,
                  padding: 12,
                  background: "#fff8f8",
                }}
              >
                <strong>{dependency.name}</strong>
                <div style={{ fontSize: 13, marginTop: 5 }}>
                  {dependency.license}
                </div>
                <div style={{ color: "#a61b1b", marginTop: 5 }}>
                  {dependency.status}
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      <section style={styles.panel} data-testid="license-classification">
        <h2 style={{ marginTop: 0 }}>Dependency classifications</h2>

        <div style={styles.filters} aria-label="Dependency filters">
          {["All", "Conflicts", "Unknown"].map((value) => (
            <button
              key={value}
              type="button"
              data-testid="license-filter"
              aria-pressed={filter === value}
              onClick={() => setFilter(value)}
              style={{
                border: "1px solid #cbd5e1",
                borderRadius: 20,
                padding: "7px 13px",
                background: filter === value ? "#243b63" : "#fff",
                color: filter === value ? "#fff" : "#243b63",
                cursor: "pointer",
              }}
            >
              {value}
            </button>
          ))}
        </div>

        {visibleDependencies.length === 0 ? (
          <p data-testid="empty-filter-state">
            No dependencies match this filter.
          </p>
        ) : (
          <div style={styles.tableWrap}>
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.cell}>Dependency</th>
                  <th style={styles.cell}>Version</th>
                  <th style={styles.cell}>License</th>
                  <th style={styles.cell}>Classification</th>
                </tr>
              </thead>
              <tbody>
                {visibleDependencies.map((dependency) => (
                  <tr key={dependency.name} data-testid="dependency-row">
                    <td style={styles.cell}>
                      <strong data-testid="dependency-name">
                        {dependency.name}
                      </strong>
                    </td>
                    <td style={styles.cell} data-testid="dependency-version">
                      {dependency.version}
                    </td>
                    <td style={styles.cell} data-testid="dependency-license">
                      {dependency.license}
                    </td>
                    <td style={styles.cell}>
                      <strong data-testid="dependency-status">
                        {dependency.status}
                      </strong>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
