import { useMemo, useState } from "react";

const SAMPLE_REPORT = {
  budgets: {
    totalBytes: 250000,
    gzipBytes: 80000,
  },
  artifacts: [
    {
      name: "main.js",
      sizeBytes: 220000,
      gzipBytes: 65000,
      modules: [
        { name: "react-dom", sizeBytes: 72000 },
        { name: "application.js", sizeBytes: 58000 },
        { name: "react", sizeBytes: 42000 },
        { name: "charting.js", sizeBytes: 28000 },
      ],
    },
    {
      name: "vendor.js",
      sizeBytes: 310000,
      gzipBytes: 94000,
      modules: [
        { name: "visualization-core", sizeBytes: 115000 },
        { name: "date-library", sizeBytes: 38000 },
        { name: "utility-library", sizeBytes: 22000 },
      ],
    },
    {
      name: "styles.css",
      sizeBytes: 42000,
      gzipBytes: 9000,
      modules: [
        { name: "application.css", sizeBytes: 30000 },
        { name: "vendor.css", sizeBytes: 12000 },
      ],
    },
  ],
};

const initialReportText = JSON.stringify(SAMPLE_REPORT, null, 2);

const styles = {
  page: {
    maxWidth: 1100,
    margin: "32px auto",
    padding: "0 20px",
    fontFamily: "Arial, sans-serif",
    color: "#202938",
  },
  panel: {
    border: "1px solid #dce2ea",
    borderRadius: 10,
    padding: 18,
    marginBottom: 18,
    background: "#fff",
  },
  textarea: {
    boxSizing: "border-box",
    width: "100%",
    minHeight: 250,
    padding: 12,
    border: "1px solid #cbd5e1",
    borderRadius: 7,
    fontFamily: "monospace",
    fontSize: 13,
    lineHeight: 1.5,
  },
  button: {
    marginTop: 12,
    padding: "10px 16px",
    border: 0,
    borderRadius: 7,
    background: "#243b63",
    color: "#fff",
    fontWeight: 600,
    cursor: "pointer",
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
    gap: 12,
  },
  metric: {
    padding: 15,
    border: "1px solid #dce2ea",
    borderRadius: 8,
    background: "#f8fafc",
  },
  metricValue: {
    display: "block",
    fontSize: 26,
    marginTop: 7,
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
    whiteSpace: "nowrap",
  },
  error: {
    marginTop: 12,
    padding: 12,
    borderRadius: 7,
    color: "#a61b1b",
    background: "#fff1f1",
  },
};

