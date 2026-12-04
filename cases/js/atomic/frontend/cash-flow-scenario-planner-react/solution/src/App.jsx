import React, { useMemo, useState } from "react";

export const MOCK_INFLOWS = [
  {
    id: "sales",
    name: "Product sales",
    amountCents: 850000,
    monthlyGrowthPct: 3,
  },
  {
    id: "services",
    name: "Service revenue",
    amountCents: 250000,
    monthlyGrowthPct: 2,
  },
  {
    id: "investment",
    name: "Investment income",
    amountCents: 50000,
    monthlyGrowthPct: 0,
  },
];

export const MOCK_OUTFLOWS = [
  { id: "payroll", name: "Payroll", amountCents: 420000, monthlyGrowthPct: 1 },
  {
    id: "rent",
    name: "Rent and facilities",
    amountCents: 180000,
    monthlyGrowthPct: 0,
  },
  {
    id: "operations",
    name: "Operating expenses",
    amountCents: 220000,
    monthlyGrowthPct: 2,
  },
];

export const INITIAL_ASSUMPTIONS = {
  best: { inflowAdjustmentPct: 10, outflowAdjustmentPct: -5 },
  base: { inflowAdjustmentPct: 0, outflowAdjustmentPct: 0 },
  worst: { inflowAdjustmentPct: -10, outflowAdjustmentPct: 10 },
};

export const INITIAL_CONFIG = {
  openingCashCents: 2500000,
  months: 6,
  startMonth: "2027-01",
  inflows: MOCK_INFLOWS,
  outflows: MOCK_OUTFLOWS,
  assumptions: INITIAL_ASSUMPTIONS,
};

const SCENARIOS = ["best", "base", "worst"];

function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function validatePercentage(value, label) {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= -100) {
    throw new Error(`${label} must be a finite percentage greater than -100.`);
  }
}

function validateFlows(flows, label) {
  if (!Array.isArray(flows)) {
    throw new Error(`${label} must be an array.`);
  }

  const ids = new Set();

  flows.forEach((flow, index) => {
    if (!isObject(flow)) {
      throw new Error(`${label}[${index}] must be an object.`);
    }

    if (typeof flow.id !== "string" || !flow.id.trim()) {
      throw new Error(`${label}[${index}].id must be a non-empty string.`);
    }

    if (typeof flow.name !== "string" || !flow.name.trim()) {
      throw new Error(`${label}[${index}].name must be a non-empty string.`);
    }

    if (ids.has(flow.id)) {
      throw new Error(`${label} contains duplicate flow ID "${flow.id}".`);
    }
    ids.add(flow.id);

    if (!Number.isSafeInteger(flow.amountCents) || flow.amountCents < 0) {
      throw new Error(
        `${label} flow "${flow.id}" amountCents must be a non-negative safe integer.`,
      );
    }

    validatePercentage(
      flow.monthlyGrowthPct,
      `${label} flow "${flow.id}" monthlyGrowthPct`,
    );
  });
}

function validateConfig(config) {
  if (!isObject(config)) {
    throw new Error("Configuration must be an object.");
  }

  if (
    !Number.isSafeInteger(config.openingCashCents) ||
    config.openingCashCents < 0
  ) {
    throw new Error(
      "Opening cash must be a non-negative safe integer in cents.",
    );
  }

  if (
    !Number.isInteger(config.months) ||
    config.months < 1 ||
    config.months > 24
  ) {
    throw new Error("Forecast duration must be an integer from 1 through 24.");
  }

  if (
    typeof config.startMonth !== "string" ||
    !/^\d{4}-(0[1-9]|1[0-2])$/.test(config.startMonth)
  ) {
    throw new Error("Start month must be a valid YYYY-MM calendar month.");
  }

  const [year, month] = config.startMonth.split("-").map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, 1));

  if (parsed.getUTCFullYear() !== year || parsed.getUTCMonth() !== month - 1) {
    throw new Error("Start month must be a valid calendar month.");
  }

  validateFlows(config.inflows, "Inflows");
  validateFlows(config.outflows, "Outflows");

  if (!isObject(config.assumptions)) {
    throw new Error("Assumptions must be an object.");
  }

  SCENARIOS.forEach((scenario) => {
    const assumption = config.assumptions[scenario];

    if (!isObject(assumption)) {
      throw new Error(`The ${scenario} scenario assumptions are required.`);
    }

    validatePercentage(
      assumption.inflowAdjustmentPct,
      `${scenario} inflowAdjustmentPct`,
    );
    validatePercentage(
      assumption.outflowAdjustmentPct,
      `${scenario} outflowAdjustmentPct`,
    );
  });
}

