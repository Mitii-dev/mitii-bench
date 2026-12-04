import React, { useMemo, useState } from "react";

export const MOCK_BUDGET_ITEMS = [
  {
    id: "product-sales",
    name: "Product Sales",
    department: "Sales",
    type: "revenue",
    budgetCents: 15000000,
    actualCents: 16200000,
  },
  {
    id: "service-revenue",
    name: "Service Revenue",
    department: "Services",
    type: "revenue",
    budgetCents: 8000000,
    actualCents: 6800000,
  },
  {
    id: "subscription-revenue",
    name: "Subscription Revenue",
    department: "Product",
    type: "revenue",
    budgetCents: 5000000,
    actualCents: 5500000,
  },
  {
    id: "payroll",
    name: "Payroll",
    department: "Operations",
    type: "expense",
    budgetCents: 12000000,
    actualCents: 13200000,
  },
  {
    id: "marketing-campaign",
    name: "Marketing Campaign",
    department: "Marketing",
    type: "expense",
    budgetCents: 3000000,
    actualCents: 4200000,
  },
  {
    id: "cloud-infrastructure",
    name: "Cloud Infrastructure",
    department: "Engineering",
    type: "expense",
    budgetCents: 1800000,
    actualCents: 1600000,
  },
  {
    id: "business-travel",
    name: "Business Travel",
    department: "Operations",
    type: "expense",
    budgetCents: 1200000,
    actualCents: 1500000,
  },
];

export function analyzeBudgetVariance(items, materialityPct = 10) {
  if (!Array.isArray(items)) {
    throw new TypeError("Budget items must be an array.");
  }

  if (
    typeof materialityPct !== "number" ||
    !Number.isFinite(materialityPct) ||
    materialityPct < 0
  ) {
    throw new TypeError(
      "Materiality percentage must be a finite, non-negative number.",
    );
  }

  const ids = new Set();

  const analyzedItems = items.map((item) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      throw new TypeError("Each budget item must be an object.");
    }

    const requiredStrings = ["id", "name", "department"];

    for (const field of requiredStrings) {
      if (typeof item[field] !== "string" || item[field].trim().length === 0) {
        throw new TypeError(`${field} must be a non-empty string.`);
      }
    }

    if (ids.has(item.id)) {
      throw new Error(`Duplicate budget item ID: ${item.id}`);
    }

    ids.add(item.id);

    if (item.type !== "revenue" && item.type !== "expense") {
      throw new TypeError(`Invalid financial item type for ${item.id}.`);
    }

    for (const field of ["budgetCents", "actualCents"]) {
      if (!Number.isSafeInteger(item[field]) || item[field] < 0) {
        throw new TypeError(
          `${field} must be a non-negative safe integer for ${item.id}.`,
        );
      }
    }

    const varianceCents = item.actualCents - item.budgetCents;

    const variancePct =
      item.budgetCents === 0
        ? item.actualCents === 0
          ? 0
          : null
        : (varianceCents / item.budgetCents) * 100;

    const impactCents =
      item.type === "revenue" ? varianceCents : -varianceCents;

    const favorable = impactCents > 0;
    const neutral = impactCents === 0;

    const material =
      item.budgetCents === 0
        ? item.actualCents !== 0
        : Math.abs(variancePct) >= materialityPct;

    return {
      ...item,
      varianceCents,
      variancePct,
      impactCents,
      favorable,
      neutral,
      material,
      status: neutral ? "neutral" : favorable ? "favorable" : "unfavorable",
    };
  });

  const drivers = [...analyzedItems].sort(
    (a, b) =>
      Math.abs(b.impactCents) - Math.abs(a.impactCents) ||
      a.id.localeCompare(b.id),
  );

  const materialDeviations = drivers.filter((item) => item.material);

  const departmentsMap = new Map();

  for (const item of analyzedItems) {
    departmentsMap.set(
      item.department,
      (departmentsMap.get(item.department) || 0) + item.impactCents,
    );
  }

  const departments = [...departmentsMap.entries()]
    .map(([department, impactCents]) => ({
      department,
      impactCents,
    }))
    .sort(
      (a, b) =>
        Math.abs(b.impactCents) - Math.abs(a.impactCents) ||
        a.department.localeCompare(b.department),
    );

  const revenueItems = analyzedItems.filter((item) => item.type === "revenue");

  const expenseItems = analyzedItems.filter((item) => item.type === "expense");

  const sum = (collection, field) =>
    collection.reduce((total, item) => total + item[field], 0);

  const revenueBudgetCents = sum(revenueItems, "budgetCents");
  const revenueActualCents = sum(revenueItems, "actualCents");
  const expenseBudgetCents = sum(expenseItems, "budgetCents");
  const expenseActualCents = sum(expenseItems, "actualCents");

  const netBudgetCents = revenueBudgetCents - expenseBudgetCents;

  const netActualCents = revenueActualCents - expenseActualCents;

  const netVarianceCents = netActualCents - netBudgetCents;

  const summary = {
    revenueBudgetCents,
    revenueActualCents,
    expenseBudgetCents,
    expenseActualCents,
    netBudgetCents,
    netActualCents,
    netVarianceCents,
    favorableCount: analyzedItems.filter((item) => item.favorable).length,
    unfavorableCount: analyzedItems.filter(
      (item) => !item.favorable && !item.neutral,
    ).length,
    materialCount: materialDeviations.length,
  };

  return {
    items: analyzedItems,
    drivers,
    materialDeviations,
    departments,
    summary,
  };
}

