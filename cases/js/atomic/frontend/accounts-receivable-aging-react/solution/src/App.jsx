import React, { useMemo, useState } from "react";

export const MOCK_INVOICES = [
  {
    id: "INV-1001",
    customer: "Northwind Traders",
    invoiceDate: "2026-11-10",
    dueDate: "2026-12-10",
    amountCents: 120000,
  },
  {
    id: "INV-1002",
    customer: "Bluebird Logistics",
    invoiceDate: "2026-10-20",
    dueDate: "2026-11-20",
    amountCents: 80000,
  },
  {
    id: "INV-1003",
    customer: "Northwind Traders",
    invoiceDate: "2026-09-25",
    dueDate: "2026-10-25",
    amountCents: 60000,
  },
  {
    id: "INV-1004",
    customer: "Summit Retail",
    invoiceDate: "2026-08-20",
    dueDate: "2026-09-20",
    amountCents: 40000,
  },
  {
    id: "INV-1005",
    customer: "Bluebird Logistics",
    invoiceDate: "2026-07-20",
    dueDate: "2026-08-20",
    amountCents: 100000,
  },
  {
    id: "INV-1006",
    customer: "Summit Retail",
    invoiceDate: "2026-10-01",
    dueDate: "2026-11-01",
    amountCents: 50000,
  },
];

export const MOCK_PAYMENTS = [
  {
    id: "PAY-001",
    invoiceId: "INV-1001",
    paymentDate: "2026-11-25",
    amountCents: 20000,
  },
  {
    id: "PAY-002",
    invoiceId: "INV-1002",
    paymentDate: "2026-11-01",
    amountCents: 15000,
  },
  {
    id: "PAY-003",
    invoiceId: "INV-1002",
    paymentDate: "2026-11-15",
    amountCents: 15000,
  },
  {
    id: "PAY-004",
    invoiceId: "INV-1004",
    paymentDate: "2026-09-10",
    amountCents: 10000,
  },
  {
    id: "PAY-005",
    invoiceId: "INV-1006",
    paymentDate: "2026-10-20",
    amountCents: 30000,
  },
  {
    id: "PAY-006",
    invoiceId: "INV-1006",
    paymentDate: "2026-10-28",
    amountCents: 20000,
  },
];

const isObject = (value) =>
  value !== null && typeof value === "object" && !Array.isArray(value);

function parseIsoDate(value, label) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new Error(`${label} must be a valid ISO date (YYYY-MM-DD).`);
  }

  const timestamp = Date.parse(`${value}T00:00:00.000Z`);

  if (
    !Number.isFinite(timestamp) ||
    new Date(timestamp).toISOString().slice(0, 10) !== value
  ) {
    throw new Error(`${label} must be a valid ISO calendar date.`);
  }

  return timestamp;
}

function requireText(value, label) {
  if (typeof value !== "string" || !value.trim()) {
    throw new Error(`${label} must be a non-empty string.`);
  }
}

function requirePositiveCents(value, label) {
  if (!Number.isSafeInteger(value) || value <= 0) {
    throw new Error(`${label} must be a positive integer number of cents.`);
  }
}

function validateInputs(invoices, payments, asOfDate) {
  if (!Array.isArray(invoices)) {
    throw new Error("Invoices must be an array.");
  }

  if (!Array.isArray(payments)) {
    throw new Error("Payments must be an array.");
  }

  const asOfTimestamp = parseIsoDate(asOfDate, "As-of date");
  const invoiceIds = new Set();

  invoices.forEach((invoice, index) => {
    if (!isObject(invoice)) {
      throw new Error(`Invoice at index ${index} must be an object.`);
    }

    requireText(invoice.id, `Invoice at index ${index} ID`);
    requireText(invoice.customer, `Invoice ${invoice.id} customer`);
    const invoiceTimestamp = parseIsoDate(
      invoice.invoiceDate,
      `Invoice ${invoice.id} invoiceDate`,
    );
    const dueTimestamp = parseIsoDate(
      invoice.dueDate,
      `Invoice ${invoice.id} dueDate`,
    );

    if (dueTimestamp < invoiceTimestamp) {
      throw new Error(
        `Invoice ${invoice.id} due date cannot precede its invoice date.`,
      );
    }

    requirePositiveCents(
      invoice.amountCents,
      `Invoice ${invoice.id} amountCents`,
    );

    if (invoiceIds.has(invoice.id)) {
      throw new Error(`Duplicate invoice ID "${invoice.id}".`);
    }

    invoiceIds.add(invoice.id);
  });

  const paymentIds = new Set();

  payments.forEach((payment, index) => {
    if (!isObject(payment)) {
      throw new Error(`Payment at index ${index} must be an object.`);
    }

    requireText(payment.id, `Payment at index ${index} ID`);
    requireText(payment.invoiceId, `Payment ${payment.id} invoiceId`);

    if (paymentIds.has(payment.id)) {
      throw new Error(`Duplicate payment ID "${payment.id}".`);
    }

    paymentIds.add(payment.id);

    const invoice = invoices.find((item) => item.id === payment.invoiceId);
    if (!invoice) {
      throw new Error(
        `Payment ${payment.id} references unknown invoice "${payment.invoiceId}".`,
      );
    }

    const paymentTimestamp = parseIsoDate(
      payment.paymentDate,
      `Payment ${payment.id} paymentDate`,
    );
    const invoiceTimestamp = parseIsoDate(
      invoice.invoiceDate,
      `Invoice ${invoice.id} invoiceDate`,
    );

    if (paymentTimestamp < invoiceTimestamp) {
      throw new Error(
        `Payment ${payment.id} cannot precede invoice ${invoice.id}.`,
      );
    }

    requirePositiveCents(
      payment.amountCents,
      `Payment ${payment.id} amountCents`,
    );
  });

  return asOfTimestamp;
}