function monthLabel(startMonth, offset) {
  const [year, month] = startMonth.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1 + offset, 1));
  return date.toISOString().slice(0, 7);
}

function calculateFlowTotal(flows, monthIndex, adjustmentPct) {
  const adjustmentFactor = 1 + adjustmentPct / 100;

  return flows.reduce((total, flow) => {
    const growthFactor = 1 + flow.monthlyGrowthPct / 100;
    const grownAmount = Math.round(
      flow.amountCents * Math.pow(growthFactor, monthIndex),
    );
    const adjustedAmount = Math.round(grownAmount * adjustmentFactor);

    if (!Number.isSafeInteger(adjustedAmount) || adjustedAmount < 0) {
      throw new Error(
        `Calculated amount for flow "${flow.id}" exceeds the safe integer range.`,
      );
    }

    const nextTotal = total + adjustedAmount;

    if (!Number.isSafeInteger(nextTotal)) {
      throw new Error("Calculated cash flow exceeds the safe integer range.");
    }

    return nextTotal;
  }, 0);
}

export function projectCashFlow(config) {
  validateConfig(config);

  const scenarios = {};

  SCENARIOS.forEach((key) => {
    const assumption = config.assumptions[key];
    let openingCashCents = config.openingCashCents;

    const monthly = [];

    for (let index = 0; index < config.months; index += 1) {
      const inflowCents = calculateFlowTotal(
        config.inflows,
        index,
        assumption.inflowAdjustmentPct,
      );

      const outflowCents = calculateFlowTotal(
        config.outflows,
        index,
        assumption.outflowAdjustmentPct,
      );

      const netCashFlowCents = inflowCents - outflowCents;
      const closingCashCents = openingCashCents + netCashFlowCents;

      if (!Number.isSafeInteger(closingCashCents)) {
        throw new Error(
          "Calculated closing cash exceeds the safe integer range.",
        );
      }

      monthly.push({
        month: monthLabel(config.startMonth, index),
        openingCashCents,
        inflowCents,
        outflowCents,
        netCashFlowCents,
        closingCashCents,
      });

      openingCashCents = closingCashCents;
    }

    const summary = monthly.reduce(
      (totals, item) => ({
        totalInflowCents: totals.totalInflowCents + item.inflowCents,
        totalOutflowCents: totals.totalOutflowCents + item.outflowCents,
        netCashFlowCents: totals.netCashFlowCents + item.netCashFlowCents,
        lowestCashCents: Math.min(
          totals.lowestCashCents,
          item.closingCashCents,
        ),
        monthsBelowZero:
          totals.monthsBelowZero + (item.closingCashCents < 0 ? 1 : 0),
      }),
      {
        totalInflowCents: 0,
        totalOutflowCents: 0,
        netCashFlowCents: 0,
        lowestCashCents: Number.POSITIVE_INFINITY,
        monthsBelowZero: 0,
      },
    );

    summary.endingCashCents = monthly[monthly.length - 1].closingCashCents;

    scenarios[key] = { key, monthly, summary };
  });

  return {
    startMonth: config.startMonth,
    months: config.months,
    scenarios,
  };
}

const money = (cents) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(cents / 100);

const SCENARIO_LABELS = {
  best: "Best case",
  base: "Base case",
  worst: "Worst case",
};

const COLORS = {
  best: { background: "#ecfdf5", border: "#a7f3d0", text: "#047857" },
  base: { background: "#eff6ff", border: "#bfdbfe", text: "#1d4ed8" },
  worst: { background: "#fff7ed", border: "#fed7aa", text: "#c2410c" },
};

