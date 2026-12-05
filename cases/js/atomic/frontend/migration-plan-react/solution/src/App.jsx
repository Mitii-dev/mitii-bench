import { useState } from "react";

const INITIAL_INPUT = JSON.stringify(
  [
    {
      id: "create-users",
      description: "Create users table",
      dependsOn: [],
      operation: "CREATE_TABLE",
      destructive: false,
      irreversible: false,
    },
    {
      id: "add-email-index",
      description: "Add unique email index",
      dependsOn: ["create-users"],
      operation: "CREATE_INDEX",
      destructive: false,
      irreversible: false,
    },
    {
      id: "remove-legacy-users",
      description: "Remove legacy users table",
      dependsOn: ["create-users", "add-email-index"],
      operation: "DROP_TABLE",
      destructive: true,
      irreversible: true,
    },
    {
      id: "backfill-user-status",
      description: "Populate user status values",
      dependsOn: ["create-users"],
      operation: "BACKFILL",
      destructive: false,
      irreversible: false,
    },
  ],
  null,
  2,
);

const styles = {
  page: {
    maxWidth: 950,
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
    minHeight: 280,
    padding: 14,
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
    marginTop: 18,
    padding: 13,
    borderRadius: 8,
    background: "#fef2f2",
    color: "#b91c1c",
  },
  summary: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
    gap: 12,
    margin: "18px 0",
  },
  metric: {
    padding: 15,
    border: "1px solid #e2e8f0",
    borderRadius: 8,
  },
  metricValue: {
    display: "block",
    marginTop: 7,
    fontSize: 24,
  },
  plan: {
    display: "grid",
    gap: 12,
  },
  step: {
    padding: 16,
    border: "1px solid #e2e8f0",
    borderRadius: 9,
  },
  stepHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
  },
  risk: {
    display: "inline-block",
    padding: "5px 9px",
    borderRadius: 6,
    background: "#f1f5f9",
    color: "#334155",
    fontSize: 12,
    fontWeight: 700,
  },
  risky: {
    background: "#fff1f2",
    color: "#be123c",
  },
  metadata: {
    color: "#64748b",
    fontSize: 13,
    lineHeight: 1.6,
  },
};

function validateSteps(input) {
  let parsed;

  try {
    parsed = JSON.parse(input);
  } catch {
    throw new Error("Invalid JSON. Enter a valid JSON array of migrations.");
  }

  if (!Array.isArray(parsed)) {
    throw new Error("Migration input must be a JSON array.");
  }

  const ids = new Set();

  parsed.forEach((step, index) => {
    const position = `Migration at index ${index}`;

    if (!step || typeof step !== "object" || Array.isArray(step)) {
      throw new Error(`${position} must be an object.`);
    }

    if (typeof step.id !== "string" || !step.id.trim()) {
      throw new Error(`${position} must have a non-empty string ID.`);
    }

    if (ids.has(step.id)) {
      throw new Error(`Duplicate migration ID "${step.id}".`);
    }

    ids.add(step.id);

    if (typeof step.description !== "string" || !step.description.trim()) {
      throw new Error(`Migration "${step.id}" must have a description.`);
    }

    if (typeof step.operation !== "string" || !step.operation.trim()) {
      throw new Error(`Migration "${step.id}" must have an operation.`);
    }

    if (!Array.isArray(step.dependsOn)) {
      throw new Error(`Migration "${step.id}" must have a dependsOn array.`);
    }

    if (
      !step.dependsOn.every(
        (dependency) =>
          typeof dependency === "string" && dependency.trim().length > 0,
      )
    ) {
      throw new Error(`Migration "${step.id}" has an invalid dependency ID.`);
    }

    if (new Set(step.dependsOn).size !== step.dependsOn.length) {
      throw new Error(
        `Migration "${step.id}" contains duplicate dependencies.`,
      );
    }

    if (
      step.destructive !== undefined &&
      typeof step.destructive !== "boolean"
    ) {
      throw new Error(
        `Migration "${step.id}" has an invalid destructive flag.`,
      );
    }

    if (
      step.irreversible !== undefined &&
      typeof step.irreversible !== "boolean"
    ) {
      throw new Error(
        `Migration "${step.id}" has an invalid irreversible flag.`,
      );
    }
  });

  parsed.forEach((step) => {
    step.dependsOn.forEach((dependency) => {
      if (dependency === step.id) {
        throw new Error(`Migration "${step.id}" cannot depend on itself.`);
      }

      if (!ids.has(dependency)) {
        throw new Error(
          `Migration "${step.id}" depends on missing migration "${dependency}".`,
        );
      }
    });
  });

  return parsed.map((step) => ({
    ...step,
    dependsOn: [...step.dependsOn],
    destructive: step.destructive ?? false,
    irreversible: step.irreversible ?? false,
  }));
}

