import React, { useMemo, useState } from "react";

const INITIAL_TRANSACTIONS = [
  { id: "TXN-1001", customer: "Northstar Systems", amount: 60000 },
  { id: "TXN-1002", customer: "BluePeak Health", amount: 50000 },
  { id: "TXN-1003", customer: "Vertex Analytics", amount: 30000 },
];

const INITIAL_PLAN = {
  firstLimit: 50000,
  secondLimit: 100000,
  firstRate: 5,
  secondRate: 7,
  topRate: 10,
};

const INITIAL_PAID = 10000;

const money = (value) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(value);

const calculateCommission = (sales, plan) => {
  const firstTier = Math.min(sales, plan.firstLimit);
  const secondTier = Math.min(
    Math.max(sales - plan.firstLimit, 0),
    plan.secondLimit - plan.firstLimit,
  );
  const topTier = Math.max(sales - plan.secondLimit, 0);

  return (
    firstTier * (plan.firstRate / 100) +
    secondTier * (plan.secondRate / 100) +
    topTier * (plan.topRate / 100)
  );
};

const initialBalances = () =>
  INITIAL_TRANSACTIONS.map((transaction) => ({
    ...transaction,
    eligibleAmount: transaction.amount,
  }));

const cardStyle = {
  background: "#fff",
  border: "1px solid #e2e8f0",
  borderRadius: 12,
  padding: 18,
};

const inputStyle = {
  width: "100%",
  boxSizing: "border-box",
  padding: "10px 12px",
  border: "1px solid #cbd5e1",
  borderRadius: 8,
  fontSize: 14,
  marginTop: 6,
};

const buttonStyle = {
  padding: "10px 15px",
  border: 0,
  borderRadius: 8,
  background: "#1d4ed8",
  color: "#fff",
  fontWeight: 600,
  cursor: "pointer",
};

const secondaryButtonStyle = {
  ...buttonStyle,
  background: "#334155",
};

const formatDate = (date) =>
  new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);