const styles = {
  page: {
    minHeight: "100vh",
    background: "#f3f5f8",
    color: "#172033",
    fontFamily: "Inter, system-ui, sans-serif",
    padding: "32px 20px",
  },
  container: { maxWidth: 1200, margin: "0 auto" },
  header: { marginBottom: 24 },
  eyebrow: {
    color: "#64748b",
    fontSize: 12,
    fontWeight: 700,
    letterSpacing: 1.2,
    textTransform: "uppercase",
  },
  title: { fontSize: 28, margin: "8px 0", letterSpacing: -0.7 },
  muted: { color: "#64748b", fontSize: 13 },
  panel: {
    background: "#fff",
    border: "1px solid #e2e8f0",
    borderRadius: 12,
    padding: 20,
    marginBottom: 18,
  },
  sectionTitle: { fontSize: 17, margin: "0 0 15px" },
  label: {
    display: "block",
    color: "#64748b",
    fontSize: 12,
    fontWeight: 700,
    marginBottom: 7,
  },
  input: {
    width: "100%",
    boxSizing: "border-box",
    padding: "9px 10px",
    border: "1px solid #cbd5e1",
    borderRadius: 7,
    color: "#172033",
    background: "#fff",
    fontSize: 13,
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
    gap: 12,
  },
  flowGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))",
    gap: 16,
  },
  flowCard: {
    border: "1px solid #e2e8f0",
    borderRadius: 10,
    padding: 14,
  },
  button: {
    padding: "10px 15px",
    border: "1px solid #cbd5e1",
    borderRadius: 8,
    background: "#fff",
    color: "#334155",
    fontWeight: 700,
    cursor: "pointer",
  },
  metric: {
    border: "1px solid #e2e8f0",
    borderRadius: 10,
    padding: 14,
    background: "#fff",
    minWidth: 0,
  },
  metricLabel: { color: "#64748b", fontSize: 12, fontWeight: 600 },
  metricValue: {
    fontSize: 21,
    fontWeight: 750,
    marginTop: 7,
    overflowWrap: "anywhere",
  },
  tableWrap: { overflowX: "auto" },
  table: { width: "100%", borderCollapse: "collapse", fontSize: 13 },
  th: {
    padding: "12px 10px",
    textAlign: "left",
    color: "#64748b",
    background: "#f8fafc",
    borderBottom: "1px solid #e2e8f0",
    whiteSpace: "nowrap",
  },
  td: {
    padding: "12px 10px",
    borderBottom: "1px solid #edf1f5",
    whiteSpace: "nowrap",
  },
};

function Metric({ label, value, testId, negative = false }) {
  return (
    <div style={styles.metric}>
      <div style={styles.metricLabel}>{label}</div>
      <div
        style={{
          ...styles.metricValue,
          color: negative ? "#b91c1c" : "#172033",
        }}
        data-testid={testId}
      >
        {value}
      </div>
    </div>
  );
}

