import React, { useMemo, useState } from "react";

const COLUMNS = [
  { key: "region", label: "Region", letter: "A", numeric: false },
  { key: "product", label: "Product", letter: "B", numeric: false },
  { key: "q1", label: "Q1", letter: "C", numeric: true },
  { key: "q2", label: "Q2", letter: "D", numeric: true },
  { key: "total", label: "Total", letter: "E", numeric: true },
];

const INITIAL_ROWS = [
  { id: 1, region: "North", product: "Widget", q1: 120, q2: 90, total: 210 },
  { id: 2, region: "South", product: "Gadget", q1: 75, q2: 110, total: 185 },
  { id: 3, region: "East", product: "Widget", q1: 160, q2: 140, total: 300 },
  { id: 4, region: "West", product: "Gadget", q1: 60, q2: 80, total: 140 },
  { id: 5, region: "North", product: "Gadget", q1: 95, q2: 125, total: 220 },
  { id: 6, region: "South", product: "Widget", q1: 135, q2: 105, total: 240 },
];

const OPERATORS = [
  { value: "gt", label: "Greater than", symbol: ">" },
  { value: "gte", label: "Greater than or equal", symbol: ">=" },
  { value: "lt", label: "Less than", symbol: "<" },
  { value: "lte", label: "Less than or equal", symbol: "<=" },
  { value: "eq", label: "Equal to", symbol: "=" },
  { value: "neq", label: "Not equal to", symbol: "!=" },
];

const INITIAL_FORM = {
  name: "",
  target: "total",
  conditionType: "value",
  operator: "gt",
  value: "200",
  formula: "=C2>D2",
  background: "#FEF3C7",
  color: "#92400E",
  bold: false,
};

const styles = {
  page: {
    minHeight: "100vh",
    background: "#F5F7FB",
    color: "#172033",
    padding: "32px 20px",
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif",
  },
  container: { maxWidth: 1120, margin: "0 auto" },
  heading: { margin: "0 0 8px", fontSize: 28, fontWeight: 750 },
  subtitle: { margin: "0 0 24px", color: "#64748B", lineHeight: 1.5 },
  panel: {
    background: "#FFFFFF",
    border: "1px solid #E2E8F0",
    borderRadius: 12,
    padding: 20,
    marginBottom: 18,
    boxShadow: "0 2px 8px rgba(15, 23, 42, 0.035)",
  },
  panelTitle: { margin: "0 0 16px", fontSize: 16, fontWeight: 700 },
  grid: {
    display: "grid",
    gap: 14,
    gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
  },
  field: { display: "flex", flexDirection: "column", gap: 6, minWidth: 0 },
  label: { fontSize: 12, color: "#475569", fontWeight: 650 },
  input: {
    boxSizing: "border-box",
    width: "100%",
    minHeight: 38,
    border: "1px solid #CBD5E1",
    borderRadius: 7,
    padding: "8px 10px",
    background: "#FFFFFF",
    color: "#172033",
    fontSize: 14,
  },
  button: {
    border: "1px solid #CBD5E1",
    borderRadius: 7,
    background: "#FFFFFF",
    color: "#334155",
    padding: "8px 12px",
    cursor: "pointer",
    fontSize: 13,
    fontWeight: 650,
  },
  primaryButton: {
    border: "1px solid #2563EB",
    borderRadius: 7,
    background: "#2563EB",
    color: "#FFFFFF",
    padding: "9px 14px",
    cursor: "pointer",
    fontSize: 13,
    fontWeight: 700,
  },
  tableWrap: {
    overflowX: "auto",
    border: "1px solid #E2E8F0",
    borderRadius: 8,
  },
  table: { width: "100%", borderCollapse: "collapse", minWidth: 650 },
  th: {
    padding: "11px 13px",
    background: "#F8FAFC",
    color: "#475569",
    borderBottom: "1px solid #E2E8F0",
    textAlign: "left",
    fontSize: 12,
    fontWeight: 700,
  },
  td: {
    padding: "11px 13px",
    borderBottom: "1px solid #EDF1F5",
    fontSize: 13,
    whiteSpace: "nowrap",
  },
  muted: { color: "#64748B", fontSize: 12 },
  ruleCard: {
    border: "1px solid #E2E8F0",
    borderRadius: 9,
    padding: 12,
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    flexWrap: "wrap",
  },
};

