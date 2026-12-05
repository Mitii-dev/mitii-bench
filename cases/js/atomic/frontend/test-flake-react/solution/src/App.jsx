import { useState } from "react";

const INITIAL_RUNS = [
  {
    runId: "run-1",
    tests: [
      { name: "creates account", status: "passed" },
      {
        name: "loads dashboard",
        status: "failed",
        errorType: "TimeoutError",
        errorMessage: "Request timed out after 5000ms",
      },
      {
        name: "saves settings",
        status: "failed",
        errorType: "AssertionError",
        errorMessage: "Expected true but received false",
      },
    ],
  },
  {
    runId: "run-2",
    tests: [
      { name: "creates account", status: "passed" },
      { name: "loads dashboard", status: "passed" },
      {
        name: "saves settings",
        status: "failed",
        errorType: "AssertionError",
        errorMessage: "  Expected true   but received false ",
      },
    ],
  },
  {
    runId: "run-3",
    tests: [
      {
        name: "creates account",
        status: "failed",
        errorType: "TimeoutError",
        errorMessage: "Request timed out after 5000ms",
      },
      { name: "loads dashboard", status: "passed" },
      {
        name: "saves settings",
        status: "passed",
      },
    ],
  },
];

const styles = {
  page: {
    maxWidth: 1050,
    margin: "0 auto",
    padding: 24,
    color: "#172033",
    fontFamily: "Arial, sans-serif",
  },
  description: {
    color: "#64748b",
    lineHeight: 1.5,
  },
  textarea: {
    boxSizing: "border-box",
    width: "100%",
    minHeight: 260,
    padding: 13,
    border: "1px solid #cbd5e1",
    borderRadius: 8,
    fontFamily: "monospace",
    fontSize: 13,
    resize: "vertical",
  },
  button: {
    marginTop: 14,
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
    padding: 13,
    borderRadius: 8,
    background: "#fef2f2",
    color: "#b91c1c",
  },
  summary: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(145px, 1fr))",
    gap: 12,
    margin: "18px 0 26px",
  },
  metric: {
    padding: 14,
    border: "1px solid #e2e8f0",
    borderRadius: 8,
  },
  metricValue: {
    display: "block",
    fontSize: 24,
    marginTop: 7,
  },
  section: {
    marginTop: 28,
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
    borderBottom: "1px solid #e2e8f0",
    textAlign: "left",
    verticalAlign: "top",
  },
  tag: {
    display: "inline-block",
    padding: "5px 8px",
    borderRadius: 6,
    background: "#f1f5f9",
    color: "#334155",
    fontSize: 12,
    fontWeight: 700,
  },
  flaky: {
    background: "#fff7ed",
    color: "#c2410c",
  },
  failing: {
    background: "#fef2f2",
    color: "#b91c1c",
  },
  group: {
    padding: 15,
    border: "1px solid #e2e8f0",
    borderRadius: 8,
    marginBottom: 12,
  },
  muted: {
    color: "#64748b",
    fontSize: 13,
  },
  code: {
    fontFamily: "monospace",
    overflowWrap: "anywhere",
  },
};

function normalizeSignature(value) {
  return value.trim().replace(/\s+/g, " ").toLowerCase();
}

