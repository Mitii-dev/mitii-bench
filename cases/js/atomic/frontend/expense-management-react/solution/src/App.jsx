import React, { useMemo, useState } from "react";

const RATES = {
  USD: 1,
  EUR: 1.1,
  GBP: 1.27,
  INR: 0.012,
};

const SYMBOLS = {
  USD: "$",
  EUR: "€",
  GBP: "£",
  INR: "₹",
};

const LIMITS = {
  Meals: 75,
  Travel: 500,
  Supplies: 300,
  Lodging: 400,
};

const EMPLOYEES = ["Maya Chen", "Liam Patel", "Ava Brooks", "Noah Kim"];

const INITIAL_CLAIMS = [
  {
    id: "EXP-1001",
    employee: "Maya Chen",
    description: "Client dinner",
    category: "Meals",
    date: "2026-12-01",
    currency: "USD",
    amount: 120,
    taxRate: 10,
    tax: 12,
    total: 132,
    usdTotal: 132,
    receipt: "client-dinner.pdf",
    status: "Submitted",
    rejectionReason: "",
  },
  {
    id: "EXP-1002",
    employee: "Liam Patel",
    description: "Train ticket",
    category: "Travel",
    date: "2026-11-29",
    currency: "EUR",
    amount: 100,
    taxRate: 20,
    tax: 20,
    total: 120,
    usdTotal: 132,
    receipt: "train-ticket.png",
    status: "Submitted",
    rejectionReason: "",
  },
  {
    id: "EXP-1003",
    employee: "Ava Brooks",
    description: "Office supplies",
    category: "Supplies",
    date: "2026-11-27",
    currency: "INR",
    amount: 5000,
    taxRate: 18,
    tax: 900,
    total: 5900,
    usdTotal: 70.8,
    receipt: "office-supplies.jpg",
    status: "Approved",
    rejectionReason: "",
  },
];

const INITIAL_AUDIT = [
  {
    id: "AUD-1003",
    claimId: "EXP-1003",
    action: "Approved",
    actor: "Finance Admin",
    timestamp: "2026-12-01 09:00",
    detail: "Claim approved",
  },
  {
    id: "AUD-1002",
    claimId: "EXP-1002",
    action: "Submitted",
    actor: "Liam Patel",
    timestamp: "2026-11-29 10:00",
    detail: "Expense claim submitted",
  },
  {
    id: "AUD-1001",
    claimId: "EXP-1001",
    action: "Submitted",
    actor: "Maya Chen",
    timestamp: "2026-12-01 08:30",
    detail: "Expense claim submitted",
  },
];

const money = (value, currency = "USD") =>
  `${SYMBOLS[currency]}${Number(value).toFixed(2)}`;

const usdValue = (amount, currency) => Number(amount) * RATES[currency];

const formatDate = () => {
  return "2026-12-01 12:00";
};

const panelStyle = {
  background: "#fff",
  border: "1px solid #e2e8f0",
  borderRadius: 12,
  padding: 20,
};

const inputStyle = {
  width: "100%",
  boxSizing: "border-box",
  padding: "10px 12px",
  border: "1px solid #cbd5e1",
  borderRadius: 7,
  fontSize: 14,
  background: "#fff",
};

const buttonStyle = {
  border: 0,
  borderRadius: 7,
  padding: "9px 13px",
  fontSize: 13,
  fontWeight: 600,
  cursor: "pointer",
};

function Field({ label, children }) {
  return (
    <label style={{ display: "grid", gap: 6, fontSize: 13, fontWeight: 600 }}>
      {label}
      {children}
    </label>
  );
}

