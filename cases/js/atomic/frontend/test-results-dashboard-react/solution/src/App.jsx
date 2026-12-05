import React, { useMemo, useState } from "react";

const initialRuns = [
  {
    id: "RUN-501",
    branch: "release/2.8",
    commit: "a91f3c2",
    timestamp: "2026-12-02 14:32",
    status: "Failed",
    passed: 42,
    failed: 2,
    skipped: 1,
    duration: 184,
    tests: [
      {
        id: "test-1",
        name: "checkout completes payment",
        status: "Passed",
        duration: 1240,
        message: "",
      },
      {
        id: "test-2",
        name: "inventory reservation",
        status: "Failed",
        duration: 3020,
        message: "Expected HTTP 200 but received HTTP 503.",
      },
      {
        id: "test-3",
        name: "user login",
        status: "Passed",
        duration: 840,
        message: "",
      },
      {
        id: "test-4",
        name: "cart recalculation",
        status: "Failed",
        duration: 2160,
        message: "Expected total 149.00 but received 159.00.",
      },
      {
        id: "test-5",
        name: "email notification",
        status: "Skipped",
        duration: 0,
        message: "Skipped by test configuration.",
      },
    ],
  },
  {
    id: "RUN-500",
    branch: "main",
    commit: "7bc20e1",
    timestamp: "2026-12-02 11:10",
    status: "Passed",
    passed: 45,
    failed: 0,
    skipped: 0,
    duration: 161,
    tests: [
      {
        id: "test-6",
        name: "checkout completes payment",
        status: "Passed",
        duration: 1180,
        message: "",
      },
      {
        id: "test-7",
        name: "inventory reservation",
        status: "Passed",
        duration: 920,
        message: "",
      },
      {
        id: "test-8",
        name: "user login",
        status: "Passed",
        duration: 810,
        message: "",
      },
      {
        id: "test-9",
        name: "cart recalculation",
        status: "Passed",
        duration: 2050,
        message: "",
      },
    ],
  },
  {
    id: "RUN-499",
    branch: "main",
    commit: "e821b40",
    timestamp: "2026-12-01 18:45",
    status: "Passed",
    passed: 44,
    failed: 1,
    skipped: 0,
    duration: 172,
    tests: [
      {
        id: "test-10",
        name: "checkout completes payment",
        status: "Failed",
        duration: 1300,
        message: "Payment confirmation timed out.",
      },
      {
        id: "test-11",
        name: "inventory reservation",
        status: "Passed",
        duration: 940,
        message: "",
      },
      {
        id: "test-12",
        name: "user login",
        status: "Passed",
        duration: 800,
        message: "",
      },
      {
        id: "test-13",
        name: "cart recalculation",
        status: "Passed",
        duration: 1980,
        message: "",
      },
    ],
  },
];

const allTestNames = [
  "checkout completes payment",
  "inventory reservation",
  "user login",
  "cart recalculation",
  "email notification",
  "search returns relevant products",
  "order cancellation",
  "profile update",
  "session expiration",
  "invoice generation",
  "discount calculation",
  "shipping estimate",
];

const testHistory = [
  {
    name: "checkout completes payment",
    outcomes: ["Failed", "Passed", "Passed"],
  },
  {
    name: "inventory reservation",
    outcomes: ["Failed", "Passed", "Passed"],
  },
  {
    name: "user login",
    outcomes: ["Passed", "Passed", "Passed"],
  },
  {
    name: "cart recalculation",
    outcomes: ["Failed", "Passed", "Passed"],
  },
  {
    name: "email notification",
    outcomes: ["Skipped", "Passed", "Passed"],
  },
];

const selectorFixtures = {
  '[data-testid="checkout-submit"]': {
    description: "Checkout submit button",
    count: 1,
  },
  "#login-form": {
    description: "User login form",
    count: 1,
  },
  ".product-card": {
    description: "Product card component",
    count: 6,
  },
  '[aria-label="Search products"]': {
    description: "Product search input",
    count: 1,
  },
};

