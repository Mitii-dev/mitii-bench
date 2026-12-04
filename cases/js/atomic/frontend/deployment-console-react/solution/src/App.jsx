import React, { useEffect, useState } from "react";

const makeEnvironment = ({
  id,
  version,
  status,
  progress,
  approvals,
  checks,
  history,
}) => ({
  deployment: { id, version, status, progress },
  approvals,
  checks,
  history,
});

const initialEnvironments = {
  Development: makeEnvironment({
    id: "DEP-301",
    version: "payments-api:2.8.1",
    status: "Healthy",
    progress: 100,
    approvals: [
      { id: "dev-1", name: "Engineering Lead", status: "Approved" },
      { id: "dev-2", name: "QA Lead", status: "Approved" },
    ],
    checks: [
      { id: "dev-h1", name: "Application startup", status: "Passed" },
      { id: "dev-h2", name: "API availability", status: "Passed" },
      { id: "dev-h3", name: "Database connectivity", status: "Passed" },
      { id: "dev-h4", name: "Smoke tests", status: "Passed" },
    ],
    history: [
      {
        id: "DEP-301",
        version: "payments-api:2.8.1",
        environment: "Development",
        status: "Healthy",
        time: "10 minutes ago",
      },
      {
        id: "DEP-300",
        version: "payments-api:2.8.0",
        environment: "Development",
        status: "Rolled back",
        time: "Yesterday",
      },
    ],
  }),

  Staging: makeEnvironment({
    id: "DEP-205",
    version: "payments-api:2.8.1",
    status: "Degraded",
    progress: 100,
    approvals: [
      { id: "stage-1", name: "Engineering Lead", status: "Approved" },
      { id: "stage-2", name: "QA Lead", status: "Approved" },
    ],
    checks: [
      { id: "stage-h1", name: "Application startup", status: "Passed" },
      { id: "stage-h2", name: "API availability", status: "Passed" },
      { id: "stage-h3", name: "Database connectivity", status: "Failed" },
      { id: "stage-h4", name: "Smoke tests", status: "Passed" },
    ],
    history: [
      {
        id: "DEP-205",
        version: "payments-api:2.8.1",
        environment: "Staging",
        status: "Degraded",
        time: "18 minutes ago",
      },
      {
        id: "DEP-204",
        version: "payments-api:2.8.0",
        environment: "Staging",
        status: "Healthy",
        time: "Yesterday",
      },
    ],
  }),

  Production: makeEnvironment({
    id: "DEP-204",
    version: "payments-api:2.8.1",
    status: "Awaiting approval",
    progress: 0,
    approvals: [
      { id: "prod-1", name: "Release Manager", status: "Approved" },
      { id: "prod-2", name: "SRE Lead", status: "Pending" },
    ],
    checks: [
      { id: "prod-h1", name: "Application startup", status: "Pending" },
      { id: "prod-h2", name: "API availability", status: "Pending" },
      { id: "prod-h3", name: "Database connectivity", status: "Pending" },
      { id: "prod-h4", name: "Smoke tests", status: "Pending" },
    ],
    history: [
      {
        id: "DEP-204",
        version: "payments-api:2.8.1",
        environment: "Production",
        status: "Awaiting approval",
        time: "Just now",
      },
      {
        id: "DEP-203",
        version: "payments-api:2.8.0",
        environment: "Production",
        status: "Healthy",
        time: "Yesterday",
      },
    ],
  }),
};

const REQUIRED_APPROVALS = 2;
const LIVE_UPDATE_INTERVAL = 2000;

