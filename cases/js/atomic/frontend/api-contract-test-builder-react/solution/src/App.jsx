import React, { useState } from "react";

const DEFAULT_CONTRACT = {
  operations: [
    {
      id: "get-user",
      method: "GET",
      path: "/users/{id}",
      request: {
        requiredQuery: ["includePosts"],
      },
      response: {
        status: 200,
        requiredBodyFields: ["id", "name"],
      },
    },
    {
      id: "create-user",
      method: "POST",
      path: "/users",
      request: {
        requiredQuery: [],
      },
      response: {
        status: 201,
        requiredBodyFields: ["id", "name"],
      },
    },
  ],
};

const DEFAULT_SCENARIOS = [
  {
    operationId: "get-user",
    request: {
      method: "GET",
      path: "/users/42",
      query: {
        includePosts: "true",
      },
    },
    response: {
      status: 200,
      body: {
        id: "42",
        name: "Ada",
      },
    },
  },
  {
    operationId: "create-user",
    request: {
      method: "POST",
      path: "/users",
      query: {},
    },
    response: {
      status: 201,
      body: {
        id: "43",
        name: "Grace",
      },
    },
  },
];

const styles = {
  app: {
    minHeight: "100vh",
    padding: "28px",
    boxSizing: "border-box",
    background: "#f4f6fa",
    color: "#1d2939",
    fontFamily: "Inter, system-ui, sans-serif",
  },
  shell: {
    maxWidth: "1100px",
    margin: "0 auto",
  },
  panel: {
    background: "#fff",
    border: "1px solid #e2e8f0",
    borderRadius: "12px",
    padding: "20px",
    marginBottom: "18px",
  },
  heading: {
    marginTop: 0,
    marginBottom: "8px",
  },
  muted: {
    color: "#667085",
    fontSize: "13px",
  },
  label: {
    display: "block",
    fontSize: "13px",
    fontWeight: 600,
    marginBottom: "8px",
  },
  editor: {
    width: "100%",
    minHeight: "190px",
    resize: "vertical",
    boxSizing: "border-box",
    padding: "12px",
    border: "1px solid #cbd5e1",
    borderRadius: "8px",
    background: "#101828",
    color: "#e2e8f0",
    fontFamily: "monospace",
    fontSize: "13px",
    lineHeight: 1.6,
  },
  button: {
    border: 0,
    borderRadius: "7px",
    padding: "10px 16px",
    fontWeight: 600,
    cursor: "pointer",
    background: "#3448a5",
    color: "#fff",
  },
  secondaryButton: {
    border: "1px solid #cbd5e1",
    borderRadius: "7px",
    padding: "9px 14px",
    cursor: "pointer",
    background: "#fff",
    color: "#344054",
  },
  operation: {
    border: "1px solid #e2e8f0",
    borderRadius: "9px",
    padding: "16px",
    marginTop: "12px",
  },
  field: {
    width: "100%",
    boxSizing: "border-box",
    border: "1px solid #cbd5e1",
    borderRadius: "6px",
    padding: "8px",
    marginTop: "5px",
  },
  result: {
    border: "1px solid #e2e8f0",
    borderRadius: "8px",
    padding: "14px",
    marginTop: "12px",
  },
};