function FlowEditor({ title, flows, type, onChange }) {
  return (
    <div>
      <h3 style={{ fontSize: 15, margin: "0 0 12px" }}>{title}</h3>
      <div style={{ display: "grid", gap: 10 }}>
        {flows.map((flow) => (
          <div key={flow.id} style={styles.flowCard}>
            <strong
              style={{ display: "block", fontSize: 13, marginBottom: 12 }}
            >
              {flow.name}
            </strong>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 10,
              }}
            >
              <div>
                <label
                  style={styles.label}
                  htmlFor={`${type}-amount-${flow.id}`}
                >
                  Monthly amount ($)
                </label>
                <input
                  id={`${type}-amount-${flow.id}`}
                  data-testid={`${type}-amount-${flow.id}`}
                  type="number"
                  min="0"
                  step="0.01"
                  style={styles.input}
                  value={(flow.amountCents / 100).toFixed(2)}
                  onChange={(event) => {
                    const value = Number(event.target.value);
                    if (
                      event.target.value === "" ||
                      !Number.isFinite(value) ||
                      value < 0
                    )
                      return;
                    onChange(flow.id, "amountCents", Math.round(value * 100));
                  }}
                />
              </div>
              <div>
                <label
                  style={styles.label}
                  htmlFor={`${type}-growth-${flow.id}`}
                >
                  Monthly growth (%)
                </label>
                <input
                  id={`${type}-growth-${flow.id}`}
                  data-testid={`${type}-growth-${flow.id}`}
                  type="number"
                  step="0.1"
                  style={styles.input}
                  value={flow.monthlyGrowthPct}
                  onChange={(event) => {
                    const value = Number(event.target.value);
                    if (
                      event.target.value === "" ||
                      !Number.isFinite(value) ||
                      value <= -100
                    )
                      return;
                    onChange(flow.id, "monthlyGrowthPct", value);
                  }}
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function ScenarioCard({ scenario, result }) {
  const colors = COLORS[scenario];
  const summary = result.summary;

  return (
    <article
      data-testid={`scenario-card-${scenario}`}
      style={{
        border: `1px solid ${colors.border}`,
        borderRadius: 11,
        padding: 16,
        background: colors.background,
      }}
    >
      <div style={{ color: colors.text, fontWeight: 750, fontSize: 14 }}>
        {SCENARIO_LABELS[scenario]}
      </div>
      <div
        style={{
          fontSize: 24,
          fontWeight: 800,
          margin: "10px 0 14px",
          color: summary.endingCashCents < 0 ? "#b91c1c" : "#172033",
        }}
      >
        <span data-testid={`ending-cash-${scenario}`}>
          {money(summary.endingCashCents)}
        </span>
      </div>
      <div style={{ display: "grid", gap: 8, fontSize: 12 }}>
        <div
          style={{ display: "flex", justifyContent: "space-between", gap: 8 }}
        >
          <span>Total inflows</span>
          <strong>{money(summary.totalInflowCents)}</strong>
        </div>
        <div
          style={{ display: "flex", justifyContent: "space-between", gap: 8 }}
        >
          <span>Total outflows</span>
          <strong>{money(summary.totalOutflowCents)}</strong>
        </div>
        <div
          style={{ display: "flex", justifyContent: "space-between", gap: 8 }}
        >
          <span>Lowest cash</span>
          <strong>{money(summary.lowestCashCents)}</strong>
        </div>
        <div
          style={{ display: "flex", justifyContent: "space-between", gap: 8 }}
        >
          <span>Months below zero</span>
          <strong
            style={{ color: summary.monthsBelowZero ? "#b91c1c" : "inherit" }}
          >
            {summary.monthsBelowZero}
          </strong>
        </div>
      </div>
    </article>
  );
}

export function App() {
  const [config, setConfig] = useState(() => ({
    ...INITIAL_CONFIG,
    inflows: INITIAL_CONFIG.inflows.map((flow) => ({ ...flow })),
    outflows: INITIAL_CONFIG.outflows.map((flow) => ({ ...flow })),
    assumptions: {
      best: { ...INITIAL_ASSUMPTIONS.best },
      base: { ...INITIAL_ASSUMPTIONS.base },
      worst: { ...INITIAL_ASSUMPTIONS.worst },
    },
  }));
  const [selectedScenario, setSelectedScenario] = useState("base");

  const projection = useMemo(() => projectCashFlow(config), [config]);
  const selected = projection.scenarios[selectedScenario];

  function updateConfig(field, value) {
    setConfig((current) => ({ ...current, [field]: value }));
  }

  function updateFlow(type, id, field, value) {
    setConfig((current) => ({
      ...current,
      [type]: current[type].map((flow) =>
        flow.id === id ? { ...flow, [field]: value } : flow,
      ),
    }));
  }

  function updateAssumption(scenario, field, value) {
    setConfig((current) => ({
      ...current,
      assumptions: {
        ...current.assumptions,
        [scenario]: {
          ...current.assumptions[scenario],
          [field]: value,
        },
      },
    }));
  }

  function resetPlanner() {
    setConfig({
      ...INITIAL_CONFIG,
      inflows: INITIAL_CONFIG.inflows.map((flow) => ({ ...flow })),
      outflows: INITIAL_CONFIG.outflows.map((flow) => ({ ...flow })),
      assumptions: {
        best: { ...INITIAL_ASSUMPTIONS.best },
        base: { ...INITIAL_ASSUMPTIONS.base },
        worst: { ...INITIAL_ASSUMPTIONS.worst },
      },
    });
    setSelectedScenario("base");
  }

  return (
    <main style={styles.page} data-testid="cash-flow-scenario-planner">
      <div style={styles.container}>
        <header style={styles.header}>
          <div style={styles.eyebrow}>Finance / Planning</div>
          <h1 style={styles.title}>Cash Flow Scenario Planner</h1>
          <p style={styles.muted}>
            Model recurring cash movements and compare alternative financial
            assumptions.
          </p>
        </header>

        <section style={styles.panel}>
          <h2 style={styles.sectionTitle}>Forecast configuration</h2>
          <div style={styles.grid}>
            <div>
              <label style={styles.label} htmlFor="opening-cash">
                Opening cash ($)
              </label>
              <input
                id="opening-cash"
                data-testid="opening-cash"
                type="number"
                min="0"
                step="0.01"
                style={styles.input}
                value={(config.openingCashCents / 100).toFixed(2)}
                onChange={(event) => {
                  const value = Number(event.target.value);
                  if (
                    event.target.value !== "" &&
                    Number.isFinite(value) &&
                    value >= 0
                  ) {
                    updateConfig("openingCashCents", Math.round(value * 100));
                  }
                }}
              />
            </div>
            <div>
              <label style={styles.label} htmlFor="forecast-months">
                Forecast months
              </label>
              <input
                id="forecast-months"
                data-testid="forecast-months"
                type="number"
                min="1"
                max="24"
                step="1"
                style={styles.input}
                value={config.months}
                onChange={(event) => {
                  const value = Number(event.target.value);
                  if (Number.isInteger(value) && value >= 1 && value <= 24) {
                    updateConfig("months", value);
                  }
                }}
              />
            </div>
            <div>
              <label style={styles.label} htmlFor="start-month">
                Start month
              </label>
              <input
                id="start-month"
                data-testid="start-month"
                type="month"
                style={styles.input}
                value={config.startMonth}
                onChange={(event) => {
                  if (event.target.value)
                    updateConfig("startMonth", event.target.value);
                }}
              />
            </div>
          </div>
        </section>

        <section style={styles.panel}>
          <h2 style={styles.sectionTitle}>Cash flow assumptions</h2>
          <div style={styles.flowGrid}>
            <FlowEditor
              title="Cash inflows"
              flows={config.inflows}
              type="inflow"
              onChange={(id, field, value) =>
                updateFlow("inflows", id, field, value)
              }
            />
            <FlowEditor
              title="Cash outflows"
              flows={config.outflows}
              type="outflow"
              onChange={(id, field, value) =>
                updateFlow("outflows", id, field, value)
              }
            />
          </div>
        </section>

        <section style={styles.panel} data-testid="assumptions-panel">
          <h2 style={styles.sectionTitle}>Scenario adjustments</h2>
          <p style={{ ...styles.muted, marginTop: -7, marginBottom: 16 }}>
            Adjust monthly inflows and outflows independently for each scenario.
          </p>
          <div style={styles.grid}>
            {SCENARIOS.map((scenario) => (
              <div key={scenario} style={styles.flowCard}>
                <h3
                  style={{
                    fontSize: 14,
                    margin: "0 0 12px",
                    color: COLORS[scenario].text,
                  }}
                >
                  {SCENARIO_LABELS[scenario]}
                </h3>
                <div style={{ display: "grid", gap: 12 }}>
                  <div>
                    <label
                      style={styles.label}
                      htmlFor={`${scenario}-inflow-adjustment`}
                    >
                      Inflow adjustment (%)
                    </label>
                    <input
                      id={`${scenario}-inflow-adjustment`}
                      data-testid={`${scenario}-inflow-adjustment`}
                      type="number"
                      step="0.5"
                      style={styles.input}
                      value={config.assumptions[scenario].inflowAdjustmentPct}
                      onChange={(event) => {
                        const value = Number(event.target.value);
                        if (
                          event.target.value !== "" &&
                          Number.isFinite(value) &&
                          value > -100
                        ) {
                          updateAssumption(
                            scenario,
                            "inflowAdjustmentPct",
                            value,
                          );
                        }
                      }}
                    />
                  </div>
                  <div>
                    <label
                      style={styles.label}
                      htmlFor={`${scenario}-outflow-adjustment`}
                    >
                      Outflow adjustment (%)
                    </label>
                    <input
                      id={`${scenario}-outflow-adjustment`}
                      data-testid={`${scenario}-outflow-adjustment`}
                      type="number"
                      step="0.5"
                      style={styles.input}
                      value={config.assumptions[scenario].outflowAdjustmentPct}
                      onChange={(event) => {
                        const value = Number(event.target.value);
                        if (
                          event.target.value !== "" &&
                          Number.isFinite(value) &&
                          value > -100
                        ) {
                          updateAssumption(
                            scenario,
                            "outflowAdjustmentPct",
                            value,
                          );
                        }
                      }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section style={styles.panel} data-testid="scenario-comparison">
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 12,
              flexWrap: "wrap",
              marginBottom: 15,
            }}
          >
            <h2 style={{ ...styles.sectionTitle, margin: 0 }}>
              Scenario comparison
            </h2>
            <button
              type="button"
              data-testid="reset-planner"
              style={styles.button}
              onClick={resetPlanner}
            >
              Reset planner
            </button>
          </div>
          <div style={styles.grid}>
            {SCENARIOS.map((scenario) => (
              <ScenarioCard
                key={scenario}
                scenario={scenario}
                result={projection.scenarios[scenario]}
              />
            ))}
          </div>
        </section>

        <section style={styles.panel} data-testid="cash-flow-projection">
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 12,
              flexWrap: "wrap",
              marginBottom: 15,
            }}
          >
            <h2 style={{ ...styles.sectionTitle, margin: 0 }}>
              Monthly cash flow projection
            </h2>
            <div>
              <label
                style={{ ...styles.label, display: "inline", marginRight: 8 }}
                htmlFor="scenario-select"
              >
                Scenario
              </label>
              <select
                id="scenario-select"
                data-testid="scenario-select"
                value={selectedScenario}
                onChange={(event) => setSelectedScenario(event.target.value)}
                style={{ ...styles.input, width: "auto" }}
              >
                {SCENARIOS.map((scenario) => (
                  <option key={scenario} value={scenario}>
                    {SCENARIO_LABELS[scenario]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {selected.summary.monthsBelowZero > 0 && (
            <p
              data-testid="negative-cash-warning"
              role="alert"
              style={{
                padding: 12,
                borderRadius: 8,
                background: "#fef2f2",
                color: "#b91c1c",
                fontSize: 13,
                marginBottom: 14,
              }}
            >
              Warning: {selected.summary.monthsBelowZero} forecast month(s) have
              negative closing cash.
            </p>
          )}

          <div style={styles.tableWrap}>
            <table style={styles.table} data-testid="projection-table">
              <thead>
                <tr>
                  {[
                    "Month",
                    "Opening cash",
                    "Inflows",
                    "Outflows",
                    "Net cash flow",
                    "Closing cash",
                  ].map((heading) => (
                    <th key={heading} style={styles.th}>
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {selected.monthly.map((month, index) => (
                  <tr
                    key={month.month}
                    data-testid={`projection-row-${selectedScenario}-${index}`}
                  >
                    <td style={styles.td}>
                      <strong>{month.month}</strong>
                    </td>
                    <td style={styles.td}>{money(month.openingCashCents)}</td>
                    <td style={styles.td}>{money(month.inflowCents)}</td>
                    <td style={styles.td}>{money(month.outflowCents)}</td>
                    <td
                      style={{
                        ...styles.td,
                        color:
                          month.netCashFlowCents < 0 ? "#b91c1c" : "#047857",
                      }}
                    >
                      {money(month.netCashFlowCents)}
                    </td>
                    <td
                      style={{
                        ...styles.td,
                        fontWeight: 750,
                        color:
                          month.closingCashCents < 0 ? "#b91c1c" : "#172033",
                      }}
                    >
                      {money(month.closingCashCents)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </main>
  );
}