function advanceEnvironment(environmentData) {
  const deployment = environmentData.deployment;

  if (deployment.status !== "Rolling out") {
    return environmentData;
  }

  const nextProgress = Math.min(deployment.progress + 25, 100);
  const passedChecks = Math.floor(nextProgress / 25);
  const checks = environmentData.checks.map((check, index) => {
    if (check.status === "Failed") return check;

    return {
      ...check,
      status: index < passedChecks ? "Passed" : "Pending",
    };
  });

  const hasFailedCheck = checks.some((check) => check.status === "Failed");
  const isComplete = nextProgress === 100;
  const nextStatus = hasFailedCheck
    ? "Degraded"
    : isComplete
      ? "Healthy"
      : "Rolling out";

  const nextDeployment = {
    ...deployment,
    progress: nextProgress,
    status: nextStatus,
  };

  let history = environmentData.history;

  if (isComplete || hasFailedCheck) {
    history = [
      {
        id: deployment.id,
        version: deployment.version,
        environment: "",
        status: nextStatus,
        time: "Just now",
      },
      ...history.filter((entry) => entry.id !== deployment.id),
    ];
  }

  return {
    ...environmentData,
    deployment: nextDeployment,
    checks,
    history,
  };
}

function StatusPill({ status }) {
  const colors = {
    Healthy: { background: "#dcfce7", color: "#166534" },
    Passed: { background: "#dcfce7", color: "#166534" },
    Approved: { background: "#dcfce7", color: "#166534" },
    "Rolling out": { background: "#dbeafe", color: "#1d4ed8" },
    Pending: { background: "#fef3c7", color: "#92400e" },
    "Awaiting approval": { background: "#fef3c7", color: "#92400e" },
    Degraded: { background: "#ffedd5", color: "#9a3412" },
    Failed: { background: "#fee2e2", color: "#991b1b" },
    "Rolled back": { background: "#f3e8ff", color: "#6b21a8" },
  };

  const style = colors[status] || {
    background: "#f1f5f9",
    color: "#475569",
  };

  return (
    <span
      style={{
        ...style,
        display: "inline-flex",
        alignItems: "center",
        borderRadius: 999,
        padding: "5px 10px",
        fontSize: 12,
        fontWeight: 700,
        whiteSpace: "nowrap",
      }}
    >
      {status}
    </span>
  );
}