function compareValues(left, operator, right) {
  switch (operator) {
    case "gt":
      return left > right;
    case "gte":
      return left >= right;
    case "lt":
      return left < right;
    case "lte":
      return left <= right;
    case "eq":
      return left === right;
    case "neq":
      return left !== right;
    default:
      return false;
  }
}

function getCellValue(row, columnKey) {
  return row[columnKey];
}

function resolveFormulaOperand(token, row, rowIndex) {
  const cellMatch = token.match(/^([A-E])(\d+)$/i);

  if (cellMatch) {
    const columnIndex = cellMatch[1].toUpperCase().charCodeAt(0) - 65;
    const referencedRow = Number(cellMatch[2]);
    const relativeIndex = referencedRow - 2 + rowIndex;

    if (
      columnIndex < 0 ||
      columnIndex >= COLUMNS.length ||
      relativeIndex < 0 ||
      relativeIndex >= INITIAL_ROWS.length
    ) {
      return null;
    }

    const column = COLUMNS[columnIndex];
    const value = row[column.key];

    return typeof value === "number" ? value : null;
  }

  if (/^-?\d+(?:\.\d+)?$/.test(token)) {
    return Number(token);
  }

  return null;
}

function evaluateFormula(formula, row, rowIndex) {
  const expression = formula.trim().replace(/^=/, "").trim();
  const match = expression.match(
    /^([A-E]\d+|-?\d+(?:\.\d+)?)\s*(>=|<=|<>|!=|=|>|<)\s*([A-E]\d+|-?\d+(?:\.\d+)?)$/i,
  );

  if (!match) {
    return { valid: false, matches: false };
  }

  const left = resolveFormulaOperand(match[1], row, rowIndex);
  const right = resolveFormulaOperand(match[3], row, rowIndex);

  if (left === null || right === null) {
    return { valid: false, matches: false };
  }

  const operator = match[2];

  const matches = {
    ">": left > right,
    ">=": left >= right,
    "<": left < right,
    "<=": left <= right,
    "=": left === right,
    "<>": left !== right,
    "!=": left !== right,
  }[operator];

  return { valid: true, matches };
}

function evaluateRule(rule, row, rowIndex) {
  if (!rule.enabled || row[rule.target] === undefined) {
    return { valid: true, matches: false };
  }

  if (rule.conditionType === "formula") {
    return evaluateFormula(rule.formula, row, rowIndex);
  }

  const cellValue = getCellValue(row, rule.target);
  const comparisonValue = Number(rule.value);

  if (typeof cellValue !== "number" || !Number.isFinite(comparisonValue)) {
    return { valid: true, matches: false };
  }

  return {
    valid: true,
    matches: compareValues(cellValue, rule.operator, comparisonValue),
  };
}

function getRuleDescription(rule) {
  if (rule.conditionType === "formula") {
    return `Formula ${rule.formula}`;
  }

  const operator = OPERATORS.find((item) => item.value === rule.operator);
  return `${operator?.symbol ?? rule.operator} ${rule.value}`;
}