function validateRuns(input) {
  let parsed;

  try {
    parsed = JSON.parse(input);
  } catch {
    throw new Error("Invalid JSON. Enter a valid array of test runs.");
  }

  if (!Array.isArray(parsed)) {
    throw new Error("Test run input must be a JSON array.");
  }

  const runIds = new Set();

  parsed.forEach((run, runIndex) => {
    if (!run || typeof run !== "object" || Array.isArray(run)) {
      throw new Error(`Run at index ${runIndex} must be an object.`);
    }

    if (typeof run.runId !== "string" || !run.runId.trim()) {
      throw new Error(`Run at index ${runIndex} must have a runId.`);
    }

    if (runIds.has(run.runId)) {
      throw new Error(`Duplicate run ID "${run.runId}".`);
    }

    runIds.add(run.runId);

    if (!Array.isArray(run.tests)) {
      throw new Error(`Run "${run.runId}" must have a tests array.`);
    }

    const testNames = new Set();

    run.tests.forEach((test, testIndex) => {
      if (!test || typeof test !== "object" || Array.isArray(test)) {
        throw new Error(
          `Test at index ${testIndex} in run "${run.runId}" must be an object.`,
        );
      }

      if (typeof test.name !== "string" || !test.name.trim()) {
        throw new Error(
          `Test at index ${testIndex} in run "${run.runId}" must have a name.`,
        );
      }

      if (testNames.has(test.name)) {
        throw new Error(`Duplicate test "${test.name}" in run "${run.runId}".`);
      }

      testNames.add(test.name);

      if (test.status !== "passed" && test.status !== "failed") {
        throw new Error(
          `Test "${test.name}" in run "${run.runId}" has an unsupported status.`,
        );
      }

      if (test.status === "failed") {
        if (
          test.errorType !== undefined &&
          (typeof test.errorType !== "string" || !test.errorType.trim())
        ) {
          throw new Error(`Test "${test.name}" has an invalid errorType.`);
        }

        if (
          typeof test.errorMessage !== "string" ||
          !test.errorMessage.trim()
        ) {
          throw new Error(
            `Failed test "${test.name}" must have an errorMessage.`,
          );
        }
      }

      if (
        test.stackTrace !== undefined &&
        typeof test.stackTrace !== "string"
      ) {
        throw new Error(`Test "${test.name}" has an invalid stackTrace.`);
      }
    });
  });

  return parsed;
}