function validateContract(contract) {
  if (
    !contract ||
    typeof contract !== "object" ||
    !Array.isArray(contract.operations) ||
    contract.operations.length === 0
  ) {
    throw new Error("Contract must contain a non-empty operations array.");
  }

  const seen = new Set();

  return contract.operations.map((operation, index) => {
    if (!operation || typeof operation !== "object") {
      throw new Error(`Operation ${index + 1} must be an object.`);
    }

    const { id, method, path, request, response } = operation;

    if (typeof id !== "string" || !id.trim()) {
      throw new Error(`Operation ${index + 1} must have a non-empty id.`);
    }

    if (seen.has(id)) {
      throw new Error(`Duplicate operation id: ${id}`);
    }
    seen.add(id);

    if (typeof method !== "string" || !method.trim()) {
      throw new Error(`Operation "${id}" must have a method.`);
    }

    if (
      typeof path !== "string" ||
      !path.startsWith("/") ||
      path.includes("?")
    ) {
      throw new Error(`Operation "${id}" must have a valid absolute path.`);
    }

    if (!request || typeof request !== "object" || Array.isArray(request)) {
      throw new Error(`Operation "${id}" must define a request object.`);
    }

    if (!response || typeof response !== "object" || Array.isArray(response)) {
      throw new Error(`Operation "${id}" must define a response object.`);
    }

    const requiredQuery = request.requiredQuery ?? [];
    const requiredBodyFields = response.requiredBodyFields ?? [];

    if (
      !Array.isArray(requiredQuery) ||
      !requiredQuery.every((item) => typeof item === "string" && item.trim())
    ) {
      throw new Error(`Operation "${id}" has invalid requiredQuery fields.`);
    }

    if (
      !Array.isArray(requiredBodyFields) ||
      !requiredBodyFields.every(
        (item) => typeof item === "string" && item.trim(),
      )
    ) {
      throw new Error(
        `Operation "${id}" has invalid requiredBodyFields fields.`,
      );
    }

    if (
      !Number.isInteger(response.status) ||
      response.status < 100 ||
      response.status > 599
    ) {
      throw new Error(`Operation "${id}" must have a valid response status.`);
    }

    return {
      id,
      method: method.trim().toUpperCase(),
      path,
      requiredQuery,
      expectedStatus: response.status,
      requiredBodyFields,
      requestEnabled: true,
      responseEnabled: true,
    };
  });
}

function matchesPath(pattern, actualPath) {
  if (typeof actualPath !== "string" || !actualPath.startsWith("/")) {
    return false;
  }

  const expectedSegments = pattern.split("/");
  const actualSegments = actualPath.split("/");

  if (expectedSegments.length !== actualSegments.length) {
    return false;
  }

  return expectedSegments.every((segment, index) => {
    const actual = actualSegments[index];

    if (/^\{[^{}]+\}$/.test(segment)) {
      return actual.length > 0;
    }

    return segment === actual;
  });
}

function evaluateOperation(check, scenario) {
  const assertions = [];

  if (!scenario) {
    return {
      operationId: check.id,
      passed: false,
      assertions: [
        {
          name: "Mock scenario",
          passed: false,
          message: "No scenario was provided for this operation.",
        },
      ],
    };
  }

  if (check.requestEnabled) {
    const request = scenario.request ?? {};
    const actualMethod =
      typeof request.method === "string" ? request.method.toUpperCase() : "";

    assertions.push({
      name: "Request method",
      passed: actualMethod === check.method,
      message: `Expected ${check.method}, received ${actualMethod || "none"}.`,
    });

    const pathPassed = matchesPath(check.path, request.path);

    assertions.push({
      name: "Request path",
      passed: pathPassed,
      message: pathPassed
        ? "Request path matches the contract."
        : `Request path does not match ${check.path}.`,
    });

    const query =
      request.query &&
      typeof request.query === "object" &&
      !Array.isArray(request.query)
        ? request.query
        : {};

    check.requiredQuery.forEach((key) => {
      const passed = Object.prototype.hasOwnProperty.call(query, key);

      assertions.push({
        name: `Required query: ${key}`,
        passed,
        message: passed
          ? `Query parameter "${key}" is present.`
          : `Missing query parameter "${key}".`,
      });
    });
  }

  if (check.responseEnabled) {
    const response = scenario.response ?? {};
    const statusPassed = response.status === check.expectedStatus;

    assertions.push({
      name: "Response status",
      passed: statusPassed,
      message: `Expected ${check.expectedStatus}, received ${
        response.status ?? "none"
      }.`,
    });

    const body =
      response.body &&
      typeof response.body === "object" &&
      !Array.isArray(response.body)
        ? response.body
        : {};

    check.requiredBodyFields.forEach((field) => {
      const passed = Object.prototype.hasOwnProperty.call(body, field);

      assertions.push({
        name: `Response field: ${field}`,
        passed,
        message: passed
          ? `Response field "${field}" exists.`
          : `Missing response field "${field}".`,
      });
    });
  }

  return {
    operationId: check.id,
    passed: assertions.every((assertion) => assertion.passed),
    assertions,
  };
}