function App() {
  const [claims, setClaims] = useState(INITIAL_CLAIMS);
  const [audit, setAudit] = useState(INITIAL_AUDIT);
  const [nextClaim, setNextClaim] = useState(1004);
  const [nextAudit, setNextAudit] = useState(1004);

  const [employee, setEmployee] = useState(EMPLOYEES[0]);
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Meals");
  const [date, setDate] = useState("2026-12-01");
  const [currency, setCurrency] = useState("USD");
  const [amount, setAmount] = useState("50");
  const [taxRate, setTaxRate] = useState("10");
  const [receipt, setReceipt] = useState(null);

  const [formError, setFormError] = useState("");
  const [rejectionTarget, setRejectionTarget] = useState(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [rejectionError, setRejectionError] = useState("");

  const numericAmount = Math.max(0, Number(amount) || 0);
  const numericTaxRate = Math.max(0, Number(taxRate) || 0);
  const calculatedTax = (numericAmount * numericTaxRate) / 100;
  const calculatedTotal = numericAmount + calculatedTax;
  const calculatedUsd = usdValue(calculatedTotal, currency);

  const policyErrors = useMemo(() => {
    const errors = [];

    if (numericAmount <= 0) {
      errors.push("Enter an amount greater than zero.");
    }

    if (
      !Number.isFinite(numericTaxRate) ||
      numericTaxRate < 0 ||
      numericTaxRate > 100
    ) {
      errors.push("Tax rate must be between 0 and 100.");
    }

    if (calculatedUsd > LIMITS[category]) {
      errors.push(
        `${category} claims cannot exceed ${money(LIMITS[category])} USD.`,
      );
    }

    if (calculatedUsd > 75 && !receipt) {
      errors.push("A receipt is required for claims above $75 USD.");
    }

    return errors;
  }, [numericAmount, numericTaxRate, calculatedUsd, category, receipt]);

  const submittedClaims = claims.filter(
    (claim) => claim.status === "Submitted",
  );

  const approvedClaims = claims.filter((claim) => claim.status === "Approved");

  const reimbursedClaims = claims.filter(
    (claim) => claim.status === "Reimbursed",
  );

  const totalSubmitted = claims
    .filter((claim) => claim.status === "Submitted")
    .reduce((sum, claim) => sum + claim.usdTotal, 0);

  const totalApproved = claims
    .filter((claim) => claim.status === "Approved")
    .reduce((sum, claim) => sum + claim.usdTotal, 0);

  function addAudit(claimId, action, actor, detail) {
    const entry = {
      id: `AUD-${nextAudit}`,
      claimId,
      action,
      actor,
      timestamp: formatDate(),
      detail,
    };

    setNextAudit((current) => current + 1);
    setAudit((current) => [entry, ...current]);
  }

  function submitClaim(event) {
    event.preventDefault();
    setFormError("");

    if (!description.trim()) {
      setFormError("Enter an expense description.");
      return;
    }

    if (!date) {
      setFormError("Select an expense date.");
      return;
    }

    if (policyErrors.length > 0) {
      setFormError(policyErrors.join(" "));
      return;
    }

    const tax = (numericAmount * numericTaxRate) / 100;
    const total = numericAmount + tax;
    const id = `EXP-${nextClaim}`;

    const newClaim = {
      id,
      employee,
      description: description.trim(),
      category,
      date,
      currency,
      amount: numericAmount,
      taxRate: numericTaxRate,
      tax,
      total,
      usdTotal: usdValue(total, currency),
      receipt: receipt?.name || "",
      status: "Submitted",
      rejectionReason: "",
    };

    setClaims((current) => [newClaim, ...current]);
    setNextClaim((current) => current + 1);
    addAudit(
      id,
      "Submitted",
      employee,
      `${description.trim()} · Expense claim submitted`,
    );

    setDescription("");
    setAmount("50");
    setTaxRate("10");
    setReceipt(null);
    event.currentTarget.reset();
    setEmployee(EMPLOYEES[0]);
    setCategory("Meals");
    setCurrency("USD");
    setDate("2026-12-01");
  }

  function approveClaim(claim) {
    if (claim.status !== "Submitted") return;

    setClaims((current) =>
      current.map((item) =>
        item.id === claim.id ? { ...item, status: "Approved" } : item,
      ),
    );

    addAudit(claim.id, "Approved", "Finance Admin", "Claim approved");
  }

  function openRejection(claim) {
    if (claim.status !== "Submitted") return;

    setRejectionTarget(claim.id);
    setRejectionReason("");
    setRejectionError("");
  }

  function confirmRejection() {
    const reason = rejectionReason.trim();

    if (!reason) {
      setRejectionError("A rejection reason is required.");
      return;
    }

    const claim = claims.find((item) => item.id === rejectionTarget);

    if (!claim || claim.status !== "Submitted") {
      setRejectionTarget(null);
      return;
    }

    setClaims((current) =>
      current.map((item) =>
        item.id === rejectionTarget
          ? {
              ...item,
              status: "Rejected",
              rejectionReason: reason,
            }
          : item,
      ),
    );

    addAudit(claim.id, "Rejected", "Finance Admin", `Rejected: ${reason}`);

    setRejectionTarget(null);
    setRejectionReason("");
    setRejectionError("");
  }

  function markReimbursed(claim) {
    if (claim.status !== "Approved") return;

    setClaims((current) =>
      current.map((item) =>
        item.id === claim.id ? { ...item, status: "Reimbursed" } : item,
      ),
    );

    addAudit(
      claim.id,
      "Reimbursed",
      "Finance Admin",
      "Reimbursement completed",
    );
  }

  function statusStyle(status) {
    const colors = {
      Submitted: ["#fff7ed", "#c2410c"],
      Approved: ["#ecfdf5", "#047857"],
      Rejected: ["#fef2f2", "#b91c1c"],
      Reimbursed: ["#eff6ff", "#1d4ed8"],
    };

    const [background, color] = colors[status] || ["#f1f5f9", "#475569"];

    return {
      background,
      color,
      borderRadius: 20,
      padding: "4px 9px",
      fontSize: 12,
      fontWeight: 700,
      display: "inline-block",
    };
  }

  function ClaimAmounts({ claim }) {
    return (
      <div style={{ fontSize: 13, lineHeight: 1.8 }}>
        <div>Subtotal: {money(claim.amount, claim.currency)}</div>
        <div>
          Tax ({claim.taxRate}%): {money(claim.tax, claim.currency)}
        </div>
        <strong>Total: {money(claim.total, claim.currency)}</strong>
        <div style={{ color: "#64748b" }}>
          USD equivalent: {money(claim.usdTotal)}
        </div>
      </div>
    );
  }

  return (
    <main
      data-testid="expense-dashboard"
      style={{
        minHeight: "100vh",
        padding: 24,
        background: "#f8fafc",
        color: "#172033",
        fontFamily: "Arial, sans-serif",
      }}
    >
      <div
        style={{ maxWidth: 1180, margin: "0 auto", display: "grid", gap: 22 }}
      >
        <header>
          <div style={{ color: "#64748b", fontSize: 12, fontWeight: 700 }}>
            FINANCE / EXPENSES
          </div>
          <h1 style={{ margin: "7px 0", fontSize: 28 }}>Expense Management</h1>
          <p style={{ color: "#64748b", margin: 0 }}>
            Submit, review, and track employee expense claims.
          </p>
        </header>

        <section
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
            gap: 12,
          }}
        >
          {[
            ["Total claims", claims.length],
            ["Awaiting approval", submittedClaims.length],
            ["Submitted value", money(totalSubmitted)],
            ["Approved value", money(totalApproved)],
          ].map(([label, value]) => (
            <div key={label} style={panelStyle}>
              <div style={{ fontSize: 12, color: "#64748b" }}>{label}</div>
              <div style={{ fontSize: 23, fontWeight: 700, marginTop: 8 }}>
                {value}
              </div>
            </div>
          ))}
        </section>

        <section style={panelStyle}>
          <h2 style={{ fontSize: 18, marginTop: 0 }}>Create expense claim</h2>

          <form
            data-testid="claim-form"
            onSubmit={submitClaim}
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
              gap: 14,
            }}
          >
            <Field label="Employee">
              <select
                data-testid="employee"
                value={employee}
                onChange={(event) => setEmployee(event.target.value)}
                style={inputStyle}
              >
                {EMPLOYEES.map((name) => (
                  <option key={name}>{name}</option>
                ))}
              </select>
            </Field>

            <Field label="Description">
              <input
                data-testid="description"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="e.g. Client meeting lunch"
                style={inputStyle}
              />
            </Field>

            <Field label="Category">
              <select
                data-testid="category"
                value={category}
                onChange={(event) => setCategory(event.target.value)}
                style={inputStyle}
              >
                {Object.keys(LIMITS).map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </Field>

            <Field label="Expense date">
              <input
                data-testid="expense-date"
                type="date"
                value={date}
                onChange={(event) => setDate(event.target.value)}
                style={inputStyle}
              />
            </Field>

            <Field label="Currency">
              <select
                data-testid="currency"
                value={currency}
                onChange={(event) => setCurrency(event.target.value)}
                style={inputStyle}
              >
                {Object.keys(RATES).map((code) => (
                  <option key={code} value={code}>
                    {code}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Amount before tax">
              <input
                data-testid="amount"
                type="number"
                min="0"
                step="0.01"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                style={inputStyle}
              />
            </Field>

            <Field label="Tax rate (%)">
              <input
                data-testid="tax-rate"
                type="number"
                min="0"
                max="100"
                step="0.01"
                value={taxRate}
                onChange={(event) => setTaxRate(event.target.value)}
                style={inputStyle}
              />
            </Field>

            <Field label="Receipt attachment">
              <input
                data-testid="receipt-file"
                type="file"
                accept="image/*,.pdf"
                onChange={(event) =>
                  setReceipt(event.target.files?.[0] || null)
                }
                style={{ ...inputStyle, padding: 7 }}
              />
              {receipt && (
                <span style={{ fontSize: 12, color: "#475569" }}>
                  {receipt.name}
                </span>
              )}
            </Field>

            <div
              style={{
                gridColumn: "1 / -1",
                background: "#f8fafc",
                padding: 14,
                borderRadius: 8,
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
                gap: 10,
              }}
            >
              <div>
                <div style={{ color: "#64748b", fontSize: 12 }}>
                  Calculated tax
                </div>
                <strong data-testid="claim-tax">
                  {money(calculatedTax, currency)}
                </strong>
              </div>
              <div>
                <div style={{ color: "#64748b", fontSize: 12 }}>
                  Claim total
                </div>
                <strong data-testid="claim-total">
                  {money(calculatedTotal, currency)}
                </strong>
              </div>
              <div>
                <div style={{ color: "#64748b", fontSize: 12 }}>
                  USD equivalent
                </div>
                <strong data-testid="claim-usd-total">
                  {money(calculatedUsd)}
                </strong>
              </div>
            </div>

            <div
              data-testid="policy-message"
              aria-live="polite"
              style={{
                gridColumn: "1 / -1",
                color: policyErrors.length ? "#b91c1c" : "#047857",
                fontSize: 13,
              }}
            >
              {policyErrors.length
                ? policyErrors.join(" ")
                : `Within ${category} policy limit of ${money(LIMITS[category])} USD.`}
            </div>

            {formError && (
              <div
                role="alert"
                style={{ gridColumn: "1 / -1", color: "#b91c1c", fontSize: 13 }}
              >
                {formError}
              </div>
            )}

            <div style={{ gridColumn: "1 / -1" }}>
              <button
                data-testid="submit-claim"
                type="submit"
                style={{ ...buttonStyle, background: "#1d4ed8", color: "#fff" }}
              >
                Submit expense claim
              </button>
            </div>
          </form>
        </section>

        <section style={panelStyle}>
          <h2 style={{ fontSize: 18, marginTop: 0 }}>All expense claims</h2>

          <div data-testid="claim-list" style={{ display: "grid", gap: 12 }}>
            {claims.map((claim) => (
              <article
                key={claim.id}
                style={{
                  border: "1px solid #e2e8f0",
                  borderRadius: 9,
                  padding: 14,
                  display: "grid",
                  gridTemplateColumns:
                    "minmax(180px, 1fr) minmax(180px, 1fr) auto",
                  gap: 12,
                  alignItems: "center",
                }}
              >
                <div>
                  <strong>{claim.description}</strong>
                  <div style={{ fontSize: 12, color: "#64748b", marginTop: 5 }}>
                    {claim.id} · {claim.employee} · {claim.category}
                  </div>
                  <div style={{ fontSize: 12, color: "#64748b" }}>
                    {claim.date}
                  </div>
                  <div style={{ fontSize: 12, color: "#64748b" }}>
                    Receipt: {claim.receipt || "Not attached"}
                  </div>
                  {claim.rejectionReason && (
                    <div style={{ fontSize: 12, color: "#b91c1c" }}>
                      Reason: {claim.rejectionReason}
                    </div>
                  )}
                </div>

                <ClaimAmounts claim={claim} />

                <div>
                  <span style={statusStyle(claim.status)}>{claim.status}</span>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section style={panelStyle}>
          <h2 style={{ fontSize: 18, marginTop: 0 }}>Approval queue</h2>

          <div
            data-testid="approval-queue"
            style={{ display: "grid", gap: 12 }}
          >
            {submittedClaims.length === 0 && (
              <p style={{ color: "#64748b" }}>No claims awaiting approval.</p>
            )}

            {submittedClaims.map((claim) => (
              <div
                key={claim.id}
                style={{
                  border: "1px solid #e2e8f0",
                  borderRadius: 9,
                  padding: 14,
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 12,
                  flexWrap: "wrap",
                }}
              >
                <div>
                  <strong>
                    {claim.id} · {claim.description}
                  </strong>
                  <div style={{ fontSize: 13, color: "#64748b", marginTop: 5 }}>
                    {claim.employee} · {claim.category} ·{" "}
                    {money(claim.usdTotal)}
                  </div>
                  <div style={{ fontSize: 12, color: "#64748b" }}>
                    Receipt: {claim.receipt || "Not attached"}
                  </div>
                </div>

                <div style={{ display: "flex", gap: 8 }}>
                  <button
                    data-testid="approve-claim"
                    onClick={() => approveClaim(claim)}
                    style={{
                      ...buttonStyle,
                      background: "#047857",
                      color: "#fff",
                    }}
                  >
                    Approve
                  </button>
                  <button
                    data-testid="reject-claim"
                    onClick={() => openRejection(claim)}
                    style={{
                      ...buttonStyle,
                      background: "#fee2e2",
                      color: "#991b1b",
                    }}
                  >
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>

          {rejectionTarget && (
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Reject expense claim"
              style={{
                marginTop: 16,
                border: "1px solid #fecaca",
                borderRadius: 9,
                padding: 14,
                background: "#fffafa",
                display: "grid",
                gap: 10,
              }}
            >
              <strong>Reject {rejectionTarget}</strong>
              <Field label="Rejection reason">
                <textarea
                  data-testid="rejection-reason"
                  value={rejectionReason}
                  onChange={(event) => setRejectionReason(event.target.value)}
                  rows={3}
                  style={inputStyle}
                />
              </Field>

              {rejectionError && (
                <div role="alert" style={{ color: "#b91c1c", fontSize: 13 }}>
                  {rejectionError}
                </div>
              )}

              <div style={{ display: "flex", gap: 8 }}>
                <button
                  data-testid="confirm-rejection"
                  onClick={confirmRejection}
                  style={{
                    ...buttonStyle,
                    background: "#b91c1c",
                    color: "#fff",
                  }}
                >
                  Confirm rejection
                </button>
                <button
                  onClick={() => setRejectionTarget(null)}
                  style={{
                    ...buttonStyle,
                    background: "#e2e8f0",
                    color: "#334155",
                  }}
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </section>

        <section style={panelStyle}>
          <h2 style={{ fontSize: 18, marginTop: 0 }}>Reimbursements</h2>

          <div
            data-testid="reimbursement-list"
            style={{ display: "grid", gap: 10 }}
          >
            {approvedClaims.length === 0 && reimbursedClaims.length === 0 && (
              <p style={{ color: "#64748b" }}>
                No approved claims to reimburse.
              </p>
            )}

            {[...approvedClaims, ...reimbursedClaims].map((claim) => (
              <div
                key={claim.id}
                style={{
                  border: "1px solid #e2e8f0",
                  borderRadius: 9,
                  padding: 13,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 12,
                  flexWrap: "wrap",
                }}
              >
                <div>
                  <strong>
                    {claim.id} · {claim.employee}
                  </strong>
                  <div style={{ fontSize: 13, color: "#64748b" }}>
                    {claim.description} · {money(claim.usdTotal)}
                  </div>
                  <span style={statusStyle(claim.status)}>{claim.status}</span>
                </div>

                {claim.status === "Approved" && (
                  <button
                    data-testid="mark-reimbursed"
                    onClick={() => markReimbursed(claim)}
                    style={{
                      ...buttonStyle,
                      background: "#1d4ed8",
                      color: "#fff",
                    }}
                  >
                    Mark reimbursed
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>

        <section style={panelStyle}>
          <h2 style={{ fontSize: 18, marginTop: 0 }}>Audit history</h2>

          <div data-testid="audit-history" style={{ display: "grid", gap: 10 }}>
            {audit.map((entry) => (
              <div
                key={entry.id}
                style={{
                  borderBottom: "1px solid #e2e8f0",
                  paddingBottom: 10,
                  display: "grid",
                  gridTemplateColumns:
                    "minmax(130px, 1fr) minmax(130px, 1fr) 2fr",
                  gap: 10,
                  fontSize: 13,
                }}
              >
                <strong>{entry.claimId}</strong>
                <span>{entry.action}</span>
                <span>
                  {entry.detail} · {entry.actor} · {entry.timestamp}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}

export { App };