function getAgingStatus(daysOverdue, outstandingCents) {
  if (outstandingCents === 0) return "PAID";
  if (daysOverdue === 0) return "CURRENT";
  if (daysOverdue <= 30) return "DAYS_1_30";
  if (daysOverdue <= 60) return "DAYS_31_60";
  if (daysOverdue <= 90) return "DAYS_61_90";
  return "DAYS_OVER_90";
}

export function calculateReceivablesAging(invoices, payments, asOfDate) {
  const asOfTimestamp = validateInputs(invoices, payments, asOfDate);

  const paymentTotals = new Map();

  payments.forEach((payment) => {
    paymentTotals.set(
      payment.invoiceId,
      (paymentTotals.get(payment.invoiceId) || 0) + payment.amountCents,
    );
  });

  const results = invoices.map((invoice) => {
    const paidCents = paymentTotals.get(invoice.id) || 0;
    const outstandingCents = Math.max(invoice.amountCents - paidCents, 0);
    const dueTimestamp = parseIsoDate(
      invoice.dueDate,
      `Invoice ${invoice.id} dueDate`,
    );
    const daysOverdue = Math.max(
      0,
      Math.floor((asOfTimestamp - dueTimestamp) / 86400000),
    );
    const status = getAgingStatus(daysOverdue, outstandingCents);

    return {
      id: invoice.id,
      customer: invoice.customer,
      invoiceDate: invoice.invoiceDate,
      dueDate: invoice.dueDate,
      amountCents: invoice.amountCents,
      paidCents,
      outstandingCents,
      daysOverdue,
      status,
    };
  });

  const summary = {
    invoiceCount: results.length,
    paidCount: 0,
    outstandingCount: 0,
    totalInvoicedCents: 0,
    totalPaidCents: 0,
    totalOutstandingCents: 0,
    currentCents: 0,
    days1To30Cents: 0,
    days31To60Cents: 0,
    days61To90Cents: 0,
    over90DaysCents: 0,
  };

  results.forEach((invoice) => {
    summary.totalInvoicedCents += invoice.amountCents;
    summary.totalPaidCents += invoice.paidCents;
    summary.totalOutstandingCents += invoice.outstandingCents;

    if (invoice.status === "PAID") {
      summary.paidCount += 1;
      return;
    }

    summary.outstandingCount += 1;

    switch (invoice.status) {
      case "CURRENT":
        summary.currentCents += invoice.outstandingCents;
        break;
      case "DAYS_1_30":
        summary.days1To30Cents += invoice.outstandingCents;
        break;
      case "DAYS_31_60":
        summary.days31To60Cents += invoice.outstandingCents;
        break;
      case "DAYS_61_90":
        summary.days61To90Cents += invoice.outstandingCents;
        break;
      case "DAYS_OVER_90":
        summary.over90DaysCents += invoice.outstandingCents;
        break;
      default:
        break;
    }
  });

  return {
    asOfDate,
    invoices: results,
    summary,
  };
}

const STATUS_LABELS = {
  ALL: "All statuses",
  PAID: "Paid",
  CURRENT: "Current",
  DAYS_1_30: "1–30 days overdue",
  DAYS_31_60: "31–60 days overdue",
  DAYS_61_90: "61–90 days overdue",
  DAYS_OVER_90: "Over 90 days overdue",
};

const INITIAL_AS_OF_DATE = "2026-12-04";

const money = (cents) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(cents / 100);

