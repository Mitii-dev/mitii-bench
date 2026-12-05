import { useMemo, useState } from "react";

const initialStages = [
  { id: 1, percentage: 10, date: "2026-12-10" },
  { id: 2, percentage: 50, date: "2026-12-17" },
  { id: 3, percentage: 100, date: "2026-12-24" },
];

const prerequisites = [
  { value: "", label: "No prerequisite" },
  { value: "new-checkout", label: "New Checkout" },
  { value: "account-v2", label: "Account V2" },
  { value: "recommendation-engine", label: "Recommendation Engine" },
];

const attributes = ["plan", "region", "role"];

const inputStyle = {
  width: "100%",
  boxSizing: "border-box",
  padding: "10px 12px",
  border: "1px solid #cbd5e1",
  borderRadius: 8,
  background: "#fff",
  color: "#172033",
  fontSize: 14,
};

const cardStyle = {
  padding: 20,
  border: "1px solid #e2e8f0",
  borderRadius: 12,
  background: "#fff",
};

function validateStages(stages) {
  if (stages.length === 0) return "Add at least one rollout stage.";

  for (let index = 0; index < stages.length; index += 1) {
    const stage = stages[index];
    const percentage = Number(stage.percentage);

    if (
      stage.percentage === "" ||
      !Number.isInteger(percentage) ||
      percentage < 1 ||
      percentage > 100
    ) {
      return `Stage ${index + 1}: percentage must be an integer from 1 to 100.`;
    }

    if (!stage.date || Number.isNaN(Date.parse(stage.date))) {
      return `Stage ${index + 1}: enter a valid date.`;
    }

    if (index > 0) {
      const previous = stages[index - 1];

      if (percentage <= Number(previous.percentage)) {
        return "Stage percentages must strictly increase.";
      }

      if (stage.date < previous.date) {
        return "Stage dates must not precede the previous stage.";
      }
    }
  }

  return "";
}