function isPositiveNumber(value) {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

function validateReport(report) {
  if (!report || typeof report !== "object" || Array.isArray(report)) {
    throw new Error("Report must be a JSON object.");
  }

  const { budgets, artifacts } = report;

  if (!budgets || typeof budgets !== "object" || Array.isArray(budgets)) {
    throw new Error("Report must include a budgets object.");
  }

  if (
    !isPositiveNumber(budgets.totalBytes) ||
    budgets.totalBytes === 0 ||
    !isPositiveNumber(budgets.gzipBytes) ||
    budgets.gzipBytes === 0
  ) {
    throw new Error("Both budgets must be positive finite numbers.");
  }

  if (!Array.isArray(artifacts) || artifacts.length === 0) {
    throw new Error("Artifacts must be a non-empty array.");
  }

  const artifactNames = new Set();

  return {
    budgets: {
      totalBytes: budgets.totalBytes,
      gzipBytes: budgets.gzipBytes,
    },
    artifacts: artifacts.map((artifact, index) => {
      if (
        !artifact ||
        typeof artifact !== "object" ||
        Array.isArray(artifact)
      ) {
        throw new Error(`Artifact at index ${index} must be an object.`);
      }

      if (typeof artifact.name !== "string" || !artifact.name.trim()) {
        throw new Error(`Artifact at index ${index} needs a name.`);
      }

      const name = artifact.name.trim();

      if (artifactNames.has(name)) {
        throw new Error(`Duplicate artifact name: ${name}.`);
      }

      artifactNames.add(name);

      if (
        !isPositiveNumber(artifact.sizeBytes) ||
        !isPositiveNumber(artifact.gzipBytes)
      ) {
        throw new Error(
          `Artifact "${name}" must have valid non-negative sizeBytes and gzipBytes.`,
        );
      }

      if (!Array.isArray(artifact.modules)) {
        throw new Error(`Artifact "${name}" must have a modules array.`);
      }

      const moduleNames = new Set();

      const modules = artifact.modules.map((module, moduleIndex) => {
        if (!module || typeof module !== "object" || Array.isArray(module)) {
          throw new Error(
            `Module at index ${moduleIndex} in "${name}" must be an object.`,
          );
        }

        if (
          typeof module.name !== "string" ||
          !module.name.trim() ||
          !isPositiveNumber(module.sizeBytes)
        ) {
          throw new Error(
            `Module at index ${moduleIndex} in "${name}" needs a name and valid sizeBytes.`,
          );
        }

        const moduleName = module.name.trim();

        if (moduleNames.has(moduleName)) {
          throw new Error(
            `Duplicate module "${moduleName}" in artifact "${name}".`,
          );
        }

        moduleNames.add(moduleName);

        return {
          name: moduleName,
          sizeBytes: module.sizeBytes,
        };
      });

      return {
        name,
        sizeBytes: artifact.sizeBytes,
        gzipBytes: artifact.gzipBytes,
        modules,
      };
    }),
  };
}

function formatBytes(bytes) {
  if (bytes < 1000) return `${bytes} B`;

  const units = ["KB", "MB", "GB"];
  let value = bytes;
  let unitIndex = -1;

  while (value >= 1000 && unitIndex < units.length - 1) {
    value /= 1000;
    unitIndex += 1;
  }

  return `${value.toFixed(2)} ${units[unitIndex]}`;
}

function auditReport(report) {
  const artifacts = report.artifacts.map((artifact) => {
    const exceedsTotal = artifact.sizeBytes > report.budgets.totalBytes;
    const exceedsGzip = artifact.gzipBytes > report.budgets.gzipBytes;

    return {
      ...artifact,
      exceedsTotal,
      exceedsGzip,
      status: exceedsTotal || exceedsGzip ? "Over budget" : "Within budget",
    };
  });

  const modules = artifacts
    .flatMap((artifact) =>
      artifact.modules.map((module) => ({
        ...module,
        artifact: artifact.name,
        share:
          artifact.sizeBytes === 0
            ? 0
            : (module.sizeBytes / artifact.sizeBytes) * 100,
      })),
    )
    .sort(
      (a, b) =>
        b.sizeBytes - a.sizeBytes ||
        a.artifact.localeCompare(b.artifact) ||
        a.name.localeCompare(b.name),
    )
    .slice(0, 5);

  return {
    budgets: report.budgets,
    artifacts,
    modules,
    overBudgetCount: artifacts.filter(
      (artifact) => artifact.status === "Over budget",
    ).length,
  };
}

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
  const [reportText, setReportText] = useState(initialReportText);
  const [audit, setAudit] = useState(() =>
    auditReport(validateReport(SAMPLE_REPORT)),
  );
  const [error, setError] = useState("");

  const artifactCount = useMemo(
    () => audit.artifacts.length,
    [audit.artifacts],
  );

  function runAudit() {
    try {
      const parsed = JSON.parse(reportText);
      const validated = validateReport(parsed);
      const result = auditReport(validated);

      setAudit(result);
      setError("");
    } catch (auditError) {
      setError(
        auditError instanceof Error
          ? auditError.message
          : "Unable to audit build report.",
      );
    }
  }

  return (
    <main style={styles.page} data-testid="bundle-size-dashboard">
      <header style={{ marginBottom: 22 }}>
        <p style={{ color: "#64748b", marginBottom: 6 }}>BUILD ANALYTICS</p>
        <h1 style={{ margin: "0 0 8px" }}>Bundle Size Budget Dashboard</h1>
        <p style={{ color: "#64748b", margin: 0 }}>
          Compare build artifacts with size budgets and inspect their largest
          modules.
        </p>
      </header>

      <section style={styles.panel}>
        <h2 style={{ marginTop: 0 }}>Build report</h2>
        <label htmlFor="build-report">Build report JSON</label>
        <textarea
          id="build-report"
          data-testid="build-report"
          aria-label="Build report JSON"
          style={styles.textarea}
          value={reportText}
          onChange={(event) => setReportText(event.target.value)}
          spellCheck="false"
        />
        <button
          type="button"
          data-testid="audit-build"
          style={styles.button}
          onClick={runAudit}
        >
          Audit Build
        </button>

        {error && (
          <div role="alert" data-testid="audit-error" style={styles.error}>
            {error}
          </div>
        )}
      </section>

      <section
        style={styles.panel}
        data-testid="artifact-summary"
        aria-label="Artifact summary"
      >
        <h2 style={{ marginTop: 0 }}>Budget overview</h2>
        <div style={styles.grid}>
          <Metric
            label="Total artifacts"
            value={artifactCount}
            testId="artifact-count"
          />
          <Metric
            label="Over budget"
            value={audit.overBudgetCount}
            testId="over-budget-count"
          />
        </div>
        <p style={{ color: "#64748b", marginBottom: 0 }}>
          Per-artifact limits: {formatBytes(audit.budgets.totalBytes)} raw
          {" / "}
          {formatBytes(audit.budgets.gzipBytes)} gzip
        </p>
      </section>

      <section style={styles.panel} data-testid="artifact-results">
        <h2 style={{ marginTop: 0 }}>Artifact results</h2>
        <div style={styles.tableWrap}>
          <table style={styles.table}>
            <thead>
              <tr>
                <th style={styles.cell}>Artifact</th>
                <th style={styles.cell}>Uncompressed</th>
                <th style={styles.cell}>Gzip</th>
                <th style={styles.cell}>Budget status</th>
              </tr>
            </thead>
            <tbody>
              {audit.artifacts.map((artifact) => (
                <tr key={artifact.name} data-testid="artifact-row">
                  <td style={styles.cell}>
                    <strong data-testid="artifact-name">{artifact.name}</strong>
                  </td>
                  <td style={styles.cell} data-testid="artifact-size">
                    {formatBytes(artifact.sizeBytes)}
                    {artifact.exceedsTotal && <span> (limit exceeded)</span>}
                  </td>
                  <td style={styles.cell} data-testid="artifact-gzip-size">
                    {formatBytes(artifact.gzipBytes)}
                    {artifact.exceedsGzip && <span> (limit exceeded)</span>}
                  </td>
                  <td style={styles.cell}>
                    <strong data-testid="artifact-status">
                      {artifact.status}
                    </strong>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section style={styles.panel} data-testid="largest-modules">
        <h2 style={{ marginTop: 0 }}>Largest contributing modules</h2>
        <p style={{ color: "#64748b" }}>
          Top five modules by uncompressed size across all artifacts.
        </p>

        {audit.modules.length === 0 ? (
          <p data-testid="no-modules">No module data is available.</p>
        ) : (
          <div style={styles.tableWrap}>
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.cell}>Module</th>
                  <th style={styles.cell}>Artifact</th>
                  <th style={styles.cell}>Size</th>
                  <th style={styles.cell}>Artifact share</th>
                </tr>
              </thead>
              <tbody>
                {audit.modules.map((module) => (
                  <tr
                    key={`${module.artifact}:${module.name}`}
                    data-testid="module-row"
                  >
                    <td style={styles.cell}>
                      <strong data-testid="module-name">{module.name}</strong>
                    </td>
                    <td style={styles.cell} data-testid="module-artifact">
                      {module.artifact}
                    </td>
                    <td style={styles.cell} data-testid="module-size">
                      {formatBytes(module.sizeBytes)}
                    </td>
                    <td style={styles.cell} data-testid="module-share">
                      {module.share.toFixed(1)}%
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