const styles = {
  page: {
    minHeight: "100vh",
    background: "#f3f5f8",
    color: "#172033",
    fontFamily: "Inter, system-ui, sans-serif",
    padding: "32px 20px",
  },
  container: { maxWidth: 1180, margin: "0 auto" },
  header: { marginBottom: 24 },
  eyebrow: {
    color: "#64748b",
    fontSize: 12,
    fontWeight: 700,
    letterSpacing: 1.2,
    textTransform: "uppercase",
  },
  title: { fontSize: 28, margin: "8px 0", letterSpacing: -0.7 },
  muted: { color: "#64748b", fontSize: 14 },
  panel: {
    background: "#fff",
    border: "1px solid #e2e8f0",
    borderRadius: 12,
    padding: 20,
    marginBottom: 18,
  },
  label: {
    display: "block",
    color: "#64748b",
    fontSize: 12,
    fontWeight: 700,
    marginBottom: 7,
  },
  input: {
    padding: "10px 12px",
    border: "1px solid #cbd5e1",
    borderRadius: 8,
    background: "#fff",
    color: "#172033",
    fontSize: 14,
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
    gap: 12,
  },
  metric: {
    border: "1px solid #e2e8f0",
    borderRadius: 10,
    padding: 14,
    background: "#fff",
  },
  metricLabel: { color: "#64748b", fontSize: 12, fontWeight: 600 },
  metricValue: { fontSize: 22, fontWeight: 750, marginTop: 7 },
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
    padding: "13px 10px",
    borderBottom: "1px solid #edf1f5",
    whiteSpace: "nowrap",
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
};

function Metric({ label, value, testId }) {
  return (
    <div style={styles.metric}>
      <div style={styles.metricLabel}>{label}</div>
      <div style={styles.metricValue} data-testid={testId}>
        {value}
      </div>
    </div>
  );
}

function StatusPill({ status, testId }) {
  const paid = status === "PAID";
  const current = status === "CURRENT";

  return (
    <span
      data-testid={testId}
      style={{
        display: "inline-block",
        padding: "5px 9px",
        borderRadius: 20,
        fontSize: 11,
        fontWeight: 750,
        background: paid ? "#dcfce7" : current ? "#dbeafe" : "#fff1e6",
        color: paid ? "#166534" : current ? "#1d4ed8" : "#9a3412",
      }}
    >
      {STATUS_LABELS[status]}
    </span>
  );
}

