import React, { useReducer } from "react";

const INITIAL_CONFIG = {
  serviceName: "",
  imageTag: "",
  replicas: "1",
};

const INITIAL_STATE = {
  status: "draft",
  config: { ...INITIAL_CONFIG },
  retryCount: 0,
  feedback: "Configure your deployment before validating it.",
  validationErrors: [],
  history: [
    {
      id: 1,
      event: "INITIALIZE",
      from: "initial",
      to: "draft",
      outcome: "accepted",
      message: "Deployment workflow initialized.",
    },
  ],
};

const STATE_LABELS = {
  draft: "Draft",
  validated: "Validated",
  queued: "Queued",
  deploying: "Deploying",
  succeeded: "Succeeded",
  failed: "Failed",
  cancelled: "Cancelled",
};

const STATE_COLORS = {
  draft: "#64748b",
  validated: "#2563eb",
  queued: "#7c3aed",
  deploying: "#d97706",
  succeeded: "#15803d",
  failed: "#dc2626",
  cancelled: "#64748b",
};

function validateConfiguration(config) {
  const errors = [];

  if (config.serviceName.trim().length < 3) {
    errors.push("Service name must contain at least 3 characters.");
  }

  if (
    !/^[a-zA-Z0-9._-]+$/.test(config.imageTag.trim()) ||
    config.imageTag.trim().length === 0
  ) {
    errors.push(
      "Image tag must contain only letters, numbers, periods, underscores, and hyphens.",
    );
  }

  const replicas = Number(config.replicas);

  if (!Number.isInteger(replicas) || replicas < 1 || replicas > 10) {
    errors.push("Replica count must be an integer between 1 and 10.");
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

function appendHistory(state, event, to, outcome, message) {
  const entry = {
    id: state.history.length + 1,
    event,
    from: state.status,
    to,
    outcome,
    message,
  };

  return [...state.history, entry];
}

function rejectTransition(state, event, message, outcome) {
  return {
    ...state,
    feedback: message,
    validationErrors: [],
    history: appendHistory(state, event, state.status, outcome, message),
  };
}

const TRANSITIONS = {
  VALIDATE: {
    from: ["draft"],
    target: "validated",
    guard: (state) => {
      const result = validateConfiguration(state.config);

      return {
        allowed: result.valid,
        errors: result.errors,
        message: result.valid
          ? "Deployment configuration validated successfully."
          : result.errors.join(" "),
      };
    },
  },

  QUEUE: {
    from: ["validated"],
    target: "queued",
    message: "Deployment added to the queue.",
  },

  START_DEPLOY: {
    from: ["queued"],
    target: "deploying",
    message: "Deployment has started.",
  },

  COMPLETE: {
    from: ["deploying"],
    target: "succeeded",
    message: "Deployment completed successfully.",
  },

  FAIL: {
    from: ["deploying"],
    target: "failed",
    message:
      "Deployment failed. Review the deployment and retry if appropriate.",
  },

  RETRY: {
    from: ["failed"],
    target: "queued",
    guard: (state) => ({
      allowed: state.retryCount < 2,
      errors:
        state.retryCount >= 2
          ? ["Maximum retry limit of 2 has been reached."]
          : [],
      message:
        state.retryCount >= 2
          ? "Retry rejected: maximum retry limit of 2 has been reached."
          : "Retry accepted. Deployment returned to the queue.",
    }),
    update: (state) => ({
      retryCount: state.retryCount + 1,
    }),
  },

  CANCEL: {
    from: ["draft", "validated", "queued"],
    target: "cancelled",
    message: "Deployment workflow cancelled.",
  },

  RESET: {
    from: ["succeeded", "failed", "cancelled"],
    target: "draft",
    message: "Workflow reset. A new deployment can be configured.",
    update: () => ({
      config: { ...INITIAL_CONFIG },
      retryCount: 0,
      validationErrors: [],
    }),
  },
};

function deploymentReducer(state, action) {
  if (action.type === "UPDATE_CONFIG") {
    if (state.status !== "draft") {
      return rejectTransition(
        state,
        action.type,
        "Configuration can only be changed while the workflow is in draft.",
        "invalid-transition",
      );
    }

    return {
      ...state,
      config: {
        ...state.config,
        [action.field]: action.value,
      },
      validationErrors: [],
      feedback: "Configuration updated. Validate it to continue.",
    };
  }

  const transition = TRANSITIONS[action.type];

  if (!transition) {
    return rejectTransition(
      state,
      action.type,
      `Unknown event: ${action.type}.`,
      "invalid-transition",
    );
  }

  if (!transition.from.includes(state.status)) {
    return rejectTransition(
      state,
      action.type,
      `Cannot perform ${action.type} while the workflow is ${state.status}.`,
      "invalid-transition",
    );
  }

  if (transition.guard) {
    const guardResult = transition.guard(state);

    if (!guardResult.allowed) {
      return {
        ...state,
        feedback: guardResult.message,
        validationErrors: guardResult.errors ?? [],
        history: appendHistory(
          state,
          action.type,
          state.status,
          "guard-rejected",
          guardResult.message,
        ),
      };
    }
  }

  const updates = transition.update ? transition.update(state) : {};

  const nextState = {
    ...state,
    ...updates,
    status: transition.target,
    feedback: transition.message ?? "Transition completed successfully.",
    validationErrors: [],
  };

  return {
    ...nextState,
    history: appendHistory(
      state,
      action.type,
      transition.target,
      "accepted",
      nextState.feedback,
    ),
  };
}

function StateBadge({ state }) {
  return (
    <span
      style={{
        display: "inline-block",
        padding: "7px 13px",
        borderRadius: 999,
        background: `${STATE_COLORS[state]}18`,
        border: `1px solid ${STATE_COLORS[state]}`,
        color: STATE_COLORS[state],
        fontWeight: 700,
        fontSize: 13,
        textTransform: "uppercase",
        letterSpacing: 0.5,
      }}
    >
      {STATE_LABELS[state]}
    </span>
  );
}

function ActionButton({ children, onClick, secondary = false }) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        padding: "10px 14px",
        borderRadius: 8,
        border: secondary ? "1px solid #cbd5e1" : "1px solid #1e293b",
        background: secondary ? "#fff" : "#1e293b",
        color: secondary ? "#1e293b" : "#fff",
        cursor: "pointer",
        fontWeight: 600,
        fontSize: 13,
      }}
    >
      {children}
    </button>
  );
}

