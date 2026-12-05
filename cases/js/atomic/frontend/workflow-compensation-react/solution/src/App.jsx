import React, { useEffect, useMemo, useRef, useState } from "react";

const STEP_DELAY = 300;

const INITIAL_STEPS = [
  {
    id: 1,
    name: "Reserve inventory",
    compensation: "Release reserved inventory",
    failForward: false,
    failCompensation: false,
    status: "Pending",
    compensationStatus: "Not Started",
  },
  {
    id: 2,
    name: "Charge payment",
    compensation: "Refund payment",
    failForward: false,
    failCompensation: false,
    status: "Pending",
    compensationStatus: "Not Started",
  },
  {
    id: 3,
    name: "Create shipment",
    compensation: "Cancel shipment",
    failForward: false,
    failCompensation: false,
    status: "Pending",
    compensationStatus: "Not Started",
  },
];

const statusColors = {
  Idle: "#64748b",
  Running: "#2563eb",
  Compensating: "#b45309",
  Succeeded: "#15803d",
  Failed: "#b91c1c",
  "Compensation Failed": "#be123c",
};

const stepColors = {
  Pending: "#64748b",
  Running: "#2563eb",
  Completed: "#15803d",
  Failed: "#b91c1c",
  Skipped: "#94a3b8",
  Compensating: "#b45309",
  Compensated: "#0f766e",
  "Compensation Failed": "#be123c",
};

const buttonStyle = {
  border: "1px solid #cbd5e1",
  borderRadius: 8,
  padding: "9px 13px",
  background: "#fff",
  color: "#172033",
  cursor: "pointer",
  fontWeight: 600,
};

