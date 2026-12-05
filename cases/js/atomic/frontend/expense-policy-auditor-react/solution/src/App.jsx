import { useMemo, useState } from "react";

const INITIAL_EXPENSES = [
  {
    id: "EXP-1042",
    employee: "Mia Chen",
    merchant: "Northstar Cafe",
    category: "Meals",
    amount: 86.5,
    date: "2026-11-28",
    receipt: true,
    purpose: "Client planning lunch",
    status: "Not Evaluated",
    evaluation: null,
  },
  {
    id: "EXP-1043",
    employee: "Arjun Patel",
    merchant: "CityCab",
    category: "Travel",
    amount: 640,
    date: "2026-11-27",
    receipt: true,
    purpose: "Airport transfer",
    status: "Not Evaluated",
    evaluation: null,
  },
  {
    id: "EXP-1044",
    employee: "Sofia Reyes",
    merchant: "CloudNote",
    category: "Software",
    amount: 129,
    date: "2026-11-26",
    receipt: false,
    purpose: "Team productivity subscription",
    status: "Not Evaluated",
    evaluation: null,
  },
  {
    id: "EXP-1045",
    employee: "Noah Brooks",
    merchant: "Skyline Lounge",
    category: "Alcohol",
    amount: 72,
    date: "2026-11-25",
    receipt: true,
    purpose: "Team gathering",
    status: "Not Evaluated",
    evaluation: null,
  },
  {
    id: "EXP-1046",
    employee: "Emma Wilson",
    merchant: "Office Depot",
    category: "Office Supplies",
    amount: 48.2,
    date: "2026-11-24",
    receipt: true,
    purpose: "Desk supplies",
    status: "Not Evaluated",
    evaluation: null,
  },
];

const INITIAL_POLICY = {
  categoryLimits: {
    Meals: 75,
    Travel: 500,
    Software: 150,
    Entertainment: 100,
    "Office Supplies": 200,
  },
  restrictedCategories: ["Alcohol", "Gambling"],
  receiptThreshold: 25,
};

const INITIAL_EXCEPTIONS = [
  {
    id: "EXC-001",
    category: "Meals",
    merchant: "Northstar Cafe",
    maxAmount: 100,
    reason: "Approved client meeting venue",
    active: true,
  },
];

const categories = Object.keys(INITIAL_POLICY.categoryLimits);

const money = (value) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(Number(value) || 0);

const styles = {
  page: {
    minHeight: "100vh",
    background: "#f4f6fa",
    color: "#172033",
    padding: "28px",
    fontFamily: "Inter, Arial, sans-serif",
  },
  container: { maxWidth: 1440, margin: "0 auto" },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 16,
    marginBottom: 24,
  },
  title: { margin: 0, fontSize: 28, fontWeight: 800 },
  muted: { color: "#687386", fontSize: 13 },
  button: {
    border: 0,
    borderRadius: 8,
    padding: "10px 14px",
    background: "#243b67",
    color: "#fff",
    cursor: "pointer",
    fontWeight: 700,
  },
  secondary: {
    border: "1px solid #d7deea",
    borderRadius: 8,
    padding: "9px 12px",
    background: "#fff",
    color: "#26344d",
    cursor: "pointer",
    fontWeight: 600,
  },
  danger: {
    border: "1px solid #f0c4c4",
    borderRadius: 8,
    padding: "8px 11px",
    background: "#fff5f5",
    color: "#a32929",
    cursor: "pointer",
    fontWeight: 600,
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
    gap: 14,
    marginBottom: 20,
  },
  card: {
    background: "#fff",
    border: "1px solid #e4e9f1",
    borderRadius: 12,
    padding: 18,
    boxShadow: "0 2px 8px rgba(25, 42, 70, 0.04)",
  },
  sectionTitle: { margin: "0 0 14px", fontSize: 17 },
  panelGrid: {
    display: "grid",
    gridTemplateColumns: "minmax(0, 1.5fr) minmax(300px, 1fr)",
    gap: 18,
    alignItems: "start",
  },
  tableWrap: { overflowX: "auto" },
  table: {
    width: "100%",
    borderCollapse: "collapse",
    fontSize: 13,
    minWidth: 680,
  },
  th: {
    textAlign: "left",
    color: "#687386",
    fontSize: 11,
    textTransform: "uppercase",
    letterSpacing: ".05em",
    padding: "11px 9px",
    borderBottom: "1px solid #e8edf4",
  },
  td: {
    padding: "13px 9px",
    borderBottom: "1px solid #edf0f5",
    verticalAlign: "middle",
  },
  field: {
    display: "grid",
    gap: 6,
    marginBottom: 13,
    fontSize: 13,
    fontWeight: 600,
  },
  input: {
    width: "100%",
    boxSizing: "border-box",
    border: "1px solid #d7deea",
    borderRadius: 7,
    padding: "9px 10px",
    font: "inherit",
    background: "#fff",
  },
  badge: {
    display: "inline-block",
    borderRadius: 20,
    padding: "5px 9px",
    fontSize: 11,
    fontWeight: 700,
    whiteSpace: "nowrap",
  },
  divider: { border: 0, borderTop: "1px solid #edf0f5", margin: "16px 0" },
  row: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
    flexWrap: "wrap",
  },
};