function getRisk(step) {
  if (step.destructive && step.irreversible) {
    return "Destructive & Irreversible";
  }

  if (step.destructive) {
    return "Destructive";
  }

  if (step.irreversible) {
    return "Irreversible";
  }

  return "Safe";
}

function createExecutionPlan(steps) {
  const remaining = new Set(steps.map((step) => step.id));
  const completed = new Set();
  const ordered = [];

  while (remaining.size > 0) {
    // Scan the original input order on each pass. This makes the
    // topological order deterministic when multiple steps are ready.
    const next = steps.find(
      (step) =>
        remaining.has(step.id) &&
        step.dependsOn.every((dependency) => completed.has(dependency)),
    );

    if (!next) {
      const blocked = steps
        .filter((step) => remaining.has(step.id))
        .map((step) => step.id);

      throw new Error(
        `Dependency cycle detected. Blocked migrations: ${blocked.join(", ")}.`,
      );
    }

    ordered.push({
      ...next,
      risk: getRisk(next),
    });

    completed.add(next.id);
    remaining.delete(next.id);
  }

  return ordered;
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
  const [input, setInput] = useState(INITIAL_INPUT);
  const [plan, setPlan] = useState(null);
  const [error, setError] = useState("");

  function handleGenerate() {
    try {
      const steps = validateSteps(input);
      const ordered = createExecutionPlan(steps);

      setPlan(ordered);
      setError("");
    } catch (err) {
      setPlan(null);
      setError(
        err instanceof Error
          ? err.message
          : "Unable to generate the migration plan.",
      );
    }
  }

  const safeCount = plan
    ? plan.filter((step) => step.risk === "Safe").length
    : 0;

  const riskyCount = plan ? plan.length - safeCount : 0;

  return (
    <main style={styles.page} data-testid="migration-planner">
      <h1>Database Migration Planner</h1>

      <p style={styles.description}>
        Define migration dependencies to generate a valid execution order and
        identify destructive or irreversible operations.
      </p>

      <label htmlFor="migration-json">
        <strong>Migration definitions (JSON)</strong>
      </label>

      <textarea
        id="migration-json"
        style={styles.textarea}
        data-testid="migration-input"
        aria-label="Migration definitions"
        spellCheck="false"
        value={input}
        onChange={(event) => setInput(event.target.value)}
      />

      <div>
        <button
          type="button"
          style={styles.button}
          data-testid="generate-plan"
          onClick={handleGenerate}
        >
          Generate execution plan
        </button>
      </div>

      {error && (
        <div role="alert" style={styles.error} data-testid="migration-error">
          {error}
        </div>
      )}

      {plan && (
        <section data-testid="plan-summary">
          <h2>Plan summary</h2>

          <div style={styles.summary}>
            <Metric
              label="Total migrations"
              value={plan.length}
              testId="total-migrations"
            />
            <Metric
              label="Safe migrations"
              value={safeCount}
              testId="safe-count"
            />
            <Metric
              label="Risky migrations"
              value={riskyCount}
              testId="risky-count"
            />
          </div>

          <h2>Execution order</h2>

          {plan.length === 0 ? (
            <p>No migrations to execute.</p>
          ) : (
            <div style={styles.plan} data-testid="execution-plan">
              {plan.map((step, index) => {
                const isRisky = step.risk !== "Safe";

                return (
                  <article
                    key={step.id}
                    style={styles.step}
                    data-testid="migration-step"
                  >
                    <div style={styles.stepHeader}>
                      <h3>
                        {index + 1}.{" "}
                        <span data-testid="step-id">{step.id}</span>
                      </h3>

                      <span
                        style={{
                          ...styles.risk,
                          ...(isRisky ? styles.risky : {}),
                        }}
                        data-testid="risk-indicator"
                      >
                        {step.risk}
                      </span>
                    </div>

                    <p data-testid="step-description">{step.description}</p>

                    <div style={styles.metadata}>
                      <div>
                        Operation:{" "}
                        <strong data-testid="step-operation">
                          {step.operation}
                        </strong>
                      </div>

                      <div>
                        Depends on:{" "}
                        <span data-testid="step-dependencies">
                          {step.dependsOn.length > 0
                            ? step.dependsOn.join(", ")
                            : "None"}
                        </span>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}
    </main>
  );
}