export function App() {
  const [contractText, setContractText] = useState(
    JSON.stringify(DEFAULT_CONTRACT, null, 2),
  );
  const [scenarioText, setScenarioText] = useState(
    JSON.stringify(DEFAULT_SCENARIOS, null, 2),
  );
  const [checks, setChecks] = useState([]);
  const [results, setResults] = useState(null);
  const [error, setError] = useState("");

  const handleContractChange = (value) => {
    setContractText(value);
    setChecks([]);
    setResults(null);
    setError("");
  };

  const handleScenariosChange = (value) => {
    setScenarioText(value);
    setResults(null);
    setError("");
  };

  function generateChecks() {
    try {
      const contract = JSON.parse(contractText);
      const generated = validateContract(contract);

      setChecks(generated);
      setResults(null);
      setError("");
    } catch (err) {
      setChecks([]);
      setResults(null);
      setError(err instanceof Error ? err.message : "Invalid contract.");
    }
  }

  function updateCheck(id, changes) {
    setChecks((current) =>
      current.map((check) =>
        check.id === id ? { ...check, ...changes } : check,
      ),
    );
    setResults(null);
  }

  function runTests() {
    if (checks.length === 0) {
      setError("Generate checks from a valid contract before running tests.");
      setResults(null);
      return;
    }

    try {
      const scenarios = JSON.parse(scenarioText);

      if (!Array.isArray(scenarios)) {
        throw new Error("Mock scenarios must be a JSON array.");
      }

      const resultsByOperation = checks.map((check) => {
        const scenario = scenarios.find(
          (item) => item?.operationId === check.id,
        );

        return evaluateOperation(check, scenario);
      });

      const passed = resultsByOperation.every((result) => result.passed);

      setResults({
        passed,
        operations: resultsByOperation,
        passedAssertions: resultsByOperation.reduce(
          (total, result) =>
            total +
            result.assertions.filter((assertion) => assertion.passed).length,
          0,
        ),
        totalAssertions: resultsByOperation.reduce(
          (total, result) => total + result.assertions.length,
          0,
        ),
      });

      setError("");
    } catch (err) {
      setResults(null);
      setError(err instanceof Error ? err.message : "Invalid mock scenarios.");
    }
  }

  return (
    <main style={styles.app}>
      <div style={styles.shell}>
        <header style={{ marginBottom: "22px" }}>
          <h1 style={{ ...styles.heading, fontSize: "27px" }}>
            API Contract Test Builder
          </h1>
          <p style={styles.muted}>
            Generate request and response assertions, then execute them against
            mock scenarios.
          </p>
        </header>

        <section style={styles.panel}>
          <h2 style={{ ...styles.heading, fontSize: "17px" }}>API Contract</h2>
          <label style={styles.label} htmlFor="contract-editor">
            Contract JSON
          </label>
          <textarea
            id="contract-editor"
            data-testid="contract-editor"
            aria-label="Contract JSON"
            spellCheck={false}
            value={contractText}
            onChange={(event) => handleContractChange(event.target.value)}
            style={styles.editor}
          />
          <button
            type="button"
            data-testid="generate-checks"
            onClick={generateChecks}
            style={{ ...styles.button, marginTop: "12px" }}
          >
            Generate Checks
          </button>
        </section>

        <section style={styles.panel}>
          <h2 style={{ ...styles.heading, fontSize: "17px" }}>
            Mock Scenarios
          </h2>
          <label style={styles.label} htmlFor="scenarios-editor">
            Scenarios JSON
          </label>
          <textarea
            id="scenarios-editor"
            data-testid="scenarios-editor"
            aria-label="Mock scenarios JSON"
            spellCheck={false}
            value={scenarioText}
            onChange={(event) => handleScenariosChange(event.target.value)}
            style={styles.editor}
          />
        </section>

        {error && (
          <div
            data-testid="error-message"
            role="alert"
            style={{
              ...styles.panel,
              color: "#b42318",
              borderColor: "#fecdca",
              background: "#fff5f4",
            }}
          >
            {error}
          </div>
        )}

        {checks.length > 0 && (
          <section style={styles.panel} data-testid="generated-checks">
            <h2 style={{ ...styles.heading, fontSize: "17px" }}>
              Generated Checks
            </h2>
            <p style={styles.muted}>
              {checks.length} operation(s) generated. Configure the assertions
              before running the mock tests.
            </p>

            {checks.map((check) => (
              <article
                key={check.id}
                style={styles.operation}
                data-testid="generated-operation"
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    gap: "12px",
                    flexWrap: "wrap",
                  }}
                >
                  <strong>{check.id}</strong>
                  <code>
                    {check.method} {check.path}
                  </code>
                </div>

                <label
                  style={{
                    display: "flex",
                    gap: "8px",
                    alignItems: "center",
                    marginTop: "14px",
                    fontSize: "13px",
                  }}
                >
                  <input
                    type="checkbox"
                    aria-label={`Enable request checks for ${check.id}`}
                    checked={check.requestEnabled}
                    onChange={(event) =>
                      updateCheck(check.id, {
                        requestEnabled: event.target.checked,
                      })
                    }
                  />
                  Enable request checks
                </label>

                <label
                  style={{
                    display: "flex",
                    gap: "8px",
                    alignItems: "center",
                    marginTop: "8px",
                    fontSize: "13px",
                  }}
                >
                  <input
                    type="checkbox"
                    aria-label={`Enable response checks for ${check.id}`}
                    checked={check.responseEnabled}
                    onChange={(event) =>
                      updateCheck(check.id, {
                        responseEnabled: event.target.checked,
                      })
                    }
                  />
                  Enable response checks
                </label>

                <div style={{ marginTop: "14px" }}>
                  <label
                    style={styles.label}
                    htmlFor={`expected-status-${check.id}`}
                  >
                    Expected response status
                  </label>
                  <input
                    id={`expected-status-${check.id}`}
                    aria-label={`Expected response status for ${check.id}`}
                    type="number"
                    min="100"
                    max="599"
                    value={check.expectedStatus}
                    onChange={(event) =>
                      updateCheck(check.id, {
                        expectedStatus:
                          event.target.value === ""
                            ? ""
                            : Number(event.target.value),
                      })
                    }
                    style={styles.field}
                  />
                </div>

                <div style={{ marginTop: "12px" }}>
                  <label
                    style={styles.label}
                    htmlFor={`required-fields-${check.id}`}
                  >
                    Required response body fields (comma-separated)
                  </label>
                  <input
                    id={`required-fields-${check.id}`}
                    aria-label={`Required response fields for ${check.id}`}
                    value={check.requiredBodyFields.join(", ")}
                    onChange={(event) =>
                      updateCheck(check.id, {
                        requiredBodyFields: event.target.value
                          .split(",")
                          .map((field) => field.trim())
                          .filter(Boolean),
                      })
                    }
                    style={styles.field}
                  />
                </div>
              </article>
            ))}
          </section>
        )}

        <section style={styles.panel}>
          <button
            type="button"
            data-testid="run-tests"
            onClick={runTests}
            style={styles.button}
          >
            Run Mock Tests
          </button>

          <div
            data-testid="test-results"
            aria-live="polite"
            style={{ marginTop: "16px" }}
          >
            {results && (
              <>
                <div
                  data-testid="overall-result"
                  role="status"
                  style={{
                    padding: "14px",
                    borderRadius: "8px",
                    background: results.passed ? "#ecfdf3" : "#fff1f0",
                    color: results.passed ? "#027a48" : "#b42318",
                    fontWeight: 700,
                  }}
                >
                  {results.passed ? "All tests passed." : "Some tests failed."}{" "}
                  {results.passedAssertions}/{results.totalAssertions}{" "}
                  assertions passed.
                </div>

                {results.operations.map((operation) => (
                  <article
                    key={operation.operationId}
                    data-testid="operation-result"
                    style={styles.result}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        gap: "10px",
                      }}
                    >
                      <strong>{operation.operationId}</strong>
                      <span
                        style={{
                          color: operation.passed ? "#027a48" : "#b42318",
                          fontWeight: 700,
                        }}
                      >
                        {operation.passed ? "PASS" : "FAIL"}
                      </span>
                    </div>

                    {operation.assertions.map((assertion, index) => (
                      <div
                        key={`${assertion.name}-${index}`}
                        style={{
                          fontSize: "13px",
                          marginTop: "10px",
                          color: assertion.passed ? "#027a48" : "#b42318",
                        }}
                      >
                        {assertion.passed ? "✓" : "✕"} {assertion.name}:{" "}
                        {assertion.message}
                      </div>
                    ))}
                  </article>
                ))}
              </>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