function SelectField({ label, value, onChange, options, testId }) {
  return (
    <label style={styles.field}>
      <span style={styles.label}>{label}</span>
      <select
        aria-label={label}
        data-testid={testId}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        style={styles.input}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function App() {
  const [form, setForm] = useState(INITIAL_FORM);
  const [rules, setRules] = useState([]);
  const [previewEnabled, setPreviewEnabled] = useState(true);
  const [appliedRules, setAppliedRules] = useState([]);
  const [formulaError, setFormulaError] = useState("");

  const updateForm = (key, value) => {
    setForm((current) => ({ ...current, [key]: value }));
    if (key === "formula") setFormulaError("");
  };

  const addRule = (event) => {
    event.preventDefault();

    if (!form.name.trim()) return;

    if (form.conditionType === "formula") {
      const sample = evaluateFormula(form.formula, INITIAL_ROWS[0], 0);
      if (!sample.valid) {
        setFormulaError("Enter a valid comparison formula, such as =C2>D2.");
        return;
      }
    }

    const newRule = {
      ...form,
      id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      name: form.name.trim(),
      enabled: true,
    };

    setRules((current) => {
      const next = [...current, newRule];
      if (previewEnabled) setAppliedRules(next);
      return next;
    });
    setForm(INITIAL_FORM);
    setFormulaError("");
  };

  const updateRule = (id, changes) => {
    setRules((current) => {
      const next = current.map((rule) =>
        rule.id === id ? { ...rule, ...changes } : rule,
      );
      if (previewEnabled) setAppliedRules(next);
      return next;
    });
  };

  const deleteRule = (id) => {
    setRules((current) => {
      const next = current.filter((rule) => rule.id !== id);
      if (previewEnabled) setAppliedRules(next);
      return next;
    });
  };

  const moveRule = (index, direction) => {
    setRules((current) => {
      const targetIndex = index + direction;
      if (targetIndex < 0 || targetIndex >= current.length) return current;

      const next = [...current];
      [next[index], next[targetIndex]] = [next[targetIndex], next[index]];
      if (previewEnabled) setAppliedRules(next);
      return next;
    });
  };

  const togglePreview = (checked) => {
    setPreviewEnabled(checked);
    if (checked) setAppliedRules(rules);
  };

  const preview = useMemo(() => {
    const activeRules = previewEnabled ? rules : appliedRules;

    return INITIAL_ROWS.map((row, rowIndex) => {
      const formatted = {};

      COLUMNS.forEach((column) => {
        for (const rule of activeRules) {
          if (rule.target !== column.key) continue;

          const result = evaluateRule(rule, row, rowIndex);
          if (result.matches) {
            formatted[column.key] = {
              backgroundColor: rule.background,
              color: rule.color,
              fontWeight: rule.bold ? 750 : 500,
              ruleName: rule.name,
            };
            break;
          }
        }
      });

      return formatted;
    });
  }, [rules, appliedRules, previewEnabled]);

  const formulaPreview = useMemo(() => {
    if (form.conditionType !== "formula" || !form.formula.trim()) return true;
    return evaluateFormula(form.formula, INITIAL_ROWS[0], 0).valid;
  }, [form.conditionType, form.formula]);

  return (
    <main style={styles.page}>
      <div style={styles.container}>
        <header>
          <h1 style={styles.heading}>Conditional Formatting</h1>
          <p style={styles.subtitle}>
            Create formatting rules, control their priority, and preview changes
            directly in the spreadsheet.
          </p>
        </header>

        <section style={styles.panel} aria-labelledby="sheet-title">
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
              flexWrap: "wrap",
            }}
          >
            <div>
              <h2 id="sheet-title" style={styles.panelTitle}>
                Sales worksheet
              </h2>
              <p style={styles.muted}>6 records · 5 columns</p>
            </div>
            <label
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                fontSize: 13,
                fontWeight: 650,
              }}
            >
              <input
                type="checkbox"
                data-testid="live-preview"
                checked={previewEnabled}
                onChange={(event) => togglePreview(event.target.checked)}
              />
              Live preview
            </label>
          </div>

          <div style={styles.tableWrap}>
            <table data-testid="spreadsheet-grid" style={styles.table}>
              <thead>
                <tr>
                  <th style={{ ...styles.th, width: 48 }}>#</th>
                  {COLUMNS.map((column) => (
                    <th key={column.key} style={styles.th}>
                      {column.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {INITIAL_ROWS.map((row, rowIndex) => (
                  <tr data-testid="spreadsheet-row" key={row.id}>
                    <td style={{ ...styles.td, color: "#94A3B8" }}>
                      {rowIndex + 2}
                    </td>
                    {COLUMNS.map((column) => {
                      const cellStyle = preview[rowIndex]?.[column.key];
                      return (
                        <td
                          key={column.key}
                          data-testid="spreadsheet-cell"
                          data-column={column.key}
                          data-row={rowIndex + 2}
                          title={
                            cellStyle?.ruleName
                              ? `Matched: ${cellStyle.ruleName}`
                              : undefined
                          }
                          style={{
                            ...styles.td,
                            ...(cellStyle
                              ? {
                                  backgroundColor: cellStyle.backgroundColor,
                                  color: cellStyle.color,
                                  fontWeight: cellStyle.fontWeight,
                                }
                              : {}),
                          }}
                        >
                          {row[column.key]}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section style={styles.panel} data-testid="rule-editor">
          <h2 style={styles.panelTitle}>Create formatting rule</h2>
          <form onSubmit={addRule}>
            <div style={styles.grid}>
              <label style={styles.field}>
                <span style={styles.label}>Rule name</span>
                <input
                  aria-label="Rule name"
                  data-testid="rule-name"
                  style={styles.input}
                  value={form.name}
                  onChange={(event) => updateForm("name", event.target.value)}
                  placeholder="e.g. High sales"
                />
              </label>

              <SelectField
                label="Target column"
                testId="target-column"
                value={form.target}
                onChange={(value) => updateForm("target", value)}
                options={COLUMNS.map((column) => ({
                  value: column.key,
                  label: column.label,
                }))}
              />

              <SelectField
                label="Condition type"
                testId="condition-type"
                value={form.conditionType}
                onChange={(value) => {
                  updateForm("conditionType", value);
                  setFormulaError("");
                }}
                options={[
                  { value: "value", label: "Cell value" },
                  { value: "formula", label: "Formula" },
                ]}
              />

              {form.conditionType === "value" ? (
                <>
                  <SelectField
                    label="Comparison operator"
                    testId="comparison-operator"
                    value={form.operator}
                    onChange={(value) => updateForm("operator", value)}
                    options={OPERATORS}
                  />
                  <label style={styles.field}>
                    <span style={styles.label}>Comparison value</span>
                    <input
                      aria-label="Comparison value"
                      data-testid="comparison-value"
                      type="number"
                      style={styles.input}
                      value={form.value}
                      onChange={(event) =>
                        updateForm("value", event.target.value)
                      }
                    />
                  </label>
                </>
              ) : (
                <label style={{ ...styles.field, gridColumn: "1 / -1" }}>
                  <span style={styles.label}>Formula</span>
                  <input
                    aria-label="Formula"
                    data-testid="formula-input"
                    style={styles.input}
                    value={form.formula}
                    onChange={(event) =>
                      updateForm("formula", event.target.value)
                    }
                    placeholder="=C2>D2"
                    aria-invalid={!formulaPreview}
                  />
                  <span style={styles.muted}>
                    {"Example: =C2>D2 compares Q1 and Q2 on each row."}
                  </span>
                  {formulaError && (
                    <span
                      role="alert"
                      data-testid="formula-error"
                      style={{ color: "#B91C1C", fontSize: 12 }}
                    >
                      {formulaError}
                    </span>
                  )}
                </label>
              )}
            </div>

            <div style={{ ...styles.grid, marginTop: 16 }}>
              <label style={styles.field}>
                <span style={styles.label}>Background color</span>
                <input
                  aria-label="Background color"
                  data-testid="background-color"
                  type="color"
                  style={{ ...styles.input, padding: 4 }}
                  value={form.background}
                  onChange={(event) =>
                    updateForm("background", event.target.value)
                  }
                />
              </label>
              <label style={styles.field}>
                <span style={styles.label}>Text color</span>
                <input
                  aria-label="Text color"
                  data-testid="text-color"
                  type="color"
                  style={{ ...styles.input, padding: 4 }}
                  value={form.color}
                  onChange={(event) => updateForm("color", event.target.value)}
                />
              </label>
              <label
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  paddingTop: 20,
                  fontSize: 13,
                }}
              >
                <input
                  type="checkbox"
                  data-testid="bold-format"
                  checked={form.bold}
                  onChange={(event) => updateForm("bold", event.target.checked)}
                />
                Bold text
              </label>
            </div>

            <div style={{ marginTop: 18 }}>
              <button
                type="submit"
                data-testid="add-rule"
                style={styles.primaryButton}
                disabled={!form.name.trim()}
              >
                Add rule
              </button>
            </div>
          </form>
        </section>

        <section style={styles.panel}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 12,
              flexWrap: "wrap",
            }}
          >
            <div>
              <h2 style={styles.panelTitle}>Formatting rules</h2>
              <p style={styles.muted}>
                Rules are evaluated from top to bottom. The first matching
                enabled rule wins.
              </p>
            </div>
            <span style={{ fontSize: 12, color: "#64748B" }}>
              {rules.length} {rules.length === 1 ? "rule" : "rules"}
            </span>
          </div>

          <div
            data-testid="rule-list"
            style={{ display: "flex", flexDirection: "column", gap: 9 }}
          >
            {rules.length === 0 ? (
              <p style={{ ...styles.muted, padding: "12px 0" }}>
                No rules yet. Create a rule to format matching cells.
              </p>
            ) : (
              rules.map((rule, index) => (
                <div
                  data-testid="formatting-rule"
                  key={rule.id}
                  style={styles.ruleCard}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 10,
                      minWidth: 190,
                    }}
                  >
                    <span
                      style={{
                        width: 27,
                        height: 27,
                        borderRadius: 7,
                        display: "grid",
                        placeItems: "center",
                        background: "#EFF6FF",
                        color: "#1D4ED8",
                        fontSize: 12,
                        fontWeight: 750,
                      }}
                    >
                      {index + 1}
                    </span>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 700 }}>
                        {rule.name}
                      </div>
                      <div style={styles.muted}>
                        {
                          COLUMNS.find((column) => column.key === rule.target)
                            ?.label
                        }{" "}
                        · {getRuleDescription(rule)}
                      </div>
                    </div>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                      flexWrap: "wrap",
                    }}
                  >
                    <span
                      aria-label="Rule style preview"
                      style={{
                        display: "inline-block",
                        width: 22,
                        height: 22,
                        borderRadius: 5,
                        border: "1px solid #CBD5E1",
                        background: rule.background,
                      }}
                    />
                    <label
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 5,
                        fontSize: 12,
                      }}
                    >
                      <input
                        type="checkbox"
                        data-testid="rule-enabled"
                        checked={rule.enabled}
                        onChange={(event) =>
                          updateRule(rule.id, { enabled: event.target.checked })
                        }
                      />
                      Enabled
                    </label>
                    <button
                      type="button"
                      data-testid="move-rule-up"
                      aria-label={`Move ${rule.name} up`}
                      style={styles.button}
                      disabled={index === 0}
                      onClick={() => moveRule(index, -1)}
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      data-testid="move-rule-down"
                      aria-label={`Move ${rule.name} down`}
                      style={styles.button}
                      disabled={index === rules.length - 1}
                      onClick={() => moveRule(index, 1)}
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      data-testid="delete-rule"
                      aria-label={`Delete ${rule.name}`}
                      style={{ ...styles.button, color: "#B91C1C" }}
                      onClick={() => deleteRule(rule.id)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