export function App() {
  const [asOfDate, setAsOfDate] = useState(INITIAL_AS_OF_DATE);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [outstandingOnly, setOutstandingOnly] = useState(false);

  const result = useMemo(
    () => calculateReceivablesAging(MOCK_INVOICES, MOCK_PAYMENTS, asOfDate),
    [asOfDate],
  );

  const visibleInvoices = result.invoices.filter((invoice) => {
    const searchMatch =
      invoice.id.toLowerCase().includes(search.trim().toLowerCase()) ||
      invoice.customer.toLowerCase().includes(search.trim().toLowerCase());

    const statusMatch =
      statusFilter === "ALL" || invoice.status === statusFilter;

    const outstandingMatch = !outstandingOnly || invoice.outstandingCents > 0;

    return searchMatch && statusMatch && outstandingMatch;
  });

  function resetFilters() {
    setAsOfDate(INITIAL_AS_OF_DATE);
    setSearch("");
    setStatusFilter("ALL");
    setOutstandingOnly(false);
  }

  const summary = result.summary;

  return (
    <main style={styles.page} data-testid="accounts-receivable-dashboard">
      <div style={styles.container}>
        <header style={styles.header}>
          <div style={styles.eyebrow}>Finance / Receivables</div>
          <h1 style={styles.title}>Accounts Receivable Aging</h1>
          <p style={styles.muted}>
            Monitor outstanding invoices, payment progress, and overdue
            balances.
          </p>
        </header>

        <section style={styles.panel}>
          <div
            style={{
              display: "flex",
              alignItems: "end",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: 16,
            }}
          >
            <div>
              <label style={styles.label} htmlFor="as-of-date">
                Aging as of
              </label>
              <input
                id="as-of-date"
                data-testid="as-of-date"
                type="date"
                value={asOfDate}
                onChange={(event) => setAsOfDate(event.target.value)}
                style={styles.input}
              />
            </div>

            <button
              type="button"
              data-testid="reset-filters"
              onClick={resetFilters}
              style={styles.button}
            >
              Reset filters
            </button>
          </div>
        </section>

        <section style={styles.panel} data-testid="aging-buckets">
          <h2 style={{ fontSize: 17, margin: "0 0 15px" }}>
            Outstanding aging
          </h2>
          <div style={styles.grid}>
            <Metric
              label="Current"
              value={money(summary.currentCents)}
              testId="bucket-current"
            />
            <Metric
              label="1–30 days"
              value={money(summary.days1To30Cents)}
              testId="bucket-1-30"
            />
            <Metric
              label="31–60 days"
              value={money(summary.days31To60Cents)}
              testId="bucket-31-60"
            />
            <Metric
              label="61–90 days"
              value={money(summary.days61To90Cents)}
              testId="bucket-61-90"
            />
            <Metric
              label="Over 90 days"
              value={money(summary.over90DaysCents)}
              testId="bucket-over-90"
            />
          </div>
        </section>

        <section style={styles.panel}>
          <h2 style={{ fontSize: 17, margin: "0 0 15px" }}>
            Receivables overview
          </h2>
          <div style={styles.grid}>
            <Metric
              label="Invoices"
              value={summary.invoiceCount}
              testId="invoice-count"
            />
            <Metric
              label="Paid invoices"
              value={summary.paidCount}
              testId="paid-count"
            />
            <Metric
              label="Outstanding invoices"
              value={summary.outstandingCount}
              testId="outstanding-count"
            />
            <Metric
              label="Total invoiced"
              value={money(summary.totalInvoicedCents)}
              testId="total-invoiced"
            />
            <Metric
              label="Total payments"
              value={money(summary.totalPaidCents)}
              testId="total-paid"
            />
            <Metric
              label="Total outstanding"
              value={money(summary.totalOutstandingCents)}
              testId="outstanding-total"
            />
          </div>
        </section>

        <section style={styles.panel}>
          <h2 style={{ fontSize: 17, margin: "0 0 15px" }}>Invoice filters</h2>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
              gap: 14,
              alignItems: "end",
            }}
          >
            <div>
              <label style={styles.label} htmlFor="customer-search">
                Customer or invoice
              </label>
              <input
                id="customer-search"
                data-testid="customer-search"
                type="search"
                placeholder="Search customer or invoice ID"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                style={{
                  ...styles.input,
                  width: "100%",
                  boxSizing: "border-box",
                }}
              />
            </div>

            <div>
              <label style={styles.label} htmlFor="aging-status-filter">
                Aging status
              </label>
              <select
                id="aging-status-filter"
                data-testid="aging-status-filter"
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
                style={{ ...styles.input, width: "100%" }}
              >
                {Object.entries(STATUS_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <label
              style={{
                display: "flex",
                alignItems: "center",
                gap: 9,
                fontSize: 13,
                color: "#334155",
                paddingBottom: 10,
              }}
            >
              <input
                type="checkbox"
                data-testid="outstanding-only-filter"
                checked={outstandingOnly}
                onChange={(event) => setOutstandingOnly(event.target.checked)}
              />
              Outstanding invoices only
            </label>
          </div>
        </section>

        <section style={styles.panel} data-testid="invoice-table">
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 10,
              marginBottom: 14,
            }}
          >
            <h2 style={{ fontSize: 17, margin: 0 }}>Invoices</h2>
            <span style={styles.muted}>
              Showing {visibleInvoices.length} of {result.invoices.length}
            </span>
          </div>

          {visibleInvoices.length > 0 ? (
            <div style={styles.tableWrap}>
              <table style={styles.table}>
                <thead>
                  <tr>
                    {[
                      "Invoice",
                      "Customer",
                      "Due date",
                      "Days overdue",
                      "Invoice amount",
                      "Paid",
                      "Outstanding",
                      "Status",
                    ].map((heading) => (
                      <th style={styles.th} key={heading}>
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {visibleInvoices.map((invoice) => (
                    <tr
                      key={invoice.id}
                      data-testid={`invoice-row-${invoice.id}`}
                    >
                      <td style={styles.td}>
                        <strong>{invoice.id}</strong>
                      </td>
                      <td style={styles.td}>{invoice.customer}</td>
                      <td style={styles.td}>{invoice.dueDate}</td>
                      <td style={styles.td}>
                        {invoice.status === "PAID" ? "—" : invoice.daysOverdue}
                      </td>
                      <td style={styles.td}>{money(invoice.amountCents)}</td>
                      <td
                        style={styles.td}
                        data-testid={`invoice-paid-${invoice.id}`}
                      >
                        {money(invoice.paidCents)}
                      </td>
                      <td
                        style={styles.td}
                        data-testid={`invoice-outstanding-${invoice.id}`}
                      >
                        {money(invoice.outstandingCents)}
                      </td>
                      <td style={styles.td}>
                        <StatusPill
                          status={invoice.status}
                          testId={`invoice-status-${invoice.id}`}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p data-testid="empty-invoices" style={styles.muted}>
              No invoices match the selected filters.
            </p>
          )}
        </section>
      </div>
    </main>
  );
}