export function App() {
  const [rollout, setRollout] = useState("25");
  const [targetingEnabled, setTargetingEnabled] = useState(true);
  const [attribute, setAttribute] = useState("plan");
  const [targetValue, setTargetValue] = useState("pro");
  const [prerequisite, setPrerequisite] = useState("new-checkout");
  const [stages, setStages] = useState(initialStages);
  const [nextStageId, setNextStageId] = useState(4);
  const [lastValidRollout, setLastValidRollout] = useState("25");

  const scheduleError = useMemo(() => validateStages(stages), [stages]);
  const validRollout =
    rollout !== "" &&
    Number.isInteger(Number(rollout)) &&
    Number(rollout) >= 0 &&
    Number(rollout) <= 100;

  function updateStage(id, field, value) {
    setStages((current) =>
      current.map((stage) =>
        stage.id === id ? { ...stage, [field]: value } : stage,
      ),
    );
  }

  function addStage() {
    const lastStage = stages[stages.length - 1];
    const lastPercentage = lastStage ? Number(lastStage.percentage) : 0;

    if (lastPercentage >= 100) return;

    setStages((current) => [
      ...current,
      {
        id: nextStageId,
        percentage: Math.min(lastPercentage + 10, 100),
        date: lastStage?.date || "2026-12-10",
      },
    ]);
    setNextStageId((current) => current + 1);
  }

  function removeStage(id) {
    setStages((current) => current.filter((stage) => stage.id !== id));
  }

  const selectedPrerequisite =
    prerequisites.find((item) => item.value === prerequisite)?.label ??
    "No prerequisite";

  return (
    <main
      data-testid="feature-flag-planner"
      style={{
        maxWidth: 820,
        margin: "32px auto",
        padding: 24,
        color: "#172033",
        background: "#f8fafc",
        fontFamily: "Inter, system-ui, sans-serif",
      }}
    >
      <header style={{ marginBottom: 24 }}>
        <p
          style={{
            margin: "0 0 6px",
            color: "#64748b",
            fontSize: 12,
            fontWeight: 700,
            letterSpacing: 1,
            textTransform: "uppercase",
          }}
        >
          Release management
        </p>
        <h1 style={{ margin: 0, fontSize: 28 }}>
          Feature Flag Rollout Planner
        </h1>
        <p style={{ color: "#64748b", marginBottom: 0 }}>
          Configure rollout exposure, targeting rules, dependencies, and release
          stages.
        </p>
      </header>

      <section style={{ ...cardStyle, marginBottom: 16 }}>
        <h2 style={{ marginTop: 0, fontSize: 18 }}>Percentage rollout</h2>
        <label htmlFor="rollout-percentage">Rollout percentage</label>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <input
            id="rollout-percentage"
            data-testid="rollout-percentage"
            aria-label="Rollout percentage"
            type="number"
            min="0"
            max="100"
            step="1"
            value={rollout}
            onChange={(event) => {
              const value = event.target.value;

              if (value === "") {
                setRollout("");
              } else if (
                /^\d+$/.test(value) &&
                Number(value) >= 0 &&
                Number(value) <= 100
              ) {
                setRollout(value);
                setLastValidRollout(value);
              }
            }}
            onBlur={() => {
              if (!validRollout) setRollout(lastValidRollout);
            }}
            style={{ ...inputStyle, maxWidth: 150 }}
          />
          <strong data-testid="rollout-value" style={{ fontSize: 20 }}>
            {validRollout ? `${rollout}%` : "Invalid"}
          </strong>
        </div>
        {!validRollout && (
          <p role="alert" style={{ color: "#b91c1c", marginBottom: 0 }}>
            Enter a whole number between 0 and 100.
          </p>
        )}
      </section>

      <section style={{ ...cardStyle, marginBottom: 16 }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
          }}
        >
          <h2 style={{ margin: 0, fontSize: 18 }}>User targeting</h2>
          <label style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <input
              data-testid="targeting-enabled"
              type="checkbox"
              checked={targetingEnabled}
              onChange={(event) => setTargetingEnabled(event.target.checked)}
            />
            Enable targeting
          </label>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 12,
            marginTop: 16,
            opacity: targetingEnabled ? 1 : 0.5,
          }}
        >
          <div>
            <label htmlFor="targeting-attribute">User attribute</label>
            <select
              id="targeting-attribute"
              data-testid="targeting-attribute"
              value={attribute}
              disabled={!targetingEnabled}
              onChange={(event) => setAttribute(event.target.value)}
              style={inputStyle}
            >
              {attributes.map((item) => (
                <option key={item} value={item}>
                  {item.charAt(0).toUpperCase() + item.slice(1)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="targeting-value">Attribute value</label>
            <input
              id="targeting-value"
              data-testid="targeting-value"
              value={targetValue}
              disabled={!targetingEnabled}
              onChange={(event) => setTargetValue(event.target.value)}
              placeholder="e.g. pro"
              style={inputStyle}
            />
          </div>
        </div>

        <p
          data-testid="targeting-summary"
          style={{ marginBottom: 0, color: "#475569" }}
        >
          {targetingEnabled && targetValue.trim()
            ? `Active rule: ${attribute} = ${targetValue.trim()}`
            : "No active user targeting rule."}
        </p>
      </section>

      <section style={{ ...cardStyle, marginBottom: 16 }}>
        <h2 style={{ marginTop: 0, fontSize: 18 }}>Prerequisites</h2>
        <label htmlFor="prerequisite-select">Required feature flag</label>
        <select
          id="prerequisite-select"
          data-testid="prerequisite-select"
          value={prerequisite}
          onChange={(event) => setPrerequisite(event.target.value)}
          style={inputStyle}
        >
          {prerequisites.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </select>
        <p
          data-testid="prerequisite-value"
          style={{ marginBottom: 0, color: "#475569" }}
        >
          {selectedPrerequisite}
        </p>
      </section>

      <section style={cardStyle}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
          }}
        >
          <div>
            <h2 style={{ margin: 0, fontSize: 18 }}>Staged release schedule</h2>
            <p style={{ margin: "6px 0 0", color: "#64748b", fontSize: 13 }}>
              Increase exposure gradually as each stage is released.
            </p>
          </div>
          <button
            type="button"
            data-testid="add-stage"
            onClick={addStage}
            disabled={Number(stages[stages.length - 1]?.percentage) >= 100}
            style={{
              padding: "9px 12px",
              border: 0,
              borderRadius: 8,
              background: "#1d4ed8",
              color: "#fff",
              cursor: "pointer",
            }}
          >
            Add stage
          </button>
        </div>

        <div
          data-testid="rollout-stages"
          style={{ display: "grid", gap: 10, marginTop: 18 }}
        >
          {stages.map((stage, index) => (
            <div
              data-testid="stage-row"
              key={stage.id}
              style={{
                display: "grid",
                gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr) auto",
                alignItems: "end",
                gap: 12,
                padding: 12,
                border: "1px solid #e2e8f0",
                borderRadius: 8,
              }}
            >
              <div>
                <label>Stage {index + 1} percentage</label>
                <input
                  aria-label="Stage percentage"
                  type="number"
                  min="1"
                  max="100"
                  step="1"
                  value={stage.percentage}
                  onChange={(event) =>
                    updateStage(stage.id, "percentage", event.target.value)
                  }
                  style={inputStyle}
                />
              </div>
              <div>
                <label>Release date</label>
                <input
                  aria-label="Stage date"
                  type="date"
                  value={stage.date}
                  onChange={(event) =>
                    updateStage(stage.id, "date", event.target.value)
                  }
                  style={inputStyle}
                />
              </div>
              <button
                type="button"
                data-testid="remove-stage"
                aria-label={`Remove stage ${index + 1}`}
                onClick={() => removeStage(stage.id)}
                style={{
                  padding: "10px 12px",
                  border: "1px solid #cbd5e1",
                  borderRadius: 8,
                  background: "#fff",
                  color: "#334155",
                  cursor: "pointer",
                }}
              >
                Remove
              </button>
            </div>
          ))}
        </div>

        {scheduleError ? (
          <p
            data-testid="schedule-error"
            role="alert"
            style={{ color: "#b91c1c", marginBottom: 0 }}
          >
            {scheduleError}
          </p>
        ) : (
          <p
            data-testid="schedule-status"
            role="status"
            style={{ color: "#15803d", marginBottom: 0 }}
          >
            Schedule is valid.
          </p>
        )}
      </section>
    </main>
  );
}