function analyzeRuns(runs) {
  const testMap = new Map();
  const groupMap = new Map();

  let failedOccurrences = 0;

  runs.forEach((run) => {
    run.tests.forEach((test) => {
      if (!testMap.has(test.name)) {
        testMap.set(test.name, {
          name: test.name,
          observedRuns: 0,
          passes: 0,
          failures: 0,
        });
      }

      const aggregate = testMap.get(test.name);
      aggregate.observedRuns += 1;

      if (test.status === "passed") {
        aggregate.passes += 1;
        return;
      }

      aggregate.failures += 1;
      failedOccurrences += 1;

      const errorType = test.errorType?.trim() || "Error";
      const normalizedType = normalizeSignature(errorType);
      const normalizedMessage = normalizeSignature(test.errorMessage);
      const signature = `${normalizedType}: ${normalizedMessage}`;

      if (!groupMap.has(signature)) {
        groupMap.set(signature, {
          signature,
          errorType,
          errorMessage: normalizedMessage,
          occurrences: 0,
          affectedTests: new Set(),
        });
      }

      const group = groupMap.get(signature);
      group.occurrences += 1;
      group.affectedTests.add(test.name);
    });
  });

  const tests = [...testMap.values()]
    .map((test) => {
      let classification;

      if (test.passes > 0 && test.failures > 0) {
        classification = "Flaky";
      } else if (test.failures > 0) {
        classification = "Consistently failing";
      } else {
        classification = "Consistently passing";
      }

      return {
        ...test,
        classification,
        failureRate:
          test.observedRuns > 0 ? (test.failures / test.observedRuns) * 100 : 0,
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));

  const groups = [...groupMap.values()]
    .map((group) => ({
      ...group,
      affectedTests: [...group.affectedTests].sort((a, b) =>
        a.localeCompare(b),
      ),
    }))
    .sort(
      (a, b) =>
        b.occurrences - a.occurrences || a.signature.localeCompare(b.signature),
    );

  return {
    tests,
    groups,
    totalTests: tests.length,
    flakyCount: tests.filter((test) => test.classification === "Flaky").length,
    consistentlyFailingCount: tests.filter(
      (test) => test.classification === "Consistently failing",
    ).length,
    failedOccurrences,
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

function classificationStyle(classification) {
  if (classification === "Flaky") return styles.flaky;
  if (classification === "Consistently failing") return styles.failing;
  return {};
}

export function App() {
  const [input, setInput] = useState(JSON.stringify(INITIAL_RUNS, null, 2));
  const [analysis, setAnalysis] = useState(null);
  const [error, setError] = useState("");

  function handleAnalyze() {
    try {
      const runs = validateRuns(input);
      const result = analyzeRuns(runs);

      setAnalysis(result);
      setError("");
    } catch (err) {
      setAnalysis(null);
      setError(
        err instanceof Error ? err.message : "Unable to analyze test runs.",
      );
    }
  }

  return (
    <main style={styles.page} data-testid="test-flake-dashboard">
      <h1>Flaky Test Investigation</h1>

      <p style={styles.description}>
        Analyze repeated test runs, identify intermittent failures, and group
        failures by their normalized error signatures.
      </p>

      <label htmlFor="test-runs-json">
        <strong>Test run data (JSON)</strong>
      </label>

      <textarea
        id="test-runs-json"
        style={styles.textarea}
        data-testid="test-runs-input"
        aria-label="Test run data"
        spellCheck="false"
        value={input}
        onChange={(event) => setInput(event.target.value)}
      />

      <button
        type="button"
        style={styles.button}
        data-testid="analyze-runs"
        onClick={handleAnalyze}
      >
        Analyze test runs
      </button>

      {error && (
        <div role="alert" style={styles.error} data-testid="analysis-error">
          {error}
        </div>
      )}

      {analysis && (
        <section style={styles.section} data-testid="analysis-results">
          <h2>Analysis summary</h2>

          <div style={styles.summary}>
            <Metric
              label="Unique tests"
              value={analysis.totalTests}
              testId="total-tests"
            />
            <Metric
              label="Flaky tests"
              value={analysis.flakyCount}
              testId="flaky-count"
            />
            <Metric
              label="Consistently failing"
              value={analysis.consistentlyFailingCount}
              testId="consistently-failing-count"
            />
            <Metric
              label="Failed occurrences"
              value={analysis.failedOccurrences}
              testId="failed-occurrences"
            />
            <Metric
              label="Failure groups"
              value={analysis.groups.length}
              testId="failure-group-count"
            />
          </div>

          <section style={styles.section}>
            <h2>Test analysis</h2>

            {analysis.tests.length === 0 ? (
              <p>No test results found.</p>
            ) : (
              <div style={styles.tableWrap} data-testid="flaky-tests">
                <table style={styles.table}>
                  <thead>
                    <tr>
                      <th style={styles.cell}>Test</th>
                      <th style={styles.cell}>Classification</th>
                      <th style={styles.cell}>Observed</th>
                      <th style={styles.cell}>Passed</th>
                      <th style={styles.cell}>Failed</th>
                      <th style={styles.cell}>Failure rate</th>
                    </tr>
                  </thead>
                  <tbody>
                    {analysis.tests.map((test) => (
                      <tr key={test.name} data-testid="test-result-row">
                        <td style={styles.cell} data-testid="test-name">
                          {test.name}
                        </td>
                        <td style={styles.cell}>
                          <span
                            style={{
                              ...styles.tag,
                              ...classificationStyle(test.classification),
                            }}
                            data-testid="test-classification"
                          >
                            {test.classification}
                          </span>
                        </td>
                        <td style={styles.cell} data-testid="observed-runs">
                          {test.observedRuns}
                        </td>
                        <td style={styles.cell} data-testid="pass-count">
                          {test.passes}
                        </td>
                        <td style={styles.cell} data-testid="failure-count">
                          {test.failures}
                        </td>
                        <td style={styles.cell} data-testid="failure-rate">
                          {test.failureRate.toFixed(1)}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section style={styles.section} data-testid="failure-groups">
            <h2>Failure signature groups</h2>

            {analysis.groups.length === 0 ? (
              <p>No failures found across the supplied runs.</p>
            ) : (
              analysis.groups.map((group) => (
                <article
                  key={group.signature}
                  style={styles.group}
                  data-testid="failure-group"
                >
                  <strong data-testid="failure-signature">
                    {group.signature}
                  </strong>

                  <p style={styles.muted}>Error type: {group.errorType}</p>

                  <p>
                    Occurrences:{" "}
                    <strong data-testid="group-occurrences">
                      {group.occurrences}
                    </strong>
                  </p>

                  <p>
                    Affected tests:{" "}
                    <strong data-testid="affected-test-count">
                      {group.affectedTests.length}
                    </strong>
                  </p>

                  <div style={styles.muted} data-testid="affected-tests">
                    {group.affectedTests.join(", ")}
                  </div>
                </article>
              ))
            )}
          </section>
        </section>
      )}
    </main>
  );
}