export function App() {
  const [steps, setSteps] = useState(INITIAL_STEPS);
  const [workflowStatus, setWorkflowStatus] = useState("Idle");
  const [log, setLog] = useState([]);
  const [newName, setNewName] = useState("");
  const [newCompensation, setNewCompensation] = useState("");

  const nextId = useRef(4);
  const runningRef = useRef(false);
  const mountedRef = useRef(true);
  const timersRef = useRef(new Map());
  const stepsRef = useRef(steps);

  stepsRef.current = steps;

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;

      for (const [timer, resolve] of timersRef.current.entries()) {
        clearTimeout(timer);
        resolve();
      }

      timersRef.current.clear();
    };
  }, []);

  const counts = useMemo(
    () => ({
      total: steps.length,
      completed: steps.filter((step) => step.status === "Completed").length,
      compensated: steps.filter((step) => step.status === "Compensated").length,
      failed: steps.filter(
        (step) =>
          step.status === "Failed" || step.status === "Compensation Failed",
      ).length,
    }),
    [steps],
  );

  const updateStep = (id, changes) => {
    setSteps((current) =>
      current.map((step) => (step.id === id ? { ...step, ...changes } : step)),
    );
  };

  const addLog = (message, type = "info") => {
    setLog((current) => [
      ...current,
      {
        id: `${Date.now()}-${current.length}`,
        message,
        type,
      },
    ]);
  };

  const wait = (duration) =>
    new Promise((resolve) => {
      const timer = setTimeout(() => {
        timersRef.current.delete(timer);
        resolve();
      }, duration);

      timersRef.current.set(timer, resolve);
    });

  const addStep = () => {
    const name = newName.trim();
    const compensation = newCompensation.trim();

    if (!name || !compensation || runningRef.current) return;

    setSteps((current) => [
      ...current,
      {
        id: nextId.current++,
        name,
        compensation,
        failForward: false,
        failCompensation: false,
        status: "Pending",
        compensationStatus: "Not Started",
      },
    ]);

    setNewName("");
    setNewCompensation("");
  };

  const toggleFailure = (id, field, checked) => {
    if (runningRef.current) return;
    updateStep(id, { [field]: checked });
  };

  const resetWorkflow = () => {
    if (runningRef.current) return;

    setSteps((current) =>
      current.map((step) => ({
        ...step,
        status: "Pending",
        compensationStatus: "Not Started",
      })),
    );
    setLog([]);
    setWorkflowStatus("Idle");
  };

  const runWorkflow = async () => {
    if (
      runningRef.current ||
      workflowStatus === "Running" ||
      workflowStatus === "Compensating"
    ) {
      return;
    }

    runningRef.current = true;

    const executionSteps = stepsRef.current.map((step) => ({ ...step }));
    const completedSteps = [];

    setLog([]);
    setWorkflowStatus("Running");
    addLog("Workflow execution started.", "info");

    try {
      for (let index = 0; index < executionSteps.length; index += 1) {
        const step = executionSteps[index];

        if (!mountedRef.current) return;

        updateStep(step.id, { status: "Running" });
        addLog(`Started: ${step.name}`, "forward");

        await wait(STEP_DELAY);

        if (!mountedRef.current) return;

        if (step.failForward) {
          updateStep(step.id, { status: "Failed" });
          addLog(`Failed: ${step.name}`, "error");

          for (const remaining of executionSteps.slice(index + 1)) {
            updateStep(remaining.id, { status: "Skipped" });
            addLog(`Skipped: ${remaining.name}`, "muted");
          }

          setWorkflowStatus("Compensating");
          addLog("Forward execution failed. Starting compensation.", "warning");

          let compensationFailed = false;

          for (const completed of [...completedSteps].reverse()) {
            if (!mountedRef.current) return;

            updateStep(completed.id, {
              status: "Compensating",
              compensationStatus: "Running",
            });
            addLog(`Compensating: ${completed.compensation}`, "compensation");

            await wait(STEP_DELAY);

            if (!mountedRef.current) return;

            if (completed.failCompensation) {
              compensationFailed = true;

              updateStep(completed.id, {
                status: "Compensation Failed",
                compensationStatus: "Failed",
              });
              addLog(`Compensation failed: ${completed.compensation}`, "error");
            } else {
              updateStep(completed.id, {
                status: "Compensated",
                compensationStatus: "Completed",
              });
              addLog(`Compensated: ${completed.compensation}`, "success");
            }
          }

          const outcome = compensationFailed ? "Compensation Failed" : "Failed";

          setWorkflowStatus(outcome);
          addLog(`Workflow finished: ${outcome}.`, "result");
          return;
        }

        updateStep(step.id, { status: "Completed" });
        completedSteps.push(step);
        addLog(`Completed: ${step.name}`, "success");
      }

      if (mountedRef.current) {
        setWorkflowStatus("Succeeded");
        addLog("Workflow finished: Succeeded.", "result");
      }
    } catch (error) {
      if (mountedRef.current) {
        setWorkflowStatus("Failed");
        addLog(
          `Unexpected workflow error: ${error?.message || "Unknown error"}`,
          "error",
        );
      }
    } finally {
      runningRef.current = false;
    }
  };

  const isBusy =
    workflowStatus === "Running" || workflowStatus === "Compensating";

  return (
    <main
      style={{
        minHeight: "100vh",
        padding: 24,
        background: "#f1f5f9",
        color: "#172033",
        fontFamily: "Inter, system-ui, sans-serif",
      }}
    >
      <div
        data-testid="workflow-engine"
        style={{
          maxWidth: 1000,
          margin: "0 auto",
          padding: 24,
          borderRadius: 16,
          border: "1px solid #e2e8f0",
          background: "#fff",
          boxShadow: "0 12px 32px rgba(15, 23, 42, 0.06)",
        }}
      >
        <header
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 16,
          }}
        >
          <div>
            <h1 style={{ margin: 0, fontSize: 26 }}>Compensating Workflow</h1>
            <p style={{ margin: "6px 0 0", color: "#64748b" }}>
              Sequential execution with reverse-order recovery.
            </p>
          </div>

          <span
            data-testid="workflow-status"
            style={{
              padding: "8px 13px",
              borderRadius: 999,
              background: "#f1f5f9",
              color: statusColors[workflowStatus],
              fontWeight: 800,
            }}
          >
            {workflowStatus}
          </span>
        </header>

        <section
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))",
            gap: 12,
            margin: "24px 0",
          }}
        >
          {[
            ["Steps", counts.total],
            ["Completed", counts.completed],
            ["Compensated", counts.compensated],
            ["Failed", counts.failed],
          ].map(([label, value]) => (
            <div
              key={label}
              style={{
                padding: 14,
                borderRadius: 10,
                border: "1px solid #e2e8f0",
                background: "#f8fafc",
              }}
            >
              <div style={{ fontSize: 13, color: "#64748b" }}>{label}</div>
              <strong style={{ fontSize: 24 }}>{value}</strong>
            </div>
          ))}
        </section>

        <section
          style={{
            padding: 16,
            border: "1px solid #e2e8f0",
            borderRadius: 12,
            background: "#f8fafc",
            marginBottom: 20,
          }}
        >
          <h2 style={{ fontSize: 17, margin: "0 0 12px" }}>
            Add workflow step
          </h2>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
              gap: 10,
            }}
          >
            <label style={{ display: "grid", gap: 5 }}>
              <span style={{ fontSize: 13, fontWeight: 700 }}>
                Forward operation
              </span>
              <input
                data-testid="add-step-name"
                value={newName}
                disabled={isBusy}
                onChange={(event) => setNewName(event.target.value)}
                placeholder="e.g. Send confirmation"
                style={{
                  padding: 10,
                  border: "1px solid #cbd5e1",
                  borderRadius: 8,
                }}
              />
            </label>

            <label style={{ display: "grid", gap: 5 }}>
              <span style={{ fontSize: 13, fontWeight: 700 }}>
                Compensation action
              </span>
              <input
                data-testid="add-step-compensation"
                value={newCompensation}
                disabled={isBusy}
                onChange={(event) => setNewCompensation(event.target.value)}
                placeholder="e.g. Revoke confirmation"
                style={{
                  padding: 10,
                  border: "1px solid #cbd5e1",
                  borderRadius: 8,
                }}
              />
            </label>
          </div>

          <button
            type="button"
            data-testid="add-step"
            onClick={addStep}
            disabled={isBusy || !newName.trim() || !newCompensation.trim()}
            style={{
              ...buttonStyle,
              marginTop: 12,
              background: "#1d4ed8",
              color: "#fff",
              borderColor: "#1d4ed8",
              opacity:
                isBusy || !newName.trim() || !newCompensation.trim() ? 0.5 : 1,
            }}
          >
            Add step
          </button>
        </section>

        <section>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 12,
            }}
          >
            <h2 style={{ fontSize: 18, margin: 0 }}>Workflow steps</h2>

            <div style={{ display: "flex", gap: 8 }}>
              <button
                type="button"
                data-testid="run-workflow"
                onClick={runWorkflow}
                disabled={isBusy || steps.length === 0}
                style={{
                  ...buttonStyle,
                  background: "#1d4ed8",
                  color: "#fff",
                  borderColor: "#1d4ed8",
                  opacity: isBusy || steps.length === 0 ? 0.5 : 1,
                }}
              >
                Run workflow
              </button>
              <button
                type="button"
                data-testid="reset-workflow"
                onClick={resetWorkflow}
                disabled={isBusy}
                style={{
                  ...buttonStyle,
                  opacity: isBusy ? 0.5 : 1,
                }}
              >
                Reset
              </button>
            </div>
          </div>

          <div
            data-testid="workflow-steps"
            style={{ display: "grid", gap: 12, marginTop: 14 }}
          >
            {steps.map((step, index) => (
              <article
                key={step.id}
                data-testid="workflow-step"
                style={{
                  border: "1px solid #e2e8f0",
                  borderRadius: 12,
                  padding: 16,
                  background: "#fff",
                }}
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
                  <strong>
                    {index + 1}. {step.name}
                  </strong>
                  <span
                    data-testid="step-status"
                    style={{
                      color: stepColors[step.status],
                      fontSize: 13,
                      fontWeight: 800,
                    }}
                  >
                    {step.status}
                  </span>
                </div>

                <div
                  data-testid="step-compensation"
                  style={{
                    marginTop: 8,
                    color: "#64748b",
                    fontSize: 14,
                  }}
                >
                  Compensation: {step.compensation}
                </div>
                <div
                  style={{
                    display: "flex",
                    gap: 18,
                    flexWrap: "wrap",
                    marginTop: 14,
                  }}
                >
                  <label
                    style={{
                      display: "flex",
                      gap: 7,
                      alignItems: "center",
                      fontSize: 13,
                    }}
                  >
                    <input
                      type="checkbox"
                      data-testid="fail-forward"
                      checked={step.failForward}
                      disabled={isBusy}
                      onChange={(event) =>
                        toggleFailure(
                          step.id,
                          "failForward",
                          event.target.checked,
                        )
                      }
                    />
                    Simulate forward failure
                  </label>

                  <label
                    style={{
                      display: "flex",
                      gap: 7,
                      alignItems: "center",
                      fontSize: 13,
                    }}
                  >
                    <input
                      type="checkbox"
                      data-testid="fail-compensation"
                      checked={step.failCompensation}
                      disabled={isBusy}
                      onChange={(event) =>
                        toggleFailure(
                          step.id,
                          "failCompensation",
                          event.target.checked,
                        )
                      }
                    />
                    Simulate compensation failure
                  </label>
                </div>

                <div
                  data-testid="compensation-status"
                  style={{
                    marginTop: 10,
                    fontSize: 13,
                    color:
                      step.compensationStatus === "Failed"
                        ? "#be123c"
                        : "#64748b",
                  }}
                >
                  Compensation: {step.compensationStatus}
                </div>
              </article>
            ))}
          </div>
        </section>

        <section style={{ marginTop: 24 }}>
          <h2 style={{ fontSize: 18, marginBottom: 10 }}>Execution log</h2>

          <ol
            data-testid="execution-log"
            style={{
              margin: 0,
              padding: 16,
              paddingLeft: 38,
              borderRadius: 12,
              border: "1px solid #e2e8f0",
              background: "#0f172a",
              color: "#e2e8f0",
              display: "grid",
              gap: 8,
              minHeight: 60,
            }}
          >
            {log.length === 0 ? (
              <li style={{ color: "#94a3b8" }}>No execution events yet.</li>
            ) : (
              log.map((entry) => (
                <li
                  key={entry.id}
                  data-testid="execution-log-entry"
                  style={{
                    color:
                      entry.type === "error"
                        ? "#fca5a5"
                        : entry.type === "success"
                          ? "#86efac"
                          : entry.type === "warning"
                            ? "#fcd34d"
                            : "#e2e8f0",
                    fontSize: 13,
                  }}
                >
                  {entry.message}
                </li>
              ))
            )}
          </ol>
        </section>
      </div>
    </main>
  );
}