const initialVisuals = [
  {
    name: "Checkout page",
    baseline: "checkout-baseline-v12.png",
    current: "checkout-current-v13.png",
    differences: 2,
  },
  {
    name: "Login page",
    baseline: "login-baseline-v8.png",
    current: "login-current-v8.png",
    differences: 0,
  },
  {
    name: "Product listing",
    baseline: "products-baseline-v21.png",
    current: "products-current-v22.png",
    differences: 1,
  },
];

const performanceMetrics = [
  {
    id: "lcp",
    name: "Largest Contentful Paint",
    abbreviation: "LCP",
    value: 2800,
    unit: "ms",
    budget: 2500,
    lowerIsBetter: true,
  },
  {
    id: "cls",
    name: "Cumulative Layout Shift",
    abbreviation: "CLS",
    value: 0.08,
    unit: "",
    budget: 0.1,
    lowerIsBetter: true,
  },
  {
    id: "inp",
    name: "Interaction to Next Paint",
    abbreviation: "INP",
    value: 190,
    unit: "ms",
    budget: 200,
    lowerIsBetter: true,
  },
];

const initialAccessibilityFindings = [
  {
    id: "a11y-1",
    severity: "Critical",
    description: "Interactive element has no accessible name.",
    element: "button.checkout-icon",
  },
  {
    id: "a11y-2",
    severity: "Serious",
    description: "Form field is missing an associated label.",
    element: "input#postal-code",
  },
  {
    id: "a11y-3",
    severity: "Moderate",
    description: "Text contrast is below the recommended threshold.",
    element: ".secondary-text",
  },
];

const panelStyle = {
  background: "#fff",
  border: "1px solid #e2e8f0",
  borderRadius: 12,
  padding: 16,
};

const buttonStyle = {
  border: 0,
  borderRadius: 7,
  padding: "8px 12px",
  background: "#2459c5",
  color: "#fff",
  fontSize: 11,
  fontWeight: 750,
  cursor: "pointer",
};

const inputStyle = {
  width: "100%",
  boxSizing: "border-box",
  padding: "9px 10px",
  border: "1px solid #cbd5e1",
  borderRadius: 7,
  background: "#fff",
  color: "#17243a",
  fontSize: 12,
};

const statusColors = {
  Passed: { color: "#16845b", background: "#dcfce7" },
  Failed: { color: "#b42318", background: "#fee4e2" },
  Skipped: { color: "#64748b", background: "#f1f5f9" },
  Flaky: { color: "#a15c07", background: "#fff1d6" },
  Ready: { color: "#16845b", background: "#dcfce7" },
  Blocked: { color: "#b42318", background: "#fee4e2" },
  Critical: { color: "#b42318", background: "#fee4e2" },
  Serious: { color: "#b54708", background: "#ffead5" },
  Moderate: { color: "#936b12", background: "#fff4cc" },
};

function Badge({ value }) {
  const colors = statusColors[value] || {
    color: "#475569",
    background: "#f1f5f9",
  };

  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        borderRadius: 20,
        padding: "4px 8px",
        fontSize: 10,
        fontWeight: 800,
        color: colors.color,
        background: colors.background,
        whiteSpace: "nowrap",
      }}
    >
      {value}
    </span>
  );
}

function SectionTitle({ title, subtitle, trailing }) {
  return (
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "flex-start",
        gap: 12,
        flexWrap: "wrap",
        marginBottom: 13,
      }}
    >
      <div>
        <h2 style={{ fontSize: 14, margin: 0 }}>{title}</h2>
        {subtitle && (
          <p
            style={{
              fontSize: 10,
              color: "#64748b",
              margin: "5px 0 0",
            }}
          >
            {subtitle}
          </p>
        )}
      </div>
      {trailing}
    </div>
  );
}

function formatMetric(metric) {
  return `${metric.value}${metric.unit ? ` ${metric.unit}` : ""}`;
}