function formatCurrency(cents) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(cents / 100);
}

function formatVariancePct(value) {
  if (value === null) return "N/A";
  return `${value > 0 ? "+" : ""}${value.toFixed(1)}%`;
}

function formatImpact(value) {
  const formatted = formatCurrency(Math.abs(value));
  return value > 0 ? `+${formatted}` : value < 0 ? `-${formatted}` : formatted;
}

const initialItems = MOCK_BUDGET_ITEMS.map((item) => ({
  ...item,
}));

const styles = {
  page: {
    minHeight: "100vh",
    background: "#f4f6fa",
    color: "#172033",
    padding: "32px 20px",
    fontFamily: "Inter, Arial, sans-serif",
  },
  container: {
    maxWidth: 1200,
    margin: "0 auto",
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 16,
    flexWrap: "wrap",
    marginBottom: 24,
  },
  heading: {
    margin: 0,
    fontSize: 28,
    fontWeight: 750,
  },
  subtitle: {
    margin: "8px 0 0",
    color: "#64748b",
    fontSize: 14,
  },
  panel: {
    background: "#ffffff",
    border: "1px solid #e2e8f0",
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: 700,
    margin: "0 0 16px",
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
    gap: 14,
  },
  metric: {
    border: "1px solid #e2e8f0",
    borderRadius: 10,
    padding: 16,
    minWidth: 0,
  },
  metricLabel: {
    color: "#64748b",
    fontSize: 12,
    marginBottom: 8,
  },
  metricValue: {
    fontSize: 21,
    fontWeight: 750,
    overflowWrap: "anywhere",
  },
  controls: {
    display: "flex",
    flexWrap: "wrap",
    gap: 12,
    alignItems: "end",
    marginBottom: 18,
  },
  field: {
    display: "flex",
    flexDirection: "column",
    gap: 6,
    minWidth: 150,
    flex: 1,
  },
  label: {
    fontSize: 12,
    color: "#475569",
    fontWeight: 650,
  },
  input: {
    width: "100%",
    boxSizing: "border-box",
    border: "1px solid #cbd5e1",
    borderRadius: 7,
    padding: "9px 10px",
    background: "#fff",
    color: "#172033",
    fontSize: 14,
  },
  button: {
    border: "1px solid #cbd5e1",
    borderRadius: 7,
    padding: "9px 13px",
    background: "#172033",
    color: "#fff",
    cursor: "pointer",
    fontWeight: 650,
  },
  tableWrap: {
    overflowX: "auto",
  },
  table: {
    borderCollapse: "collapse",
    width: "100%",
    minWidth: 760,
    fontSize: 13,
  },
  th: {
    padding: "11px 10px",
    textAlign: "left",
    background: "#f8fafc",
    color: "#64748b",
    borderBottom: "1px solid #e2e8f0",
    whiteSpace: "nowrap",
  },
  td: {
    padding: "12px 10px",
    borderBottom: "1px solid #edf0f5",
    verticalAlign: "middle",
  },
  badge: {
    display: "inline-block",
    borderRadius: 20,
    padding: "4px 8px",
    fontSize: 11,
    fontWeight: 700,
    textTransform: "capitalize",
  },
  annotation: {
    display: "flex",
    gap: 6,
    minWidth: 220,
  },
  smallButton: {
    border: 0,
    borderRadius: 6,
    padding: "7px 9px",
    background: "#e2e8f0",
    color: "#172033",
    cursor: "pointer",
    whiteSpace: "nowrap",
  },
  muted: {
    color: "#64748b",
    fontSize: 13,
  },
  list: {
    display: "grid",
    gap: 10,
  },
  driver: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
    padding: "12px 0",
    borderBottom: "1px solid #edf0f5",
  },
};