export function App() {
  const [environment, setEnvironment] = useState("Production");
  const [environments, setEnvironments] = useState(initialEnvironments);
  const [liveUpdates, setLiveUpdates] = useState(false);
  const [rollbackReason, setRollbackReason] = useState("");
  const [rollbackConfirmation, setRollbackConfirmation] = useState("");

  const current = environments[environment];
  const { deployment, approvals, checks, history } = current;

  const approvalCount = approvals.filter(
    (approval) => approval.status === "Approved",
  ).length;

  const approvalsComplete = approvalCount >= REQUIRED_APPROVALS;
  const isRollingOut = deployment.status === "Rolling out";
  const hasFailedCheck = checks.some((check) => check.status === "Failed");

  const canStartRollout =
    approvalsComplete &&
    !isRollingOut &&
    deployment.status !== "Healthy" &&
    deployment.status !== "Degraded" &&
    deployment.status !== "Rolled back";

  const rollbackReasonValid = rollbackReason.trim().length >= 10;
  const rollbackConfirmationValid =
    environment !== "Production" ||
    rollbackConfirmation.trim() === deployment.id;

  const canRollback =
    !isRollingOut &&
    rollbackReasonValid &&
    rollbackConfirmationValid &&
    deployment.status !== "Rolled back";

  const updateEnvironment = (updater) => {
    setEnvironments((previous) => ({
      ...previous,
      [environment]: updater(previous[environment]),
    }));
  };

  const advanceRollout = () => {
    updateEnvironment(advanceEnvironment);
  };

  useEffect(() => {
    setRollbackReason("");
    setRollbackConfirmation("");
  }, [environment]);

  useEffect(() => {
    if (!liveUpdates || !isRollingOut) return undefined;

    const intervalId = window.setInterval(() => {
      setEnvironments((previous) => ({
        ...previous,
        [environment]: advanceEnvironment(previous[environment]),
      }));
    }, LIVE_UPDATE_INTERVAL);

    return () => window.clearInterval(intervalId);
  }, [liveUpdates, isRollingOut, environment]);

  const approveRelease = (approvalId) => {
    updateEnvironment((data) => {
      const approvalsUpdated = data.approvals.map((approval) =>
        approval.id === approvalId && approval.status === "Pending"
          ? { ...approval, status: "Approved" }
          : approval,
      );

      const allApproved =
        approvalsUpdated.filter((item) => item.status === "Approved").length >=
        REQUIRED_APPROVALS;

      return {
        ...data,
        approvals: approvalsUpdated,
        deployment: allApproved
          ? { ...data.deployment, status: "Ready to deploy" }
          : data.deployment,
      };
    });
  };

  const startRollout = () => {
    if (!canStartRollout) return;

    updateEnvironment((data) => ({
      ...data,
      deployment: {
        ...data.deployment,
        status: "Rolling out",
        progress: 0,
      },
      checks: data.checks.map((check) => ({
        ...check,
        status: "Pending",
      })),
    }));
  };

  const rollback = () => {
    if (!canRollback) return;

    updateEnvironment((data) => {
      const nextDeployment = {
        ...data.deployment,
        status: "Rolled back",
        progress: 0,
      };

      return {
        ...data,
        deployment: nextDeployment,
        history: [
          {
            id: data.deployment.id,
            version: data.deployment.version,
            environment,
            status: "Rolled back",
            time: "Just now",
          },
          ...data.history,
        ],
      };
    });

    setRollbackReason("");
    setRollbackConfirmation("");
    setLiveUpdates(false);
  };

  const panelStyle = {
    background: "#ffffff",
    border: "1px solid #e2e8f0",
    borderRadius: 14,
    padding: 20,
    minWidth: 0,
  };

  const sectionTitle = {
    margin: "0 0 16px",
    color: "#0f172a",
    fontSize: 16,
    fontWeight: 750,
  };

  const labelStyle = {
    display: "block",
    color: "#475569",
    fontSize: 13,
    fontWeight: 650,
    marginBottom: 7,
  };

  const inputStyle = {
    width: "100%",
    boxSizing: "border-box",
    border: "1px solid #cbd5e1",
    borderRadius: 8,
    padding: "10px 12px",
    fontSize: 14,
    color: "#0f172a",
    background: "#ffffff",
  };

  const buttonStyle = {
    border: 0,
    borderRadius: 8,
    padding: "10px 14px",
    fontSize: 13,
    fontWeight: 700,
    cursor: "pointer",
  };

  const primaryButton = {
    ...buttonStyle,
    background: "#2563eb",
    color: "#ffffff",
  };

  const secondaryButton = {
    ...buttonStyle,
    background: "#eff6ff",
    color: "#1d4ed8",
  };

  const disabledButton = {
    opacity: 0.45,
    cursor: "not-allowed",
  };

  return (
    <main
      data-testid="deployment-console"
      style={{
        minHeight: "100vh",
        background: "#f1f5f9",
        color: "#0f172a",
        fontFamily:
          "Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
        padding: "28px 20px 48px",
      }}
    >
      <div style={{ maxWidth: 1180, margin: "0 auto" }}>
        <header
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 20,
            flexWrap: "wrap",
            marginBottom: 26,
          }}
        >
          <div>
            <div
              style={{
                color: "#2563eb",
                fontSize: 11,
                fontWeight: 800,
                letterSpacing: 1.5,
                textTransform: "uppercase",
                marginBottom: 7,
              }}
            >
              Release operations
            </div>
            <h1 style={{ margin: 0, fontSize: 28, letterSpacing: -0.8 }}>
              Deployment Console
            </h1>
            <p style={{ margin: "7px 0 0", color: "#64748b", fontSize: 14 }}>
              Monitor releases, validate health, and manage rollbacks.
            </p>
          </div>

          <div style={{ minWidth: 190 }}>
            <label htmlFor="environment-select" style={labelStyle}>
              Deployment environment
            </label>
            <select
              id="environment-select"
              data-testid="environment-select"
              value={environment}
              onChange={(event) => setEnvironment(event.target.value)}
              style={inputStyle}
            >
              <option value="Development">Development</option>
              <option value="Staging">Staging</option>
              <option value="Production">Production</option>
            </select>
          </div>
        </header>

        <section
          data-testid="deployment-overview"
          style={{
            ...panelStyle,
            marginBottom: 18,
            background: "#0f172a",
            color: "#ffffff",
            border: "1px solid #1e293b",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-start",
              gap: 16,
              flexWrap: "wrap",
            }}
          >
            <div>
              <div style={{ color: "#94a3b8", fontSize: 12 }}>
                CURRENT DEPLOYMENT · {environment.toUpperCase()}
              </div>
              <h2 style={{ margin: "9px 0 5px", fontSize: 21 }}>
                {deployment.version}
              </h2>
              <div style={{ color: "#94a3b8", fontSize: 13 }}>
                Deployment ID: {deployment.id}
              </div>
            </div>
            <StatusPill status={deployment.status} />
          </div>

          <div style={{ marginTop: 24 }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                marginBottom: 9,
                fontSize: 13,
              }}
            >
              <strong>Rollout progress</strong>
              <strong data-testid="rollout-progress">
                {deployment.progress}%
              </strong>
            </div>
            <div
              role="progressbar"
              aria-label="Deployment rollout progress"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={deployment.progress}
              style={{
                height: 10,
                borderRadius: 20,
                background: "#334155",
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  height: "100%",
                  width: `${deployment.progress}%`,
                  borderRadius: 20,
                  background: "#60a5fa",
                  transition: "width 250ms ease",
                }}
              />
            </div>
          </div>

          <div
            style={{
              display: "flex",
              gap: 9,
              flexWrap: "wrap",
              marginTop: 20,
            }}
          >
            <button
              type="button"
              data-testid="start-rollout-button"
              disabled={!canStartRollout}
              onClick={startRollout}
              style={{
                ...primaryButton,
                ...(canStartRollout ? {} : disabledButton),
              }}
            >
              Start rollout
            </button>
            <button
              type="button"
              data-testid="advance-rollout-button"
              disabled={!isRollingOut}
              onClick={advanceRollout}
              style={{
                ...secondaryButton,
                ...(!isRollingOut ? disabledButton : {}),
              }}
            >
              Advance rollout
            </button>
            <label
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                color: "#e2e8f0",
                fontSize: 13,
                marginLeft: 5,
              }}
            >
              <input
                type="checkbox"
                data-testid="live-updates-toggle"
                checked={liveUpdates}
                onChange={(event) => setLiveUpdates(event.target.checked)}
                disabled={!isRollingOut}
              />
              Live status updates
            </label>
          </div>
          {hasFailedCheck && (
            <p
              style={{
                color: "#fdba74",
                fontSize: 12,
                margin: "12px 0 0",
              }}
            >
              A required health check has failed. This deployment is degraded.
            </p>
          )}
        </section>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(290px, 1fr))",
            gap: 18,
            marginBottom: 18,
          }}
        >
          <section data-testid="release-approvals" style={panelStyle}>
            <h3 style={sectionTitle}>Release approvals</h3>
            <div
              style={{
                color: "#64748b",
                fontSize: 13,
                marginBottom: 15,
              }}
            >
              {approvalCount} of {REQUIRED_APPROVALS} required approvals
            </div>

            <div
              style={{
                height: 6,
                background: "#e2e8f0",
                borderRadius: 20,
                overflow: "hidden",
                marginBottom: 16,
              }}
            >
              <div
                style={{
                  width: `${Math.min(
                    (approvalCount / REQUIRED_APPROVALS) * 100,
                    100,
                  )}%`,
                  height: "100%",
                  background: "#16a34a",
                }}
              />
            </div>

            {approvals.map((approval) => (
              <div
                key={approval.id}
                data-testid="approval-item"
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 10,
                  padding: "11px 0",
                  borderTop: "1px solid #f1f5f9",
                }}
              >
                <div>
                  <div style={{ fontWeight: 650, fontSize: 13 }}>
                    {approval.name}
                  </div>
                  <div style={{ marginTop: 5 }}>
                    <StatusPill status={approval.status} />
                  </div>
                </div>
                {approval.status === "Pending" && (
                  <button
                    type="button"
                    data-testid="approve-release-button"
                    onClick={() => approveRelease(approval.id)}
                    style={secondaryButton}
                  >
                    Approve
                  </button>
                )}
              </div>
            ))}
            {!approvalsComplete && (
              <p style={{ color: "#92400e", fontSize: 12, marginBottom: 0 }}>
                Rollout is locked until all required approvals are recorded.
              </p>
            )}
          </section>

          <section data-testid="health-checks" style={panelStyle}>
            <h3 style={sectionTitle}>Health checks</h3>
            <p style={{ color: "#64748b", fontSize: 13, marginTop: -8 }}>
              Deployment readiness signals
            </p>
            {checks.map((check) => (
              <div
                key={check.id}
                data-testid="health-check-item"
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 10,
                  padding: "12px 0",
                  borderTop: "1px solid #f1f5f9",
                }}
              >
                <span style={{ fontSize: 13, fontWeight: 600 }}>
                  {check.name}
                </span>
                <StatusPill status={check.status} />
              </div>
            ))}
          </section>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(290px, 1fr))",
            gap: 18,
          }}
        >
          <section data-testid="rollback-panel" style={panelStyle}>
            <h3 style={sectionTitle}>Guarded rollback</h3>
            <p style={{ color: "#64748b", fontSize: 13, lineHeight: 1.5 }}>
              Rollback is unavailable while a rollout is active. Provide a
              reason before reverting this deployment.
            </p>

            <div style={{ marginTop: 15 }}>
              <label htmlFor="rollback-reason" style={labelStyle}>
                Rollback reason
              </label>
              <textarea
                id="rollback-reason"
                data-testid="rollback-reason"
                value={rollbackReason}
                onChange={(event) => setRollbackReason(event.target.value)}
                placeholder="Describe why this deployment must be reverted"
                rows={3}
                style={{
                  ...inputStyle,
                  resize: "vertical",
                  fontFamily: "inherit",
                }}
              />
              <div
                style={{
                  color: rollbackReasonValid ? "#15803d" : "#64748b",
                  fontSize: 11,
                  marginTop: 5,
                }}
              >
                Enter at least 10 characters.
              </div>
            </div>

            {environment === "Production" && (
              <div style={{ marginTop: 15 }}>
                <label htmlFor="rollback-confirmation" style={labelStyle}>
                  Confirm deployment ID: {deployment.id}
                </label>
                <input
                  id="rollback-confirmation"
                  data-testid="rollback-confirmation"
                  value={rollbackConfirmation}
                  onChange={(event) =>
                    setRollbackConfirmation(event.target.value)
                  }
                  placeholder={`Type ${deployment.id} to confirm`}
                  style={inputStyle}
                />
              </div>
            )}

            <button
              type="button"
              data-testid="rollback-button"
              disabled={!canRollback}
              onClick={rollback}
              style={{
                ...buttonStyle,
                background: "#dc2626",
                color: "#ffffff",
                width: "100%",
                marginTop: 16,
                ...(canRollback ? {} : disabledButton),
              }}
            >
              Roll back deployment
            </button>
            {isRollingOut && (
              <p style={{ color: "#b45309", fontSize: 12, marginBottom: 0 }}>
                Stop the active rollout before initiating a rollback.
              </p>
            )}
          </section>

          <section data-testid="deployment-history" style={panelStyle}>
            <h3 style={sectionTitle}>Deployment history</h3>
            <p style={{ color: "#64748b", fontSize: 13, marginTop: -8 }}>
              Recent releases in {environment}
            </p>

            {history.map((entry, index) => (
              <div
                key={`${entry.id}-${entry.status}-${index}`}
                data-testid="history-item"
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 12,
                  padding: "13px 0",
                  borderTop: "1px solid #f1f5f9",
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 750 }}>
                    {entry.id}
                  </div>
                  <div
                    style={{
                      color: "#64748b",
                      fontSize: 12,
                      marginTop: 4,
                      overflowWrap: "anywhere",
                    }}
                  >
                    {entry.version}
                  </div>
                  <div style={{ color: "#94a3b8", fontSize: 11, marginTop: 4 }}>
                    {entry.environment || environment} · {entry.time}
                  </div>
                </div>
                <StatusPill status={entry.status} />
              </div>
            ))}
          </section>
        </div>
      </div>
    </main>
  );
}