function HistoryOutcome({ outcome }) {
  const colors = {
    accepted: "#15803d",
    "invalid-transition": "#dc2626",
    "guard-rejected": "#d97706",
  };

  return (
    <span
      style={{
        color: colors[outcome],
        fontSize: 11,
        fontWeight: 800,
        textTransform: "uppercase",
      }}
    >
      {outcome}
    </span>
  );
}

export function App() {
  const [state, dispatch] = useReducer(deploymentReducer, INITIAL_STATE);

  const updateConfig = (field, value) => {
    dispatch({
      type: "UPDATE_CONFIG",
      field,
      value,
    });
  };

  const sendEvent = (type) => {
    dispatch({ type });
  };

  const fieldStyle = {
    width: "100%",
    boxSizing: "border-box",
    padding: "11px 12px",
    borderRadius: 8,
    border: "1px solid #cbd5e1",
    fontSize: 14,
    marginTop: 6,
  };

  const cardStyle = {
    background: "#fff",
    border: "1px solid #e2e8f0",
    borderRadius: 12,
    padding: 20,
  };

  return (
    <main
      style={{
        minHeight: "100vh",
        background: "#f1f5f9",
        color: "#0f172a",
        padding: "32px 18px",
        fontFamily: "Inter, system-ui, sans-serif",
      }}
    >
      <div style={{ maxWidth: 1100, margin: "0 auto" }}>
        <header style={{ marginBottom: 28 }}>
          <p
            style={{
              color: "#64748b",
              fontSize: 12,
              fontWeight: 800,
              letterSpacing: 1.5,
              textTransform: "uppercase",
            }}
          >
            Workflow engine / React
          </p>

          <h1 style={{ fontSize: 30, margin: "8px 0" }}>
            Deployment Lifecycle
          </h1>

          <p style={{ color: "#64748b", margin: 0 }}>State Machine Driven UI</p>
        </header>

        <section
          style={{
            ...cardStyle,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 16,
            marginBottom: 20,
          }}
        >
          <div>
            <p
              style={{
                color: "#64748b",
                fontSize: 12,
                fontWeight: 700,
                margin: "0 0 8px",
                textTransform: "uppercase",
              }}
            >
              Current state
            </p>

            <StateBadge state={state.status} />
          </div>

          <div>
            <p
              style={{
                color: "#64748b",
                fontSize: 12,
                fontWeight: 700,
                margin: "0 0 6px",
                textTransform: "uppercase",
              }}
            >
              Retry attempts
            </p>

            <strong style={{ fontSize: 22 }}>{state.retryCount} / 2</strong>
          </div>
        </section>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
            gap: 20,
            alignItems: "start",
          }}
        >
          <div style={{ display: "grid", gap: 20 }}>
            <section style={cardStyle}>
              <h2 style={{ fontSize: 18, marginTop: 0 }}>
                Deployment configuration
              </h2>

              <div style={{ marginBottom: 15 }}>
                <label
                  htmlFor="service-name"
                  style={{ fontWeight: 600, fontSize: 13 }}
                >
                  Service name
                </label>

                <input
                  id="service-name"
                  value={state.config.serviceName}
                  disabled={state.status !== "draft"}
                  onChange={(event) =>
                    updateConfig("serviceName", event.target.value)
                  }
                  placeholder="e.g. payments-api"
                  style={fieldStyle}
                />
              </div>

              <div style={{ marginBottom: 15 }}>
                <label
                  htmlFor="image-tag"
                  style={{ fontWeight: 600, fontSize: 13 }}
                >
                  Image tag
                </label>

                <input
                  id="image-tag"
                  value={state.config.imageTag}
                  disabled={state.status !== "draft"}
                  onChange={(event) =>
                    updateConfig("imageTag", event.target.value)
                  }
                  placeholder="e.g. v1.2.0"
                  style={fieldStyle}
                />
              </div>

              <div>
                <label
                  htmlFor="replica-count"
                  style={{ fontWeight: 600, fontSize: 13 }}
                >
                  Replica count
                </label>

                <input
                  id="replica-count"
                  type="number"
                  min="1"
                  max="10"
                  step="1"
                  value={state.config.replicas}
                  disabled={state.status !== "draft"}
                  onChange={(event) =>
                    updateConfig("replicas", event.target.value)
                  }
                  style={fieldStyle}
                />
              </div>

              {state.validationErrors.length > 0 && (
                <ul
                  style={{
                    color: "#b91c1c",
                    fontSize: 13,
                    paddingLeft: 20,
                    marginBottom: 0,
                  }}
                >
                  {state.validationErrors.map((error) => (
                    <li key={error}>{error}</li>
                  ))}
                </ul>
              )}
            </section>

            <section style={cardStyle}>
              <h2 style={{ fontSize: 18, marginTop: 0 }}>Workflow actions</h2>

              <p style={{ color: "#64748b", fontSize: 13 }}>
                Actions remain available to demonstrate accepted and rejected
                transitions.
              </p>

              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: 9,
                }}
              >
                <ActionButton onClick={() => sendEvent("VALIDATE")}>
                  Validate configuration
                </ActionButton>

                <ActionButton onClick={() => sendEvent("QUEUE")}>
                  Queue deployment
                </ActionButton>

                <ActionButton onClick={() => sendEvent("START_DEPLOY")}>
                  Start deployment
                </ActionButton>

                <ActionButton onClick={() => sendEvent("COMPLETE")}>
                  Mark deployment successful
                </ActionButton>

                <ActionButton onClick={() => sendEvent("FAIL")}>
                  Mark deployment failed
                </ActionButton>

                <ActionButton onClick={() => sendEvent("RETRY")}>
                  Retry deployment
                </ActionButton>

                <ActionButton secondary onClick={() => sendEvent("CANCEL")}>
                  Cancel deployment
                </ActionButton>

                <ActionButton secondary onClick={() => sendEvent("RESET")}>
                  Reset workflow
                </ActionButton>
              </div>
            </section>

            <section
              style={{
                ...cardStyle,
                borderLeft: "4px solid #64748b",
              }}
            >
              <h2 style={{ fontSize: 18, marginTop: 0 }}>
                Transition feedback
              </h2>

              <p
                role="status"
                aria-live="polite"
                style={{
                  marginBottom: 0,
                  color: "#334155",
                  fontSize: 14,
                  lineHeight: 1.6,
                }}
              >
                {state.feedback}
              </p>
            </section>
          </div>

          <section style={cardStyle}>
            <h2 style={{ fontSize: 18, marginTop: 0 }}>Transition history</h2>

            <p style={{ color: "#64748b", fontSize: 13 }}>
              Every accepted transition and rejected attempt is recorded.
            </p>

            <ol
              aria-label="Deployment state history"
              style={{
                padding: 0,
                margin: 0,
                listStyle: "none",
                display: "grid",
                gap: 14,
              }}
            >
              {state.history.map((entry) => (
                <li
                  key={entry.id}
                  style={{
                    border: "1px solid #e2e8f0",
                    borderRadius: 9,
                    padding: 13,
                    background: "#f8fafc",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: 8,
                    }}
                  >
                    <strong style={{ fontSize: 13 }}>{entry.event}</strong>

                    <HistoryOutcome outcome={entry.outcome} />
                  </div>

                  <p
                    style={{
                      fontSize: 12,
                      color: "#64748b",
                      margin: "9px 0",
                    }}
                  >
                    {STATE_LABELS[entry.from] ?? entry.from}
                    {" → "}
                    {STATE_LABELS[entry.to] ?? entry.to}
                  </p>

                  <p
                    style={{
                      fontSize: 13,
                      lineHeight: 1.5,
                      margin: 0,
                      color: "#334155",
                    }}
                  >
                    {entry.message}
                  </p>
                </li>
              ))}
            </ol>
          </section>
        </div>
      </div>
    </main>
  );
}
