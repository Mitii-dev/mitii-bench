import React, {
  memo,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

/**
 * @typedef {"within-budget" | "over-budget"} RenderBudgetStatus
 *
 * @typedef {{
 *   name: string,
 *   renderCount: number,
 *   budget: number,
 *   status: RenderBudgetStatus
 * }} RenderRecord
 */

const DEFAULT_BUDGET = 3;

function validateComponentName(name) {
  if (typeof name !== "string" || name.trim().length === 0) {
    throw new TypeError("Component name must be a non-empty string.");
  }
}

function validateRenderCount(count) {
  if (!Number.isInteger(count) || count < 0) {
    throw new RangeError("Render count must be a non-negative integer.");
  }
}

function validateBudget(budget) {
  if (!Number.isInteger(budget) || budget <= 0) {
    throw new RangeError("Render budget must be a positive integer.");
  }
}

function createRecord(name, renderCount, budget) {
  return {
    name,
    renderCount,
    budget,
    status: renderCount > budget ? "over-budget" : "within-budget",
  };
}

export function createRenderBudgetMonitor(initialBudgets = {}) {
  if (
    initialBudgets === null ||
    typeof initialBudgets !== "object" ||
    Array.isArray(initialBudgets)
  ) {
    throw new TypeError("Initial budgets must be an object.");
  }

  const records = new Map();
  const listeners = new Set();
  let snapshot = [];

  for (const [name, budget] of Object.entries(initialBudgets)) {
    validateComponentName(name);
    validateBudget(budget);
    records.set(name, createRecord(name, 0, budget));
  }

  // Add this immediately after the first loop
  snapshot = Array.from(records.values()).map((record) => ({ ...record }));

  function publish() {
    snapshot = Array.from(records.values()).map((record) => ({ ...record }));
    listeners.forEach((listener) => listener());
  }

  function ensureRecord(name) {
    validateComponentName(name);

    if (!records.has(name)) {
      records.set(name, createRecord(name, 0, DEFAULT_BUDGET));
    }

    return records.get(name);
  }

  return {
    subscribe(callback) {
      if (typeof callback !== "function") {
        throw new TypeError("Subscriber must be a function.");
      }

      listeners.add(callback);
      let active = true;

      return () => {
        if (!active) return false;
        active = false;
        return listeners.delete(callback);
      };
    },

    getSnapshot() {
      return snapshot;
    },

    getComponent(name) {
      validateComponentName(name);
      const record = records.get(name);
      return record ? { ...record } : undefined;
    },

    recordRender(name, renderCount) {
      validateComponentName(name);
      validateRenderCount(renderCount);

      const current = ensureRecord(name);

      if (current.renderCount === renderCount) return;

      records.set(name, createRecord(name, renderCount, current.budget));

      publish();
    },

    setBudget(name, budget) {
      validateComponentName(name);
      validateBudget(budget);

      const current = ensureRecord(name);

      if (current.budget === budget) return;

      records.set(name, createRecord(name, current.renderCount, budget));

      publish();
    },

    reset() {
      if (records.size === 0) return;

      for (const [name, record] of records.entries()) {
        records.set(name, createRecord(name, 0, record.budget));
      }

      publish();
    },
  };
}

export function useRenderBudget(componentName, monitor) {
  const renderCountRef = useRef(0);
  const lastReportedCountRef = useRef(0);

  renderCountRef.current += 1;
  const currentRenderCount = renderCountRef.current;

  useEffect(() => {
    if (currentRenderCount <= lastReportedCountRef.current) return;

    lastReportedCountRef.current = currentRenderCount;
    monitor.recordRender(componentName, currentRenderCount);
  }, [componentName, currentRenderCount, monitor]);
}

const RenderProbe = memo(function RenderProbe({ name, monitor }) {
  const [localCount, setLocalCount] = useState(0);

  useRenderBudget(name, monitor);

  return (
    <section style={styles.probe}>
      <h3>{name}</h3>
      <p>Local updates: {localCount}</p>
      <button
        type="button"
        data-testid={`render-${name}`}
        onClick={() => setLocalCount((count) => count + 1)}
        style={styles.button}
      >
        Trigger {name} render
      </button>
    </section>
  );
});

const COMPONENTS = ["Header", "Sidebar", "ActivityFeed"];

const INITIAL_BUDGETS = {
  Header: 3,
  Sidebar: 3,
  ActivityFeed: 3,
};

export function App() {
  const [monitor] = useState(() => createRenderBudgetMonitor(INITIAL_BUDGETS));
  const [resetKey, setResetKey] = useState(0);
  const records = useSyncExternalStore(
    monitor.subscribe,
    monitor.getSnapshot,
    monitor.getSnapshot,
  );

  const recordByName = new Map(records.map((record) => [record.name, record]));

  function updateBudget(name, value) {
    if (value === "") return;

    const budget = Number(value);

    if (Number.isInteger(budget) && budget > 0) {
      monitor.setBudget(name, budget);
    }
  }

  function resetMonitor() {
    monitor.reset();
    setResetKey((key) => key + 1);
  }

  return (
    <main style={styles.page} data-testid="render-budget-monitor">
      <header style={styles.header}>
        <div>
          <p style={styles.eyebrow}>PERFORMANCE TOOLING</p>
          <h1 style={styles.title}>Render Budget Monitor</h1>
          <p style={styles.subtitle}>
            Track component renders and identify budget overruns.
          </p>
        </div>

        <button
          type="button"
          data-testid="reset-render-monitor"
          onClick={resetMonitor}
          style={styles.resetButton}
        >
          Reset monitor
        </button>
      </header>

      <section style={styles.summary} aria-live="polite">
        <div>
          <strong>{records.length}</strong>
          <span>Monitored components</span>
        </div>
        <div>
          <strong>
            {records.filter((record) => record.status === "over-budget").length}
          </strong>
          <span>Over budget</span>
        </div>
      </section>

      <section style={styles.grid} aria-label="Monitored components">
        {COMPONENTS.map((name) => {
          const record = recordByName.get(name) ?? {
            renderCount: 0,
            budget: INITIAL_BUDGETS[name],
            status: "within-budget",
          };

          const isOverBudget = record.status === "over-budget";

          return (
            <article key={name} style={styles.card}>
              <div style={styles.cardHeader}>
                <h2 style={styles.cardTitle}>{name}</h2>
                <span
                  data-testid={`budget-status-${name}`}
                  style={{
                    ...styles.status,
                    ...(isOverBudget ? styles.overBudget : styles.withinBudget),
                  }}
                >
                  {isOverBudget ? "Over budget" : "Within budget"}
                </span>
              </div>

              <div style={styles.metric}>
                <span data-testid={`render-count-${name}`} style={styles.count}>
                  {record.renderCount}
                </span>
                <span style={styles.metricLabel}>renders</span>
              </div>

              <label style={styles.label} htmlFor={`budget-${name}`}>
                Render budget
              </label>
              <input
                id={`budget-${name}`}
                type="number"
                min="1"
                step="1"
                value={record.budget}
                data-testid={`budget-input-${name}`}
                onChange={(event) => updateBudget(name, event.target.value)}
                style={styles.input}
              />

              <RenderProbe
                key={`${name}-${resetKey}`}
                name={name}
                monitor={monitor}
              />
            </article>
          );
        })}
      </section>
    </main>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    padding: "36px",
    background: "#f3f5f9",
    color: "#172033",
    fontFamily: "Inter, system-ui, sans-serif",
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "20px",
    flexWrap: "wrap",
    marginBottom: "28px",
  },
  eyebrow: {
    margin: "0 0 8px",
    color: "#64748b",
    fontSize: "11px",
    fontWeight: 800,
    letterSpacing: "1.6px",
  },
  title: {
    margin: 0,
    fontSize: "32px",
    letterSpacing: "-1px",
  },
  subtitle: {
    margin: "8px 0 0",
    color: "#64748b",
  },
  button: {
    border: 0,
    borderRadius: "9px",
    padding: "10px 14px",
    background: "#243b63",
    color: "#fff",
    cursor: "pointer",
    fontWeight: 700,
  },
  resetButton: {
    border: "1px solid #cbd5e1",
    borderRadius: "9px",
    padding: "11px 15px",
    background: "#fff",
    color: "#243b63",
    cursor: "pointer",
    fontWeight: 700,
  },
  summary: {
    display: "flex",
    gap: "12px",
    flexWrap: "wrap",
    marginBottom: "20px",
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))",
    gap: "18px",
  },
  card: {
    padding: "20px",
    border: "1px solid #e2e8f0",
    borderRadius: "14px",
    background: "#fff",
    boxShadow: "0 5px 18px rgba(15, 23, 42, 0.04)",
  },
  cardHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "10px",
  },
  cardTitle: {
    margin: 0,
    fontSize: "18px",
  },
  status: {
    padding: "5px 8px",
    borderRadius: "20px",
    fontSize: "11px",
    fontWeight: 800,
    whiteSpace: "nowrap",
  },
  withinBudget: {
    background: "#dcfce7",
    color: "#166534",
  },
  overBudget: {
    background: "#fee2e2",
    color: "#991b1b",
  },
  metric: {
    display: "flex",
    alignItems: "baseline",
    gap: "8px",
    margin: "22px 0",
  },
  count: {
    fontSize: "38px",
    fontWeight: 800,
    letterSpacing: "-1px",
  },
  metricLabel: {
    color: "#64748b",
    fontSize: "13px",
  },
  label: {
    display: "block",
    marginBottom: "7px",
    color: "#475569",
    fontSize: "12px",
    fontWeight: 700,
  },
  input: {
    boxSizing: "border-box",
    width: "100%",
    padding: "10px",
    border: "1px solid #cbd5e1",
    borderRadius: "8px",
    font: "inherit",
  },
  probe: {
    marginTop: "18px",
    paddingTop: "14px",
    borderTop: "1px solid #e2e8f0",
  },
};