export function App() {
  const [runs] = useState(initialRuns);
  const [selectedRunId, setSelectedRunId] = useState("RUN-501");
  const [shardCount, setShardCount] = useState("3");

  const [stepInput, setStepInput] = useState("");
  const [recordedSteps, setRecordedSteps] = useState([
    {
      id: "step-1",
      description: "Initialize test environment",
      time: "14:30:02",
    },
    {
      id: "step-2",
      description: "Load checkout fixture",
      time: "14:30:04",
    },
  ]);
  const [stepError, setStepError] = useState("");

  const [selectorInput, setSelectorInput] = useState(
    '[data-testid="checkout-submit"]',
  );
  const [selectorResult, setSelectorResult] = useState(null);
  const [selectorError, setSelectorError] = useState("");

  const [visuals, setVisuals] = useState(initialVisuals);

  const selectedRun = runs.find((run) => run.id === selectedRunId);

  const flakyTests = useMemo(
    () =>
      testHistory
        .filter((test) => {
          const hasPass = test.outcomes.includes("Passed");
          const hasFail = test.outcomes.includes("Failed");
          return hasPass && hasFail;
        })
        .map((test) => ({
          ...test,
          passed: test.outcomes.filter((outcome) => outcome === "Passed")
            .length,
          failed: test.outcomes.filter((outcome) => outcome === "Failed")
            .length,
          total: test.outcomes.length,
        })),
    [],
  );

  const shards = useMemo(() => {
    const count = Number(shardCount);
    const groups = Array.from({ length: count }, (_, index) => ({
      id: index + 1,
      tests: [],
    }));

    allTestNames.forEach((test, index) => {
      groups[index % count].tests.push(test);
    });

    return groups;
  }, [shardCount]);

  const totalVisualDifferences = visuals.reduce(
    (total, visual) => total + visual.differences,
    0,
  );

  const performanceResults = performanceMetrics.map((metric) => ({
    ...metric,
    passed: metric.value <= metric.budget,
  }));

  const criticalFindings = initialAccessibilityFindings.filter(
    (finding) => finding.severity === "Critical",
  ).length;

  const readinessReasons = [];

  if (runs[0].status !== "Passed" || runs[0].failed > 0) {
    readinessReasons.push("The latest test run contains failures.");
  }

  if (flakyTests.length > 0) {
    readinessReasons.push(
      `${flakyTests.length} flaky tests require investigation.`,
    );
  }

  if (totalVisualDifferences > 0) {
    readinessReasons.push(
      `${totalVisualDifferences} visual differences remain unreviewed.`,
    );
  }

  if (performanceResults.some((metric) => !metric.passed)) {
    readinessReasons.push("One or more performance budgets are exceeded.");
  }

  if (criticalFindings > 0) {
    readinessReasons.push(
      `${criticalFindings} unresolved critical accessibility finding(s) remain.`,
    );
  }

  const releaseReady = readinessReasons.length === 0;

  function recordStep(event) {
    event.preventDefault();

    const description = stepInput.trim();

    if (!description) {
      setStepError("Enter a step description before recording.");
      return;
    }

    setRecordedSteps((current) => [
      ...current,
      {
        id: `step-${Date.now()}`,
        description,
        time: new Date().toLocaleTimeString("en-GB"),
      },
    ]);

    setStepInput("");
    setStepError("");
  }

  function inspectSelector(event) {
    event.preventDefault();

    const selector = selectorInput.trim();

    if (!selector) {
      setSelectorResult(null);
      setSelectorError("Enter a CSS selector to inspect.");
      return;
    }

    const fixture = selectorFixtures[selector];

    setSelectorError("");
    setSelectorResult(
      fixture
        ? {
            selector,
            found: true,
            description: fixture.description,
            count: fixture.count,
          }
        : {
            selector,
            found: false,
            description: "No matching element in the inspection fixtures.",
            count: 0,
          },
    );
  }

  function acceptSnapshot(name) {
    setVisuals((current) =>
      current.map((visual) =>
        visual.name === name
          ? {
              ...visual,
              baseline: visual.current,
              differences: 0,
            }
          : visual,
      ),
    );
  }

  return (
    <main
      data-testid="test-results-dashboard"
      style={{
        minHeight: "100vh",
        boxSizing: "border-box",
        padding: "24px clamp(14px, 3vw, 36px) 40px",
        background: "#f3f6fb",
        color: "#17243a",
        fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif",
      }}
    >
      <div style={{ maxWidth: 1480, margin: "0 auto" }}>
        <header
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 14,
            marginBottom: 20,
          }}
        >
          <div>
            <div
              style={{
                fontSize: 10,
                fontWeight: 800,
                letterSpacing: 1.5,
                color: "#64748b",
              }}
            >
              ENGINEERING QUALITY / AUTOMATION
            </div>
            <h1 style={{ fontSize: 29, margin: "7px 0 4px" }}>
              Test Results Dashboard
            </h1>
            <p style={{ color: "#64748b", fontSize: 12, margin: 0 }}>
              Execution health, test reliability, and release confidence
            </p>
          </div>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <Badge value={releaseReady ? "Ready" : "Blocked"} />
            <span style={{ color: "#64748b", fontSize: 10 }}>Release/2.8</span>
          </div>
        </header>

        <section
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
            gap: 12,
            marginBottom: 16,
          }}
        >
          {[
            ["Total test cases", "45"],
            ["Latest run", runs[0].status],
            ["Flaky tests", flakyTests.length],
            ["Visual differences", totalVisualDifferences],
          ].map(([label, value]) => (
            <div key={label} style={panelStyle}>
              <div style={{ color: "#64748b", fontSize: 10 }}>{label}</div>
              <div style={{ fontSize: 23, fontWeight: 800, marginTop: 7 }}>
                {value}
              </div>
            </div>
          ))}
        </section>

        <section style={{ ...panelStyle, marginBottom: 14 }}>
          <SectionTitle
            title="Run history"
            subtitle="Select a run to inspect its execution results"
          />

          <div
            data-testid="run-history"
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))",
              gap: 9,
            }}
          >
            {runs.map((run) => (
              <button
                key={run.id}
                type="button"
                data-testid="run-item"
                aria-pressed={selectedRunId === run.id}
                onClick={() => setSelectedRunId(run.id)}
                style={{
                  textAlign: "left",
                  cursor: "pointer",
                  padding: 11,
                  borderRadius: 9,
                  border:
                    selectedRunId === run.id
                      ? "1px solid #4677d5"
                      : "1px solid #e2e8f0",
                  background: selectedRunId === run.id ? "#f0f5ff" : "#fff",
                  color: "#17243a",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 8,
                  }}
                >
                  <strong style={{ fontSize: 12 }}>{run.id}</strong>
                  <Badge value={run.status} />
                </div>
                <div
                  style={{
                    color: "#64748b",
                    fontSize: 10,
                    marginTop: 7,
                  }}
                >
                  {run.branch} · {run.commit}
                </div>
                <div
                  style={{
                    display: "flex",
                    gap: 10,
                    marginTop: 10,
                    fontSize: 10,
                  }}
                >
                  <span style={{ color: "#16845b" }}>{run.passed} passed</span>
                  <span style={{ color: "#b42318" }}>{run.failed} failed</span>
                  <span style={{ color: "#64748b" }}>{run.duration} s</span>
                </div>
                <div
                  style={{
                    fontSize: 10,
                    color: "#94a3b8",
                    marginTop: 6,
                  }}
                >
                  {run.timestamp}
                </div>
              </button>
            ))}
          </div>
        </section>

        {selectedRun && (
          <section
            data-testid="selected-run-details"
            style={{ ...panelStyle, marginBottom: 14 }}
          >
            <SectionTitle
              title={`Execution details · ${selectedRun.id}`}
              subtitle={`${selectedRun.branch} · ${selectedRun.commit} · ${selectedRun.duration} seconds`}
              trailing={<Badge value={selectedRun.status} />}
            />

            <div
              style={{
                display: "flex",
                gap: 8,
                flexWrap: "wrap",
                marginBottom: 12,
              }}
            >
              {[
                ["Passed", selectedRun.passed],
                ["Failed", selectedRun.failed],
                ["Skipped", selectedRun.skipped],
              ].map(([label, count]) => (
                <div
                  key={label}
                  style={{
                    padding: "7px 10px",
                    borderRadius: 7,
                    background: "#f8fafc",
                    fontSize: 11,
                  }}
                >
                  <strong>{count}</strong>{" "}
                  <span style={{ color: "#64748b" }}>{label}</span>
                </div>
              ))}
            </div>

            <div
              data-testid="run-test-results"
              style={{ display: "grid", gap: 7 }}
            >
              {selectedRun.tests.map((test) => (
                <div
                  key={test.id}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 12,
                    padding: "9px 10px",
                    border: "1px solid #edf1f6",
                    borderRadius: 7,
                    flexWrap: "wrap",
                  }}
                >
                  <div>
                    <div style={{ fontSize: 11, fontWeight: 700 }}>
                      {test.name}
                    </div>
                    {test.message && (
                      <div
                        style={{
                          fontSize: 10,
                          color: "#b42318",
                          marginTop: 4,
                        }}
                      >
                        {test.message}
                      </div>
                    )}
                  </div>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 10,
                    }}
                  >
                    <span style={{ color: "#64748b", fontSize: 10 }}>
                      {test.duration} ms
                    </span>
                    <Badge value={test.status} />
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        <section
          data-testid="flaky-tests"
          style={{ ...panelStyle, marginBottom: 14 }}
        >
          <SectionTitle
            title="Flaky-test detection"
            subtitle="Tests with both passing and failing historical outcomes"
            trailing={<Badge value={`${flakyTests.length} Flaky`} />}
          />

          {flakyTests.map((test) => (
            <div
              key={test.name}
              data-testid="flaky-test-item"
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 12,
                padding: "10px 0",
                borderBottom: "1px solid #edf1f6",
                flexWrap: "wrap",
              }}
            >
              <div>
                <div style={{ fontSize: 11, fontWeight: 750 }}>{test.name}</div>
                <div
                  style={{
                    color: "#64748b",
                    fontSize: 10,
                    marginTop: 4,
                  }}
                >
                  {test.total} observed executions
                </div>
              </div>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  fontSize: 10,
                }}
              >
                <span style={{ color: "#16845b" }}>{test.passed} passed</span>
                <span style={{ color: "#b42318" }}>{test.failed} failed</span>
                <Badge value="Flaky" />
              </div>
            </div>
          ))}
        </section>

        <section
          data-testid="suite-sharding"
          style={{ ...panelStyle, marginBottom: 14 }}
        >
          <SectionTitle
            title="Suite sharding"
            subtitle="Distribute the test suite across parallel execution groups"
            trailing={
              <label
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  fontSize: 11,
                  fontWeight: 700,
                }}
              >
                Shard count
                <select
                  data-testid="shard-count"
                  aria-label="Shard count"
                  value={shardCount}
                  onChange={(event) => setShardCount(event.target.value)}
                  style={{ ...inputStyle, width: 75 }}
                >
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((count) => (
                    <option key={count} value={count}>
                      {count}
                    </option>
                  ))}
                </select>
              </label>
            }
          />

          <div
            data-testid="shard-list"
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
              gap: 10,
            }}
          >
            {shards.map((shard) => (
              <div
                key={shard.id}
                data-testid="shard-item"
                style={{
                  border: "1px solid #e2e8f0",
                  borderRadius: 8,
                  padding: 11,
                  minWidth: 0,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    marginBottom: 9,
                  }}
                >
                  <strong style={{ fontSize: 11 }}>Shard {shard.id}</strong>
                  <Badge value={`${shard.tests.length} tests`} />
                </div>
                {shard.tests.map((test) => (
                  <div
                    key={test}
                    style={{
                      fontSize: 10,
                      color: "#475569",
                      padding: "5px 0",
                      borderTop: "1px solid #f1f5f9",
                    }}
                  >
                    {test}
                  </div>
                ))}
              </div>
            ))}
          </div>
        </section>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
            gap: 14,
            marginBottom: 14,
          }}
        >
          <section data-testid="step-recording" style={panelStyle}>
            <SectionTitle
              title="Execution-step recording"
              subtitle="Record the sequence of actions performed during a test"
            />

            <form onSubmit={recordStep} style={{ display: "flex", gap: 7 }}>
              <input
                data-testid="step-input"
                aria-label="Execution step"
                placeholder="Describe an execution step"
                value={stepInput}
                onChange={(event) => setStepInput(event.target.value)}
                style={inputStyle}
              />
              <button
                type="submit"
                data-testid="record-step-button"
                style={buttonStyle}
              >
                Record
              </button>
            </form>

            {stepError && (
              <p role="alert" style={{ color: "#b42318", fontSize: 10 }}>
                {stepError}
              </p>
            )}

            <div
              data-testid="recorded-steps"
              style={{ display: "grid", gap: 8, marginTop: 14 }}
            >
              {recordedSteps.map((step, index) => (
                <div
                  key={step.id}
                  style={{
                    display: "flex",
                    gap: 9,
                    alignItems: "flex-start",
                    fontSize: 11,
                  }}
                >
                  <span
                    style={{
                      width: 20,
                      height: 20,
                      flexShrink: 0,
                      borderRadius: "50%",
                      background: "#edf3ff",
                      color: "#2459c5",
                      display: "grid",
                      placeItems: "center",
                      fontSize: 9,
                      fontWeight: 800,
                    }}
                  >
                    {index + 1}
                  </span>
                  <div style={{ minWidth: 0 }}>
                    <div>{step.description}</div>
                    <div
                      style={{
                        color: "#94a3b8",
                        fontSize: 9,
                        marginTop: 3,
                      }}
                    >
                      {step.time}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section data-testid="selector-inspection" style={panelStyle}>
            <SectionTitle
              title="Selector inspection"
              subtitle="Inspect selectors against the available fixture elements"
            />

            <form
              onSubmit={inspectSelector}
              style={{ display: "grid", gap: 8 }}
            >
              <input
                data-testid="selector-input"
                aria-label="CSS selector"
                placeholder="Enter a CSS selector"
                value={selectorInput}
                onChange={(event) => setSelectorInput(event.target.value)}
                style={inputStyle}
              />
              <button
                type="submit"
                data-testid="inspect-selector-button"
                style={{ ...buttonStyle, justifySelf: "start" }}
              >
                Inspect selector
              </button>
            </form>

            {selectorError && (
              <p role="alert" style={{ color: "#b42318", fontSize: 10 }}>
                {selectorError}
              </p>
            )}

            {selectorResult && (
              <div
                data-testid="selector-result"
                style={{
                  marginTop: 12,
                  borderRadius: 8,
                  padding: 11,
                  background: selectorResult.found ? "#f0fdf4" : "#fff7ed",
                  border: `1px solid ${
                    selectorResult.found ? "#bbebcb" : "#fed7aa"
                  }`,
                }}
              >
                <Badge value={selectorResult.found ? "Passed" : "Failed"} />
                <div
                  style={{
                    fontSize: 10,
                    fontWeight: 700,
                    marginTop: 8,
                    overflowWrap: "anywhere",
                  }}
                >
                  {selectorResult.selector}
                </div>
                <p
                  style={{
                    fontSize: 11,
                    color: "#475569",
                    margin: "6px 0",
                  }}
                >
                  {selectorResult.description}
                </p>
                <div style={{ fontSize: 10 }}>
                  Match count: <strong>{selectorResult.count}</strong>
                </div>
              </div>
            )}
          </section>
        </div>

        <section
          data-testid="visual-regression"
          style={{ ...panelStyle, marginBottom: 14 }}
        >
          <SectionTitle
            title="Visual regression comparison"
            subtitle="Compare current snapshots against their approved baselines"
            trailing={<Badge value={`${totalVisualDifferences} differences`} />}
          />

          <div
            data-testid="visual-diff-count"
            style={{
              fontSize: 12,
              fontWeight: 800,
              marginBottom: 10,
            }}
          >
            {totalVisualDifferences} visual differences detected
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))",
              gap: 10,
            }}
          >
            {visuals.map((visual) => (
              <div
                key={visual.name}
                style={{
                  border: "1px solid #e2e8f0",
                  borderRadius: 8,
                  padding: 11,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    gap: 8,
                  }}
                >
                  <strong style={{ fontSize: 11 }}>{visual.name}</strong>
                  <Badge value={visual.differences > 0 ? "Failed" : "Passed"} />
                </div>
                <div
                  style={{
                    color: "#64748b",
                    fontSize: 10,
                    marginTop: 10,
                    overflowWrap: "anywhere",
                  }}
                >
                  Baseline: {visual.baseline}
                </div>
                <div
                  style={{
                    color: "#64748b",
                    fontSize: 10,
                    marginTop: 5,
                    overflowWrap: "anywhere",
                  }}
                >
                  Current: {visual.current}
                </div>
                <div style={{ fontSize: 10, marginTop: 9 }}>
                  Differences: <strong>{visual.differences}</strong>
                </div>
                {visual.differences > 0 && (
                  <button
                    type="button"
                    data-testid="accept-snapshot-button"
                    onClick={() => acceptSnapshot(visual.name)}
                    style={{ ...buttonStyle, marginTop: 10 }}
                  >
                    Accept current snapshot
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
            gap: 14,
            marginBottom: 14,
          }}
        >
          <section data-testid="performance-signals" style={panelStyle}>
            <SectionTitle
              title="Performance signals"
              subtitle="Measured values compared with configured budgets"
            />

            <div style={{ display: "grid", gap: 12 }}>
              {performanceResults.map((metric) => (
                <div
                  key={metric.id}
                  style={{
                    borderBottom: "1px solid #edf1f6",
                    paddingBottom: 10,
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      gap: 8,
                    }}
                  >
                    <strong style={{ fontSize: 11 }}>
                      {metric.abbreviation}
                    </strong>
                    <Badge value={metric.passed ? "Passed" : "Failed"} />
                  </div>
                  <div
                    style={{
                      fontSize: 10,
                      color: "#64748b",
                      marginTop: 4,
                    }}
                  >
                    {metric.name}
                  </div>
                  <div style={{ fontSize: 12, fontWeight: 800, marginTop: 7 }}>
                    {formatMetric(metric)}
                  </div>
                  <div
                    style={{
                      color: "#64748b",
                      fontSize: 10,
                      marginTop: 3,
                    }}
                  >
                    Budget: {metric.budget}
                    {metric.unit ? ` ${metric.unit}` : ""}
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section data-testid="accessibility-signals" style={panelStyle}>
            <SectionTitle
              title="Accessibility signals"
              subtitle="Unresolved findings from the accessibility audit"
              trailing={<Badge value={`${criticalFindings} critical`} />}
            />

            <div
              data-testid="critical-finding-count"
              style={{
                fontSize: 11,
                fontWeight: 750,
                marginBottom: 12,
              }}
            >
              {criticalFindings} unresolved critical findings
            </div>

            <div style={{ display: "grid", gap: 11 }}>
              {initialAccessibilityFindings.map((finding) => (
                <div
                  key={finding.id}
                  style={{
                    borderBottom: "1px solid #edf1f6",
                    paddingBottom: 9,
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      gap: 8,
                    }}
                  >
                    <strong style={{ fontSize: 11 }}>
                      {finding.description}
                    </strong>
                    <Badge value={finding.severity} />
                  </div>
                  <div
                    style={{
                      color: "#64748b",
                      fontSize: 10,
                      marginTop: 5,
                    }}
                  >
                    {finding.element}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        <section data-testid="release-readiness" style={panelStyle}>
          <SectionTitle
            title="Release readiness"
            subtitle="Release decision based on the latest run and quality signals"
            trailing={<Badge value={releaseReady ? "Ready" : "Blocked"} />}
          />

          <div
            style={{
              fontSize: 18,
              fontWeight: 850,
              marginBottom: 8,
              color: releaseReady ? "#16845b" : "#b42318",
            }}
          >
            {releaseReady ? "Ready for release" : "Release blocked"}
          </div>

          <div
            data-testid="readiness-reasons"
            style={{ display: "grid", gap: 8 }}
          >
            {releaseReady ? (
              <p style={{ fontSize: 11, color: "#16845b" }}>
                All release readiness criteria have been satisfied.
              </p>
            ) : (
              readinessReasons.map((reason) => (
                <div
                  key={reason}
                  style={{
                    display: "flex",
                    gap: 8,
                    alignItems: "flex-start",
                    fontSize: 11,
                    color: "#475569",
                  }}
                >
                  <span style={{ color: "#b42318", fontWeight: 900 }}>!</span>
                  {reason}
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </main>
  );
}