function StatusBadge({ status }) {
  const palette = {
    "Not Evaluated": ["#eef1f6", "#536176"],
    Compliant: ["#e3f7ed", "#167447"],
    "Needs Review": ["#fff2d8", "#93600c"],
    "Policy Violation": ["#ffe7e7", "#a32929"],
  };
  const [background, color] = palette[status] || palette["Not Evaluated"];

  return <span style={{ ...styles.badge, background, color }}>{status}</span>;
}

function makeAuditEntry(action, description) {
  return {
    id: `${Date.now()}-${Math.random()}`,
    action,
    description,
    timestamp: new Date().toLocaleString(),
  };
}

function evaluateExpense(expense, policy, exceptions) {
  const violations = [];
  let exceptionApplied = null;

  if (policy.restrictedCategories.includes(expense.category)) {
    violations.push({
      code: "RESTRICTED_CATEGORY",
      title: "Restricted Category",
      message: `${expense.category} is not an eligible expense category.`,
    });
  }

  const categoryLimit = policy.categoryLimits[expense.category];

  if (typeof categoryLimit === "number" && expense.amount > categoryLimit) {
    const matchingException = exceptions.find(
      (rule) =>
        rule.active &&
        rule.category === expense.category &&
        rule.merchant.trim().toLowerCase() ===
          expense.merchant.trim().toLowerCase() &&
        expense.amount <= rule.maxAmount,
    );

    if (matchingException) {
      exceptionApplied = matchingException;
    } else {
      violations.push({
        code: "CATEGORY_LIMIT",
        title: "Category Limit Exceeded",
        message: `${money(expense.amount)} exceeds the ${expense.category} limit of ${money(categoryLimit)}.`,
      });
    }
  }

  if (expense.amount >= policy.receiptThreshold && !expense.receipt) {
    violations.push({
      code: "MISSING_RECEIPT",
      title: "Receipt Required",
      message: `A receipt is required for expenses of ${money(policy.receiptThreshold)} or more.`,
    });
  }

  let status = "Compliant";

  if (violations.length > 0) {
    status = "Policy Violation";
  } else if (exceptionApplied) {
    status = "Needs Review";
  }

  return {
    status,
    violations,
    exceptionApplied: exceptionApplied ? exceptionApplied.id : null,
    evaluatedAt: new Date().toISOString(),
  };
}