function StatusBadge({ item }) {
  const colors = item.favorable
    ? { background: "#dcfce7", color: "#166534" }
    : item.neutral
      ? { background: "#e2e8f0", color: "#475569" }
      : { background: "#fee2e2", color: "#991b1b" };

  return <span style={{ ...styles.badge, ...colors }}>{item.status}</span>;
}

function Metric({ label, value, testId, emphasis }) {
  return (
    <div style={styles.metric}>
      <div style={styles.metricLabel}>{label}</div>
      <div
        data-testid={testId}
        style={{
          ...styles.metricValue,
          color: emphasis || "#172033",
        }}
      >
        {value}
      </div>
    </div>
  );
}

export function App() {
  const [items, setItems] = useState(initialItems);
  const [materialityPct, setMaterialityPct] = useState(10);
  const [search, setSearch] = useState("");
  const [department, setDepartment] = useState("all");
  const [type, setType] = useState("all");
  const [annotationDrafts, setAnnotationDrafts] = useState({});
  const [annotations, setAnnotations] = useState({});

  const analysis = useMemo(
    () => analyzeBudgetVariance(items, materialityPct),
    [items, materialityPct],
  );

  const departments = useMemo(
    () => [...new Set(items.map((item) => item.department))].sort(),
    [items],
  );

  const visibleItems = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return analysis.items.filter((item) => {
      const matchesSearch =
        !normalizedSearch || item.name.toLowerCase().includes(normalizedSearch);

      const matchesDepartment =
        department === "all" || item.department === department;

      const matchesType = type === "all" || item.type === type;

      return matchesSearch && matchesDepartment && matchesType;
    });
  }, [analysis.items, search, department, type]);

  const saveAnnotation = (id) => {
    const value = (annotationDrafts[id] || "").trim();

    setAnnotations((current) => {
      const next = { ...current };

      if (value) {
        next[id] = value;
      } else {
        delete next[id];
      }

      return next;
    });
  };

  const resetInvestigation = () => {
    setItems(initialItems.map((item) => ({ ...item })));
    setMaterialityPct(10);
    setSearch("");
    setDepartment("all");
    setType("all");
    setAnnotationDrafts({});
    setAnnotations({});
  };

  const { summary } = analysis;

  return (
    <main style={styles.page}>
      <div style={styles.container} data-testid="budget-variance-investigator">
        <header style={styles.header}>
          <div>
            <h1 style={styles.heading}>Budget Variance Investigation</h1>
            <p style={styles.subtitle}>
              Review financial performance, investigate deviations, and document
              material variances.
            </p>
          </div>

          <button
            type="button"
            style={styles.button}
            data-testid="reset-investigation"
            onClick={resetInvestigation}
          >
            Reset investigation
          </button>
        </header>

        <section style={styles.panel} data-testid="variance-summary">
          <h2 style={styles.sectionTitle}>Financial summary</h2>

          <div style={styles.grid}>
            <Metric
              label="Revenue budget"
              value={formatCurrency(summary.revenueBudgetCents)}
              testId="revenue-budget"
            />
            <Metric
              label="Revenue actual"
              value={formatCurrency(summary.revenueActualCents)}
              testId="revenue-actual"
            />
            <Metric
              label="Expense budget"
              value={formatCurrency(summary.expenseBudgetCents)}
              testId="expense-budget"
            />
            <Metric
              label="Expense actual"
              value={formatCurrency(summary.expenseActualCents)}
              testId="expense-actual"
            />
            <Metric
              label="Net budget"
              value={formatCurrency(summary.netBudgetCents)}
              testId="net-budget"
            />
            <Metric
              label="Net actual"
              value={formatCurrency(summary.netActualCents)}
              testId="net-actual"
            />
            <Metric
              label="Net variance"
              value={formatImpact(summary.netVarianceCents)}
              testId="net-variance"
              emphasis={summary.netVarianceCents >= 0 ? "#15803d" : "#b91c1c"}
            />
          </div>

          <p style={{ ...styles.muted, marginBottom: 0 }}>
            {summary.favorableCount} favorable · {summary.unfavorableCount}{" "}
            unfavorable · {summary.materialCount} material deviations
          </p>
        </section>

        <section style={styles.panel}>
          <h2 style={styles.sectionTitle}>Investigation filters</h2>

          <div style={styles.controls}>
            <label style={styles.field}>
              <span style={styles.label}>Materiality threshold (%)</span>
              <input
                style={styles.input}
                type="number"
                min="0"
                step="0.5"
                value={materialityPct}
                data-testid="materiality-threshold"
                onChange={(event) => {
                  const value = Number(event.target.value);
                  if (event.target.value !== "" && value >= 0) {
                    setMaterialityPct(value);
                  }
                }}
              />
            </label>

            <label style={styles.field}>
              <span style={styles.label}>Search line items</span>
              <input
                style={styles.input}
                type="search"
                placeholder="Search by name"
                value={search}
                data-testid="line-item-search"
                onChange={(event) => setSearch(event.target.value)}
              />
            </label>

            <label style={styles.field}>
              <span style={styles.label}>Department</span>
              <select
                style={styles.input}
                value={department}
                data-testid="department-filter"
                onChange={(event) => setDepartment(event.target.value)}
              >
                <option value="all">All departments</option>
                {departments.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </label>

            <label style={styles.field}>
              <span style={styles.label}>Financial type</span>
              <select
                style={styles.input}
                value={type}
                data-testid="type-filter"
                onChange={(event) => setType(event.target.value)}
              >
                <option value="all">All types</option>
                <option value="revenue">Revenue</option>
                <option value="expense">Expense</option>
              </select>
            </label>
          </div>
        </section>

        <section style={styles.panel} data-testid="variance-drivers">
          <h2 style={styles.sectionTitle}>Variance drivers</h2>
          <p style={styles.muted}>
            Ranked by absolute financial impact. Positive values are favorable;
            negative values are unfavorable.
          </p>

          <div style={styles.list}>
            {analysis.drivers.map((item) => (
              <div
                key={item.id}
                style={styles.driver}
                data-testid={`driver-row-${item.id}`}
              >
                <div>
                  <strong>{item.name}</strong>
                  <div style={styles.muted}>
                    {item.department} · {item.type}
                  </div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <strong
                    style={{
                      color: item.favorable
                        ? "#15803d"
                        : item.neutral
                          ? "#64748b"
                          : "#b91c1c",
                    }}
                  >
                    {formatImpact(item.impactCents)}
                  </strong>
                  <div style={styles.muted}>
                    {formatVariancePct(item.variancePct)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section style={styles.panel} data-testid="material-deviations">
          <h2 style={styles.sectionTitle}>Material deviations</h2>
          <p style={styles.muted}>
            Items meeting the current {materialityPct}% materiality threshold.
          </p>

          {analysis.materialDeviations.length === 0 ? (
            <p style={styles.muted}>No material deviations identified.</p>
          ) : (
            <div style={styles.list}>
              {analysis.materialDeviations.map((item) => (
                <div
                  key={item.id}
                  style={styles.driver}
                  data-testid={`material-row-${item.id}`}
                >
                  <div>
                    <strong>{item.name}</strong>
                    <div style={styles.muted}>{item.department}</div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <StatusBadge item={item} />
                    <div style={styles.muted}>
                      {formatVariancePct(item.variancePct)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section style={styles.panel}>
          <h2 style={styles.sectionTitle}>Line-item investigation</h2>

          {visibleItems.length === 0 ? (
            <p style={styles.muted} data-testid="empty-line-items">
              No line items match the current filters.
            </p>
          ) : (
            <div style={styles.tableWrap}>
              <table style={styles.table} data-testid="line-item-table">
                <thead>
                  <tr>
                    <th style={styles.th}>Line item</th>
                    <th style={styles.th}>Type</th>
                    <th style={styles.th}>Budget</th>
                    <th style={styles.th}>Actual</th>
                    <th style={styles.th}>Variance</th>
                    <th style={styles.th}>Variance %</th>
                    <th style={styles.th}>Status</th>
                    <th style={styles.th}>Investigation note</th>
                  </tr>
                </thead>

                <tbody>
                  {visibleItems.map((item) => (
                    <tr key={item.id} data-testid={`line-item-row-${item.id}`}>
                      <td style={styles.td}>
                        <strong>{item.name}</strong>
                        <div style={styles.muted}>{item.department}</div>
                      </td>
                      <td style={styles.td}>{item.type}</td>
                      <td style={styles.td}>
                        {formatCurrency(item.budgetCents)}
                      </td>
                      <td style={styles.td}>
                        {formatCurrency(item.actualCents)}
                      </td>
                      <td style={styles.td}>
                        {formatImpact(item.impactCents)}
                      </td>
                      <td style={styles.td}>
                        {formatVariancePct(item.variancePct)}
                      </td>
                      <td style={styles.td}>
                        <StatusBadge item={item} />
                        {item.material && (
                          <div style={{ ...styles.muted, marginTop: 4 }}>
                            Material
                          </div>
                        )}
                      </td>
                      <td style={styles.td}>
                        <div style={styles.annotation}>
                          <input
                            style={{
                              ...styles.input,
                              minWidth: 130,
                            }}
                            aria-label={`Investigation note for ${item.name}`}
                            placeholder="Add investigation note"
                            value={annotationDrafts[item.id] ?? ""}
                            data-testid={`annotation-input-${item.id}`}
                            onChange={(event) =>
                              setAnnotationDrafts((current) => ({
                                ...current,
                                [item.id]: event.target.value,
                              }))
                            }
                          />
                          <button
                            type="button"
                            style={styles.smallButton}
                            data-testid={`save-annotation-${item.id}`}
                            onClick={() => saveAnnotation(item.id)}
                          >
                            Save
                          </button>
                        </div>

                        {annotations[item.id] && (
                          <p
                            style={{
                              ...styles.muted,
                              margin: "7px 0 0",
                            }}
                            data-testid={`saved-annotation-${item.id}`}
                          >
                            {annotations[item.id]}
                          </p>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