export function App() {
  const [transactions, setTransactions] = useState(initialBalances);
  const [plan, setPlan] = useState(INITIAL_PLAN);
  const [paidCommission] = useState(INITIAL_PAID);
  const [recovered, setRecovered] = useState(0);
  const [auditLog, setAuditLog] = useState([]);

  const [adjustmentType, setAdjustmentType] = useState("Refund");
  const [selectedTransaction, setSelectedTransaction] = useState("TXN-1001");
  const [adjustmentAmount, setAdjustmentAmount] = useState("1000");

  const [draftPlan, setDraftPlan] = useState(INITIAL_PLAN);
  const [notice, setNotice] = useState(null);

  const totalOriginalSales = useMemo(
    () => transactions.reduce((sum, item) => sum + item.amount, 0),
    [transactions],
  );

  const eligibleSales = useMemo(
    () => transactions.reduce((sum, item) => sum + item.eligibleAmount, 0),
    [transactions],
  );

  const earnedCommission = calculateCommission(eligibleSales, plan);

  const outstandingClawback = Math.max(
    paidCommission - earnedCommission - recovered,
    0,
  );

  const selected = transactions.find((item) => item.id === selectedTransaction);

  const notify = (type, message) => setNotice({ type, message });

  const addAuditEntry = ({
    type,
    subject,
    description,
    nextEligibleSales,
    nextEarnedCommission,
    recoveredAmount,
  }) => {
    const entry = {
      id: `AUD-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      type,
      subject,
      description,
      eligibleSales: nextEligibleSales,
      earnedCommission: nextEarnedCommission,
      recoveredAmount,
      timestamp: new Date().toISOString(),
    };

    setAuditLog((current) => [entry, ...current]);
  };

  const applyAdjustment = (event) => {
    event.preventDefault();

    if (!selected) {
      notify("error", "Select a valid transaction.");
      return;
    }

    if (selected.eligibleAmount <= 0) {
      notify("error", "This transaction has no eligible balance remaining.");
      return;
    }

    const amount =
      adjustmentType === "Cancellation"
        ? selected.eligibleAmount
        : Number(adjustmentAmount);

    if (!Number.isFinite(amount) || amount <= 0) {
      notify("error", "Enter an adjustment amount greater than zero.");
      return;
    }

    if (amount > selected.eligibleAmount) {
      notify(
        "error",
        `The adjustment cannot exceed the remaining eligible amount of ${money(
          selected.eligibleAmount,
        )}.`,
      );
      return;
    }

    const nextTransactions = transactions.map((item) =>
      item.id === selected.id
        ? {
            ...item,
            eligibleAmount: Math.max(item.eligibleAmount - amount, 0),
          }
        : item,
    );

    const nextEligibleSales = nextTransactions.reduce(
      (sum, item) => sum + item.eligibleAmount,
      0,
    );

    const nextEarnedCommission = calculateCommission(nextEligibleSales, plan);

    const recoverable = Math.max(
      paidCommission - nextEarnedCommission - recovered,
      0,
    );

    setTransactions(nextTransactions);
    setRecovered((current) => current + recoverable);

    addAuditEntry({
      type: adjustmentType,
      subject: selected.id,
      description:
        adjustmentType === "Refund"
          ? `Refund of ${money(amount)} for ${selected.customer}`
          : `Cancellation of ${selected.customer}; ${money(amount)} reversed`,
      nextEligibleSales,
      nextEarnedCommission,
      recoveredAmount: recoverable,
    });

    setAdjustmentAmount("");
    notify(
      "success",
      `${adjustmentType} applied. ${money(
        recoverable,
      )} recovered from commission.`,
    );
  };

  const applyPlan = (event) => {
    event.preventDefault();

    const nextPlan = {
      firstLimit: Number(draftPlan.firstLimit),
      secondLimit: Number(draftPlan.secondLimit),
      firstRate: Number(draftPlan.firstRate),
      secondRate: Number(draftPlan.secondRate),
      topRate: Number(draftPlan.topRate),
    };

    const validThresholds =
      Number.isFinite(nextPlan.firstLimit) &&
      Number.isFinite(nextPlan.secondLimit) &&
      nextPlan.firstLimit > 0 &&
      nextPlan.secondLimit > nextPlan.firstLimit;

    const validRates = [
      nextPlan.firstRate,
      nextPlan.secondRate,
      nextPlan.topRate,
    ].every((rate) => Number.isFinite(rate) && rate >= 0 && rate <= 100);

    if (!validThresholds || !validRates) {
      notify(
        "error",
        "Enter positive increasing thresholds and commission rates from 0 to 100.",
      );
      return;
    }

    const previousEarned = earnedCommission;
    const nextEarned = calculateCommission(eligibleSales, nextPlan);
    const recoverable = Math.max(paidCommission - nextEarned - recovered, 0);

    setPlan(nextPlan);
    setRecovered((current) => current + recoverable);

    addAuditEntry({
      type: "Threshold Change",
      subject: "Commission Plan",
      description: `Commission plan updated. Earned commission changed from ${money(
        previousEarned,
      )} to ${money(nextEarned)}.`,
      nextEligibleSales: eligibleSales,
      nextEarnedCommission: nextEarned,
      recoveredAmount: recoverable,
    });

    notify(
      "success",
      `Commission plan updated. ${money(
        recoverable,
      )} recovered from commission.`,
    );
  };

  const resetDemo = () => {
    setTransactions(initialBalances());
    setPlan(INITIAL_PLAN);
    setDraftPlan(INITIAL_PLAN);
    setRecovered(0);
    setAuditLog([]);
    setAdjustmentType("Refund");
    setSelectedTransaction("TXN-1001");
    setAdjustmentAmount("1000");
    notify("success", "Demo data has been reset.");
  };

  const updateDraft = (field, value) => {
    setDraftPlan((current) => ({ ...current, [field]: value }));
  };

  const statItems = [
    ["Original Sales", totalOriginalSales],
    ["Eligible Sales", eligibleSales],
    ["Commission Paid", paidCommission],
    ["Commission Earned", earnedCommission],
    ["Commission Recovered", recovered],
    ["Outstanding Clawback", outstandingClawback],
  ];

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
      <div style={{ maxWidth: 1180, margin: "0 auto" }}>
        <header
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 16,
            flexWrap: "wrap",
            marginBottom: 26,
          }}
        >
          <div>
            <p
              style={{
                color: "#64748b",
                fontSize: 12,
                fontWeight: 700,
                letterSpacing: 1.5,
                textTransform: "uppercase",
                margin: 0,
              }}
            >
              Revenue Operations
            </p>
            <h1 style={{ fontSize: 30, margin: "8px 0 4px" }}>
              Commission Clawback Calculator
            </h1>
            <p style={{ color: "#64748b", margin: 0 }}>
              Reconcile commission reversals and maintain an adjustment audit.
            </p>
          </div>

          <button
            type="button"
            style={secondaryButtonStyle}
            onClick={resetDemo}
          >
            Reset Demo
          </button>
        </header>

        {notice && (
          <div
            role="status"
            aria-live="polite"
            style={{
              padding: 12,
              marginBottom: 18,
              borderRadius: 8,
              background: notice.type === "error" ? "#fee2e2" : "#dcfce7",
              color: notice.type === "error" ? "#991b1b" : "#166534",
            }}
          >
            {notice.message}
          </div>
        )}

        <section aria-label="Commission summary">
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(165px, 1fr))",
              gap: 12,
            }}
          >
            {statItems.map(([label, value]) => (
              <article key={label} style={cardStyle}>
                <p style={{ color: "#64748b", fontSize: 13, margin: 0 }}>
                  {label}
                </p>
                <p
                  style={{
                    fontSize: 22,
                    fontWeight: 750,
                    margin: "12px 0 0",
                    color:
                      label === "Outstanding Clawback" && value > 0
                        ? "#b45309"
                        : "#0f172a",
                  }}
                >
                  {money(value)}
                </p>
              </article>
            ))}
          </div>
        </section>

        <section style={{ ...cardStyle, marginTop: 20 }}>
          <h2 style={{ marginTop: 0 }}>Sales Transactions</h2>
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ textAlign: "left", color: "#64748b" }}>
                  <th style={{ padding: 10 }}>Transaction</th>
                  <th style={{ padding: 10 }}>Customer</th>
                  <th style={{ padding: 10 }}>Original Amount</th>
                  <th style={{ padding: 10 }}>Eligible Amount</th>
                  <th style={{ padding: 10 }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((transaction) => (
                  <tr
                    key={transaction.id}
                    style={{ borderTop: "1px solid #e2e8f0" }}
                  >
                    <td style={{ padding: 10, fontWeight: 650 }}>
                      {transaction.id}
                    </td>
                    <td style={{ padding: 10 }}>{transaction.customer}</td>
                    <td style={{ padding: 10 }}>{money(transaction.amount)}</td>
                    <td style={{ padding: 10 }}>
                      {money(transaction.eligibleAmount)}
                    </td>
                    <td style={{ padding: 10 }}>
                      {transaction.eligibleAmount === 0
                        ? "Reversed"
                        : transaction.eligibleAmount < transaction.amount
                          ? "Partially adjusted"
                          : "Active"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
            gap: 18,
            marginTop: 20,
            alignItems: "start",
          }}
        >
          <section style={cardStyle}>
            <h2 style={{ marginTop: 0 }}>Apply Adjustment</h2>

            <form onSubmit={applyAdjustment}>
              <label style={{ display: "block", marginBottom: 14 }}>
                Adjustment Type
                <select
                  aria-label="Adjustment type"
                  value={adjustmentType}
                  onChange={(event) => setAdjustmentType(event.target.value)}
                  style={inputStyle}
                >
                  <option>Refund</option>
                  <option>Cancellation</option>
                </select>
              </label>

              <label style={{ display: "block", marginBottom: 14 }}>
                Transaction
                <select
                  aria-label="Transaction"
                  value={selectedTransaction}
                  onChange={(event) =>
                    setSelectedTransaction(event.target.value)
                  }
                  style={inputStyle}
                >
                  {transactions.map((transaction) => (
                    <option key={transaction.id} value={transaction.id}>
                      {transaction.id} — {transaction.customer}
                    </option>
                  ))}
                </select>
              </label>

              <label style={{ display: "block", marginBottom: 14 }}>
                {adjustmentType === "Cancellation"
                  ? "Amount to Reverse"
                  : "Refund Amount"}
                <input
                  aria-label="Adjustment amount"
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={
                    adjustmentType === "Cancellation"
                      ? (selected?.eligibleAmount ?? 0)
                      : adjustmentAmount
                  }
                  disabled={adjustmentType === "Cancellation"}
                  onChange={(event) => setAdjustmentAmount(event.target.value)}
                  style={inputStyle}
                />
              </label>

              <p style={{ color: "#64748b", fontSize: 13 }}>
                Remaining eligible amount:{" "}
                <strong>{money(selected?.eligibleAmount ?? 0)}</strong>
              </p>

              <button
                type="submit"
                style={buttonStyle}
                disabled={!selected || selected.eligibleAmount <= 0}
              >
                Apply {adjustmentType}
              </button>
            </form>
          </section>

          <section style={cardStyle}>
            <h2 style={{ marginTop: 0 }}>Commission Plan</h2>

            <form onSubmit={applyPlan}>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: 12,
                }}
              >
                {[
                  ["firstLimit", "First Tier Limit"],
                  ["secondLimit", "Second Tier Limit"],
                  ["firstRate", "First Tier Rate (%)"],
                  ["secondRate", "Second Tier Rate (%)"],
                  ["topRate", "Top Tier Rate (%)"],
                ].map(([field, label]) => (
                  <label
                    key={field}
                    style={{
                      display: "block",
                      gridColumn: field === "topRate" ? "1 / -1" : "auto",
                    }}
                  >
                    {label}
                    <input
                      aria-label={label}
                      type="number"
                      min="0"
                      step="0.01"
                      value={draftPlan[field]}
                      onChange={(event) =>
                        updateDraft(field, event.target.value)
                      }
                      style={inputStyle}
                    />
                  </label>
                ))}
              </div>

              <p style={{ color: "#64748b", fontSize: 13 }}>
                Current plan: {plan.firstRate}% up to {money(plan.firstLimit)},{" "}
                {plan.secondRate}% up to {money(plan.secondLimit)}, then{" "}
                {plan.topRate}%.
              </p>

              <button type="submit" style={buttonStyle}>
                Apply New Commission Plan
              </button>
            </form>
          </section>
        </div>

        <section style={{ ...cardStyle, marginTop: 20 }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              gap: 12,
              alignItems: "center",
              flexWrap: "wrap",
            }}
          >
            <div>
              <h2 style={{ margin: 0 }}>Audit Trail</h2>
              <p style={{ color: "#64748b", marginBottom: 0 }}>
                {auditLog.length} recorded adjustment
                {auditLog.length === 1 ? "" : "s"}
              </p>
            </div>
            <strong>Outstanding: {money(outstandingClawback)}</strong>
          </div>

          {auditLog.length === 0 ? (
            <p
              style={{
                padding: 22,
                textAlign: "center",
                color: "#64748b",
                background: "#f8fafc",
                borderRadius: 8,
              }}
            >
              No adjustments recorded yet.
            </p>
          ) : (
            <div style={{ overflowX: "auto", marginTop: 14 }}>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr style={{ textAlign: "left", color: "#64748b" }}>
                    <th style={{ padding: 10 }}>Date</th>
                    <th style={{ padding: 10 }}>Type</th>
                    <th style={{ padding: 10 }}>Subject</th>
                    <th style={{ padding: 10 }}>Description</th>
                    <th style={{ padding: 10 }}>Eligible Sales</th>
                    <th style={{ padding: 10 }}>Earned Commission</th>
                    <th style={{ padding: 10 }}>Recovered</th>
                  </tr>
                </thead>
                <tbody>
                  {auditLog.map((entry) => (
                    <tr
                      key={entry.id}
                      style={{ borderTop: "1px solid #e2e8f0" }}
                    >
                      <td style={{ padding: 10, whiteSpace: "nowrap" }}>
                        {formatDate(new Date(entry.timestamp))}
                      </td>
                      <td style={{ padding: 10 }}>{entry.type}</td>
                      <td style={{ padding: 10 }}>{entry.subject}</td>
                      <td style={{ padding: 10 }}>{entry.description}</td>
                      <td style={{ padding: 10 }}>
                        {money(entry.eligibleSales)}
                      </td>
                      <td style={{ padding: 10 }}>
                        {money(entry.earnedCommission)}
                      </td>
                      <td style={{ padding: 10 }}>
                        {money(entry.recoveredAmount)}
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