export function App() {
  const [expenses, setExpenses] = useState(INITIAL_EXPENSES);
  const [policy, setPolicy] = useState(INITIAL_POLICY);
  const [exceptions, setExceptions] = useState(INITIAL_EXCEPTIONS);
  const [auditLog, setAuditLog] = useState([]);
  const [selectedId, setSelectedId] = useState(INITIAL_EXPENSES[0].id);
  const [notice, setNotice] = useState("");
  const [exceptionForm, setExceptionForm] = useState({
    category: "Meals",
    merchant: "",
    maxAmount: "",
    reason: "",
  });

  const selectedExpense = expenses.find((expense) => expense.id === selectedId);

  const counts = useMemo(
    () => ({
      total: expenses.length,
      compliant: expenses.filter((item) => item.status === "Compliant").length,
      review: expenses.filter((item) => item.status === "Needs Review").length,
      violations: expenses.filter((item) => item.status === "Policy Violation")
        .length,
    }),
    [expenses],
  );

  function addAudit(action, description) {
    setAuditLog((current) => [makeAuditEntry(action, description), ...current]);
  }

  function evaluateOne(expense) {
    const evaluation = evaluateExpense(expense, policy, exceptions);

    setExpenses((current) =>
      current.map((item) =>
        item.id === expense.id
          ? { ...item, status: evaluation.status, evaluation }
          : item,
      ),
    );

    addAudit(
      "Expense Evaluation",
      `${expense.id} evaluated as ${evaluation.status}.`,
    );
    setNotice(`${expense.id}: ${evaluation.status}`);
  }

  function evaluateAll() {
    setExpenses((current) =>
      current.map((expense) => ({
        ...expense,
        status: evaluateExpense(expense, policy, exceptions).status,
        evaluation: evaluateExpense(expense, policy, exceptions),
      })),
    );

    addAudit(
      "Bulk Evaluation",
      `${expenses.length} expense submissions evaluated using the current policy.`,
    );
    setNotice(`${expenses.length} expense submissions evaluated.`);
  }

  function updateCategoryLimit(category, value) {
    if (
      value.trim() === "" ||
      !Number.isFinite(Number(value)) ||
      Number(value) < 0
    ) {
      setNotice("Enter a valid non-negative category limit.");
      return;
    }

    const amount = Number(value);

    setPolicy((current) => ({
      ...current,
      categoryLimits: {
        ...current.categoryLimits,
        [category]: amount,
      },
    }));

    addAudit(
      "Policy Updated",
      `${category} spending limit changed to ${money(amount)}.`,
    );
    setNotice(`${category} limit updated.`);
  }

  function updateReceiptThreshold(value) {
    if (
      value.trim() === "" ||
      !Number.isFinite(Number(value)) ||
      Number(value) < 0
    ) {
      setNotice("Enter a valid non-negative receipt threshold.");
      return;
    }

    const amount = Number(value);

    setPolicy((current) => ({
      ...current,
      receiptThreshold: amount,
    }));

    addAudit(
      "Policy Updated",
      `Receipt threshold changed to ${money(amount)}.`,
    );
    setNotice("Receipt threshold updated.");
  }

  function toggleRestrictedCategory(category) {
    setPolicy((current) => {
      const restrictedCategories = current.restrictedCategories.includes(
        category,
      )
        ? current.restrictedCategories.filter((item) => item !== category)
        : [...current.restrictedCategories, category];

      return { ...current, restrictedCategories };
    });

    const isRestricted = !policy.restrictedCategories.includes(category);
    addAudit(
      "Policy Updated",
      `${category} ${isRestricted ? "added to" : "removed from"} restricted categories.`,
    );
    setNotice(`${category} restriction updated.`);
  }

  function addException(event) {
    event.preventDefault();

    const merchant = exceptionForm.merchant.trim();
    const reason = exceptionForm.reason.trim();
    const maxAmount = Number(exceptionForm.maxAmount);

    if (
      !merchant ||
      !reason ||
      exceptionForm.maxAmount.trim() === "" ||
      !Number.isFinite(maxAmount) ||
      maxAmount < 0
    ) {
      setNotice("Complete all exception fields with a valid maximum amount.");
      return;
    }

    const duplicate = exceptions.some(
      (rule) =>
        rule.category === exceptionForm.category &&
        rule.merchant.toLowerCase() === merchant.toLowerCase(),
    );

    if (duplicate) {
      setNotice("An exception already exists for this category and merchant.");
      return;
    }

    const newException = {
      id: `EXC-${Date.now()}`,
      category: exceptionForm.category,
      merchant,
      maxAmount,
      reason,
      active: true,
    };

    setExceptions((current) => [...current, newException]);
    addAudit(
      "Exception Created",
      `${newException.category} exception added for ${newException.merchant}, up to ${money(maxAmount)}.`,
    );
    setExceptionForm({
      category: "Meals",
      merchant: "",
      maxAmount: "",
      reason: "",
    });
    setNotice("Exception rule created.");
  }

  function removeException(exception) {
    setExceptions((current) =>
      current.filter((item) => item.id !== exception.id),
    );

    addAudit(
      "Exception Removed",
      `${exception.id} for ${exception.merchant} was removed.`,
    );
    setNotice("Exception rule removed.");
  }

  function toggleException(exception) {
    setExceptions((current) =>
      current.map((item) =>
        item.id === exception.id ? { ...item, active: !item.active } : item,
      ),
    );

    addAudit(
      "Exception Updated",
      `${exception.id} was ${exception.active ? "deactivated" : "activated"}.`,
    );
    setNotice("Exception state updated.");
  }

  function resetDemo() {
    setExpenses(INITIAL_EXPENSES);
    setPolicy(INITIAL_POLICY);
    setExceptions(INITIAL_EXCEPTIONS);
    setAuditLog([]);
    setSelectedId(INITIAL_EXPENSES[0].id);
    setNotice("Demo data and policy configuration restored.");
  }

  return (
    <main style={styles.page}>
      <div style={styles.container}>
        <header style={styles.header}>
          <div>
            <p style={{ ...styles.muted, margin: "0 0 5px" }}>
              FINANCE OPERATIONS / COMPLIANCE
            </p>
            <h1 style={styles.title}>Expense Policy Auditor</h1>
            <p style={styles.muted}>
              Review submissions, enforce policy limits, and manage exceptions.
            </p>
          </div>
          <div style={{ display: "flex", gap: 9, flexWrap: "wrap" }}>
            <button style={styles.secondary} onClick={resetDemo}>
              Reset Demo
            </button>
            <button style={styles.button} onClick={evaluateAll}>
              Evaluate All
            </button>
          </div>
        </header>

        {notice && (
          <p
            role="status"
            style={{
              background: "#eaf1ff",
              color: "#24477d",
              padding: "10px 13px",
              borderRadius: 8,
              fontSize: 13,
            }}
          >
            {notice}
          </p>
        )}

        <section style={styles.grid} aria-label="Audit summary">
          {[
            ["Total Submissions", counts.total],
            ["Compliant", counts.compliant],
            ["Needs Review", counts.review],
            ["Policy Violations", counts.violations],
          ].map(([label, value]) => (
            <article key={label} style={styles.card}>
              <p style={{ ...styles.muted, margin: "0 0 8px" }}>{label}</p>
              <strong style={{ fontSize: 27 }}>{value}</strong>
            </article>
          ))}
        </section>

        <section style={styles.panelGrid}>
          <article style={styles.card}>
            <div style={styles.row}>
              <h2 style={styles.sectionTitle}>Expense Submissions</h2>
              <span style={styles.muted}>{expenses.length} records</span>
            </div>

            <div style={styles.tableWrap}>
              <table style={styles.table}>
                <thead>
                  <tr>
                    {[
                      "Reference",
                      "Employee",
                      "Category",
                      "Amount",
                      "Receipt",
                      "Status",
                    ].map((heading) => (
                      <th key={heading} style={styles.th}>
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {expenses.map((expense) => (
                    <tr
                      key={expense.id}
                      onClick={() => setSelectedId(expense.id)}
                      style={{
                        background:
                          selectedId === expense.id ? "#f0f5ff" : "#fff",
                        cursor: "pointer",
                      }}
                    >
                      <td style={styles.td}>
                        <button
                          type="button"
                          onClick={() => setSelectedId(expense.id)}
                          style={{
                            border: 0,
                            background: "none",
                            color: "#28559b",
                            cursor: "pointer",
                            fontWeight: 700,
                            padding: 0,
                          }}
                        >
                          {expense.id}
                        </button>
                      </td>
                      <td style={styles.td}>{expense.employee}</td>
                      <td style={styles.td}>{expense.category}</td>
                      <td style={styles.td}>{money(expense.amount)}</td>
                      <td style={styles.td}>
                        {expense.receipt ? "Attached" : "Missing"}
                      </td>
                      <td style={styles.td}>
                        <StatusBadge status={expense.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </article>

          <article style={styles.card}>
            <h2 style={styles.sectionTitle}>Selected Expense</h2>

            {selectedExpense ? (
              <>
                <div style={styles.row}>
                  <strong>{selectedExpense.id}</strong>
                  <StatusBadge status={selectedExpense.status} />
                </div>

                <hr style={styles.divider} />

                {[
                  ["Employee", selectedExpense.employee],
                  ["Merchant", selectedExpense.merchant],
                  ["Category", selectedExpense.category],
                  ["Amount", money(selectedExpense.amount)],
                  ["Submission Date", selectedExpense.date],
                  ["Receipt", selectedExpense.receipt ? "Attached" : "Missing"],
                  ["Business Purpose", selectedExpense.purpose],
                ].map(([label, value]) => (
                  <div key={label} style={{ marginBottom: 12 }}>
                    <p style={{ ...styles.muted, margin: "0 0 3px" }}>
                      {label}
                    </p>
                    <strong style={{ fontSize: 13 }}>{value}</strong>
                  </div>
                ))}

                <button
                  style={{ ...styles.button, width: "100%", marginTop: 8 }}
                  onClick={() => evaluateOne(selectedExpense)}
                >
                  Evaluate Selected Expense
                </button>

                {selectedExpense.evaluation && (
                  <div style={{ marginTop: 18 }}>
                    <h3 style={{ fontSize: 14 }}>Evaluation Details</h3>

                    {selectedExpense.evaluation.exceptionApplied && (
                      <p style={{ color: "#93600c", fontSize: 13 }}>
                        Exception applied:{" "}
                        {selectedExpense.evaluation.exceptionApplied}
                      </p>
                    )}

                    {selectedExpense.evaluation.violations.length === 0 ? (
                      <p style={{ color: "#167447", fontSize: 13 }}>
                        No policy violations detected.
                      </p>
                    ) : (
                      selectedExpense.evaluation.violations.map((violation) => (
                        <div
                          key={violation.code}
                          style={{
                            background: "#fff2f2",
                            borderRadius: 7,
                            padding: 10,
                            marginBottom: 8,
                          }}
                        >
                          <strong style={{ color: "#a32929", fontSize: 13 }}>
                            {violation.title}
                          </strong>
                          <p style={{ margin: "5px 0 0", fontSize: 12 }}>
                            {violation.message}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </>
            ) : (
              <p style={styles.muted}>
                Select an expense to inspect its details.
              </p>
            )}
          </article>
        </section>

        <section style={{ ...styles.card, marginTop: 18 }}>
          <h2 style={styles.sectionTitle}>Policy Configuration</h2>
          <p style={styles.muted}>
            Changes are applied to the next expense evaluation.
          </p>

          <div style={styles.grid}>
            {categories.map((category) => (
              <label key={category} style={styles.field}>
                {category} category limit
                <input
                  aria-label={`Category limit for ${category}`}
                  type="number"
                  min="0"
                  step="0.01"
                  defaultValue={policy.categoryLimits[category]}
                  key={`${category}-${policy.categoryLimits[category]}`}
                  style={styles.input}
                  onBlur={(event) =>
                    updateCategoryLimit(category, event.target.value)
                  }
                />
              </label>
            ))}
            <label style={styles.field}>
              Receipt Required Threshold
              <input
                aria-label="Receipt required threshold"
                type="number"
                min="0"
                step="0.01"
                value={policy.receiptThreshold}
                style={styles.input}
                onChange={(event) => {
                  const value = event.target.value;
                  if (value !== "" && Number(value) >= 0) {
                    setPolicy((current) => ({
                      ...current,
                      receiptThreshold: Number(value),
                    }));
                  }
                }}
                onBlur={(event) => updateReceiptThreshold(event.target.value)}
              />
            </label>
          </div>

          <hr style={styles.divider} />

          <h3 style={{ fontSize: 14 }}>Restricted Categories</h3>
          <p style={styles.muted}>
            Expenses in these categories always fail policy evaluation.
          </p>
          <div style={{ display: "flex", gap: 9, flexWrap: "wrap" }}>
            {["Alcohol", "Gambling", ...categories].map((category) => (
              <label
                key={category}
                style={{
                  display: "flex",
                  gap: 6,
                  alignItems: "center",
                  background: "#f5f7fb",
                  padding: "8px 10px",
                  borderRadius: 7,
                  fontSize: 13,
                }}
              >
                <input
                  type="checkbox"
                  checked={policy.restrictedCategories.includes(category)}
                  onChange={() => toggleRestrictedCategory(category)}
                />
                {category}
              </label>
            ))}
          </div>
        </section>

        <section style={{ ...styles.card, marginTop: 18 }}>
          <h2 style={styles.sectionTitle}>Exception Rules</h2>
          <p style={styles.muted}>
            Exceptions can waive category limits for a specific merchant and
            amount. They cannot override restricted categories or receipt
            requirements.
          </p>

          <form
            onSubmit={addException}
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
              gap: 12,
              alignItems: "end",
              marginBottom: 20,
            }}
          >
            <label style={styles.field}>
              Category
              <select
                aria-label="Exception category"
                value={exceptionForm.category}
                style={styles.input}
                onChange={(event) =>
                  setExceptionForm((current) => ({
                    ...current,
                    category: event.target.value,
                  }))
                }
              >
                {categories.map((category) => (
                  <option key={category}>{category}</option>
                ))}
              </select>
            </label>

            <label style={styles.field}>
              Merchant
              <input
                aria-label="Exception merchant"
                value={exceptionForm.merchant}
                style={styles.input}
                onChange={(event) =>
                  setExceptionForm((current) => ({
                    ...current,
                    merchant: event.target.value,
                  }))
                }
                placeholder="Merchant name"
              />
            </label>

            <label style={styles.field}>
              Maximum Amount
              <input
                aria-label="Exception maximum amount"
                type="number"
                min="0"
                step="0.01"
                value={exceptionForm.maxAmount}
                style={styles.input}
                onChange={(event) =>
                  setExceptionForm((current) => ({
                    ...current,
                    maxAmount: event.target.value,
                  }))
                }
                placeholder="0.00"
              />
            </label>

            <label style={styles.field}>
              Business Justification
              <input
                aria-label="Exception business justification"
                value={exceptionForm.reason}
                style={styles.input}
                onChange={(event) =>
                  setExceptionForm((current) => ({
                    ...current,
                    reason: event.target.value,
                  }))
                }
                placeholder="Reason for exception"
              />
            </label>

            <button type="submit" style={styles.button}>
              Add Exception
            </button>
          </form>

          {exceptions.length === 0 ? (
            <p style={styles.muted}>No exception rules configured.</p>
          ) : (
            <div style={styles.tableWrap}>
              <table style={styles.table}>
                <thead>
                  <tr>
                    {[
                      "Category",
                      "Merchant",
                      "Maximum Amount",
                      "Justification",
                      "State",
                      "Actions",
                    ].map((heading) => (
                      <th key={heading} style={styles.th}>
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {exceptions.map((exception) => (
                    <tr key={exception.id}>
                      <td style={styles.td}>{exception.category}</td>
                      <td style={styles.td}>{exception.merchant}</td>
                      <td style={styles.td}>{money(exception.maxAmount)}</td>
                      <td style={styles.td}>{exception.reason}</td>
                      <td style={styles.td}>
                        {exception.active ? "Active" : "Inactive"}
                      </td>
                      <td style={styles.td}>
                        <div style={{ display: "flex", gap: 6 }}>
                          <button
                            style={styles.secondary}
                            onClick={() => toggleException(exception)}
                          >
                            {exception.active ? "Deactivate" : "Activate"}
                          </button>
                          <button
                            style={styles.danger}
                            onClick={() => removeException(exception)}
                          >
                            Remove
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section style={{ ...styles.card, marginTop: 18 }}>
          <div style={styles.row}>
            <h2 style={styles.sectionTitle}>Audit Log</h2>
            <span style={styles.muted}>{auditLog.length} events</span>
          </div>

          {auditLog.length === 0 ? (
            <p style={styles.muted}>No audit activity recorded yet.</p>
          ) : (
            <div>
              {auditLog.map((entry) => (
                <div
                  key={entry.id}
                  style={{
                    display: "grid",
                    gridTemplateColumns:
                      "minmax(130px, .6fr) minmax(200px, 2fr) minmax(150px, 1fr)",
                    gap: 12,
                    padding: "12px 0",
                    borderBottom: "1px solid #edf0f5",
                    fontSize: 13,
                  }}
                >
                  <strong>{entry.action}</strong>
                  <span>{entry.description}</span>
                  <span style={styles.muted}>{entry.timestamp}</span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

export {
  evaluateExpense,
  INITIAL_EXPENSES,
  INITIAL_POLICY,
  INITIAL_EXCEPTIONS,
};
