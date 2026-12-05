import React, { useMemo, useState } from "react";

export const MOCK_PURCHASE_ORDERS = [
  {
    id: "PO-2026-001",
    supplier: "Northstar Office Supplies",
    lines: [
      {
        id: "POL-001",
        sku: "PAPER-A4",
        description: "A4 copy paper",
        orderedQty: 100,
        unitPriceCents: 450,
      },
      {
        id: "POL-002",
        sku: "PEN-BLUE",
        description: "Blue ballpoint pens",
        orderedQty: 200,
        unitPriceCents: 125,
      },
      {
        id: "POL-003",
        sku: "FOLDER-RED",
        description: "Red document folders",
        orderedQty: 50,
        unitPriceCents: 300,
      },
      {
        id: "POL-004",
        sku: "TONER-BK",
        description: "Black printer toner",
        orderedQty: 10,
        unitPriceCents: 4250,
      },
      {
        id: "POL-005",
        sku: "STAPLER-M",
        description: "Metal staplers",
        orderedQty: 20,
        unitPriceCents: 850,
      },
    ],
  },
  {
    id: "PO-2026-002",
    supplier: "Metro Technology Partners",
    lines: [
      {
        id: "POL-101",
        sku: "USB-C-01",
        description: "USB-C cables",
        orderedQty: 40,
        unitPriceCents: 799,
      },
      {
        id: "POL-102",
        sku: "MOUSE-WL",
        description: "Wireless mouse",
        orderedQty: 25,
        unitPriceCents: 1599,
      },
      {
        id: "POL-103",
        sku: "KEYBOARD",
        description: "USB keyboard",
        orderedQty: 15,
        unitPriceCents: 2499,
      },
    ],
  },
];

export const MOCK_RECEIPTS = [
  {
    id: "GR-001",
    purchaseOrderId: "PO-2026-001",
    receivedAt: "2026-11-28",
    lines: [
      { purchaseOrderLineId: "POL-001", sku: "PAPER-A4", quantity: 60 },
      { purchaseOrderLineId: "POL-002", sku: "PEN-BLUE", quantity: 200 },
      { purchaseOrderLineId: "POL-003", sku: "FOLDER-RED", quantity: 50 },
      { purchaseOrderLineId: "POL-004", sku: "TONER-BK", quantity: 10 },
      { purchaseOrderLineId: "POL-005", sku: "STAPLER-M", quantity: 20 },
    ],
  },
  {
    id: "GR-002",
    purchaseOrderId: "PO-2026-001",
    receivedAt: "2026-11-30",
    lines: [{ purchaseOrderLineId: "POL-001", sku: "PAPER-A4", quantity: 40 }],
  },
  {
    id: "GR-003",
    purchaseOrderId: "PO-2026-002",
    receivedAt: "2026-12-01",
    lines: [
      { purchaseOrderLineId: "POL-101", sku: "USB-C-01", quantity: 40 },
      { purchaseOrderLineId: "POL-102", sku: "MOUSE-WL", quantity: 20 },
      { purchaseOrderLineId: "POL-103", sku: "KEYBOARD", quantity: 15 },
    ],
  },
];

export const MOCK_INVOICES = [
  {
    id: "INV-001",
    purchaseOrderId: "PO-2026-001",
    invoiceDate: "2026-12-01",
    lines: [
      {
        purchaseOrderLineId: "POL-001",
        sku: "PAPER-A4",
        quantity: 100,
        unitPriceCents: 450,
      },
      {
        purchaseOrderLineId: "POL-002",
        sku: "PEN-BLUE",
        quantity: 200,
        unitPriceCents: 135,
      },
      {
        purchaseOrderLineId: "POL-003",
        sku: "FOLDER-RED",
        quantity: 50,
        unitPriceCents: 300,
      },
      {
        purchaseOrderLineId: "POL-004",
        sku: "TONER-BK",
        quantity: 10,
        unitPriceCents: 4250,
      },
    ],
  },
  {
    id: "INV-002",
    purchaseOrderId: "PO-2026-001",
    invoiceDate: "2026-12-02",
    lines: [
      {
        purchaseOrderLineId: "POL-005",
        sku: "STAPLER-M",
        quantity: 18,
        unitPriceCents: 850,
      },
    ],
  },
  {
    id: "INV-003",
    purchaseOrderId: "PO-2026-002",
    invoiceDate: "2026-12-02",
    lines: [
      {
        purchaseOrderLineId: "POL-101",
        sku: "USB-C-01",
        quantity: 40,
        unitPriceCents: 799,
      },
      {
        purchaseOrderLineId: "POL-102",
        sku: "MOUSE-WL",
        quantity: 25,
        unitPriceCents: 1599,
      },
    ],
  },
];

const isObject = (value) =>
  value !== null && typeof value === "object" && !Array.isArray(value);

const requireText = (value, label) => {
  if (typeof value !== "string" || !value.trim()) {
    throw new Error(`${label} must be a non-empty string.`);
  }
};

const requirePositiveNumber = (value, label) => {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) {
    throw new Error(`${label} must be a finite positive number.`);
  }
};

const requireCents = (value, label) => {
  if (!Number.isInteger(value) || value < 0) {
    throw new Error(`${label} must be a non-negative integer number of cents.`);
  }
};

function validateDocuments(documents, type) {
  if (!Array.isArray(documents)) {
    throw new Error(`${type} must be an array.`);
  }

  const documentIds = new Set();

  documents.forEach((document, index) => {
    if (!isObject(document)) {
      throw new Error(`${type}[${index}] must be an object.`);
    }

    requireText(document.id, `${type}[${index}].id`);
    requireText(document.purchaseOrderId, `${type}[${index}].purchaseOrderId`);

    if (documentIds.has(document.id)) {
      throw new Error(
        `${type} contains duplicate document ID "${document.id}".`,
      );
    }
    documentIds.add(document.id);

    if (!Array.isArray(document.lines)) {
      throw new Error(`${type}[${index}].lines must be an array.`);
    }

    document.lines.forEach((line, lineIndex) => {
      if (!isObject(line)) {
        throw new Error(
          `${type}[${index}].lines[${lineIndex}] must be an object.`,
        );
      }

      requireText(
        line.purchaseOrderLineId,
        `${type}[${index}].lines[${lineIndex}].purchaseOrderLineId`,
      );
      requireText(line.sku, `${type}[${index}].lines[${lineIndex}].sku`);
      requirePositiveNumber(
        line.quantity,
        `${type}[${index}].lines[${lineIndex}].quantity`,
      );

      if (type === "invoices") {
        requireCents(
          line.unitPriceCents,
          `${type}[${index}].lines[${lineIndex}].unitPriceCents`,
        );
      }
    });
  });
}

function validatePurchaseOrder(purchaseOrder) {
  if (!isObject(purchaseOrder)) {
    throw new Error("Purchase order must be an object.");
  }

  requireText(purchaseOrder.id, "Purchase order ID");

  if (!Array.isArray(purchaseOrder.lines)) {
    throw new Error("Purchase order lines must be an array.");
  }

  const lineIds = new Set();
  const lineSkus = new Set();

  purchaseOrder.lines.forEach((line, index) => {
    if (!isObject(line)) {
      throw new Error(`Purchase order line ${index} must be an object.`);
    }

    requireText(line.id, `Purchase order line ${index} ID`);
    requireText(line.sku, `Purchase order line ${index} SKU`);
    requireText(line.description, `Purchase order line ${index} description`);
    requirePositiveNumber(
      line.orderedQty,
      `Purchase order line ${line.id} orderedQty`,
    );
    requireCents(
      line.unitPriceCents,
      `Purchase order line ${line.id} unitPriceCents`,
    );

    if (lineIds.has(line.id)) {
      throw new Error(`Duplicate purchase order line ID "${line.id}".`);
    }
    if (lineSkus.has(line.sku)) {
      throw new Error(`Duplicate purchase order SKU "${line.sku}".`);
    }

    lineIds.add(line.id);
    lineSkus.add(line.sku);
  });
}

export function reconcilePurchaseOrder(purchaseOrder, receipts, invoices) {
  validatePurchaseOrder(purchaseOrder);
  validateDocuments(receipts, "receipts");
  validateDocuments(invoices, "invoices");

  const relevantReceipts = receipts.filter(
    (receipt) => receipt.purchaseOrderId === purchaseOrder.id,
  );
  const relevantInvoices = invoices.filter(
    (invoice) => invoice.purchaseOrderId === purchaseOrder.id,
  );

  const lines = purchaseOrder.lines.map((purchaseLine) => {
    const receiptLines = relevantReceipts.flatMap((receipt) =>
      receipt.lines.filter(
        (line) =>
          line.purchaseOrderLineId === purchaseLine.id &&
          line.sku === purchaseLine.sku,
      ),
    );

    const invoiceLines = relevantInvoices.flatMap((invoice) =>
      invoice.lines.filter(
        (line) =>
          line.purchaseOrderLineId === purchaseLine.id &&
          line.sku === purchaseLine.sku,
      ),
    );

    const receivedQty = receiptLines.reduce(
      (sum, line) => sum + line.quantity,
      0,
    );
    const invoicedQty = invoiceLines.reduce(
      (sum, line) => sum + line.quantity,
      0,
    );
    const hasReceipt = receiptLines.length > 0;
    const hasInvoice = invoiceLines.length > 0;

    const invoicePrices = [
      ...new Set(invoiceLines.map((line) => line.unitPriceCents)),
    ];
    const invoiceUnitPriceCents =
      invoicePrices.length > 0 ? invoicePrices[0] : null;

    const quantityVariance =
      receivedQty !== purchaseLine.orderedQty || invoicedQty !== receivedQty;

    const priceVariance =
      hasInvoice &&
      (invoicePrices.length > 1 ||
        invoicePrices.some((price) => price !== purchaseLine.unitPriceCents));

    let status;

    if (!hasReceipt && !hasInvoice) status = "MISSING_BOTH";
    else if (!hasReceipt) status = "MISSING_RECEIPT";
    else if (!hasInvoice) status = "MISSING_INVOICE";
    else if (quantityVariance && priceVariance) status = "BOTH_VARIANCES";
    else if (quantityVariance) status = "QUANTITY_VARIANCE";
    else if (priceVariance) status = "PRICE_VARIANCE";
    else status = "MATCHED";

    const orderedAmountCents = Math.round(
      purchaseLine.orderedQty * purchaseLine.unitPriceCents,
    );
    const receivedAmountCents = Math.round(
      receivedQty * purchaseLine.unitPriceCents,
    );
    const invoicedAmountCents = invoiceLines.reduce(
      (sum, line) => sum + Math.round(line.quantity * line.unitPriceCents),
      0,
    );

    return {
      purchaseOrderLineId: purchaseLine.id,
      sku: purchaseLine.sku,
      description: purchaseLine.description,
      orderedQty: purchaseLine.orderedQty,
      receivedQty,
      invoicedQty,
      unitPriceCents: purchaseLine.unitPriceCents,
      invoiceUnitPriceCents,
      orderedAmountCents,
      receivedAmountCents,
      invoicedAmountCents,
      quantityVariance,
      priceVariance,
      status,
    };
  });

  const summary = {
    totalLines: lines.length,
    matched: 0,
    quantityVariance: 0,
    priceVariance: 0,
    bothVariances: 0,
    missingReceipt: 0,
    missingInvoice: 0,
    missingBoth: 0,
    totalOrderedAmountCents: 0,
    totalReceivedAmountCents: 0,
    totalInvoicedAmountCents: 0,
  };

  lines.forEach((line) => {
    if (line.status === "MATCHED") summary.matched += 1;
    if (line.status === "QUANTITY_VARIANCE") summary.quantityVariance += 1;
    if (line.status === "PRICE_VARIANCE") summary.priceVariance += 1;
    if (line.status === "BOTH_VARIANCES") summary.bothVariances += 1;
    if (line.status === "MISSING_RECEIPT") summary.missingReceipt += 1;
    if (line.status === "MISSING_INVOICE") summary.missingInvoice += 1;
    if (line.status === "MISSING_BOTH") summary.missingBoth += 1;

    summary.totalOrderedAmountCents += line.orderedAmountCents;
    summary.totalReceivedAmountCents += line.receivedAmountCents;
    summary.totalInvoicedAmountCents += line.invoicedAmountCents;
  });

  return {
    purchaseOrderId: purchaseOrder.id,
    lines,
    summary,
  };
}

const STATUS_LABELS = {
  MATCHED: "Matched",
  QUANTITY_VARIANCE: "Quantity variance",
  PRICE_VARIANCE: "Price variance",
  BOTH_VARIANCES: "Both variances",
  MISSING_RECEIPT: "Missing receipt",
  MISSING_INVOICE: "Missing invoice",
  MISSING_BOTH: "Missing receipt & invoice",
};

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
  field: {
    display: "block",
    fontSize: 12,
    color: "#64748b",
    fontWeight: 700,
    marginBottom: 7,
  },
  select: {
    width: "100%",
    maxWidth: 360,
    padding: "11px 12px",
    border: "1px solid #cbd5e1",
    borderRadius: 8,
    background: "#fff",
    color: "#172033",
    fontSize: 14,
  },
  button: {
    padding: "10px 15px",
    border: 0,
    borderRadius: 8,
    background: "#253d72",
    color: "#fff",
    fontWeight: 700,
    cursor: "pointer",
  },
  secondaryButton: {
    padding: "10px 15px",
    border: "1px solid #cbd5e1",
    borderRadius: 8,
    background: "#fff",
    color: "#334155",
    fontWeight: 700,
    cursor: "pointer",
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(145px, 1fr))",
    gap: 12,
  },
  metric: {
    border: "1px solid #e2e8f0",
    borderRadius: 10,
    padding: 14,
    background: "#fff",
  },
  metricLabel: { color: "#64748b", fontSize: 12, fontWeight: 600 },
  metricValue: { fontSize: 25, fontWeight: 750, marginTop: 7 },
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
};

function StatusPill({ status, testId }) {
  const matched = status === "MATCHED";
  return (
    <span
      data-testid={testId}
      style={{
        display: "inline-block",
        padding: "5px 8px",
        borderRadius: 20,
        fontSize: 11,
        fontWeight: 750,
        background: matched ? "#dcfce7" : "#fff1e6",
        color: matched ? "#166534" : "#9a3412",
      }}
    >
      {STATUS_LABELS[status]}
    </span>
  );
}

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

export function App() {
  const [selectedId, setSelectedId] = useState(MOCK_PURCHASE_ORDERS[0].id);
  const [filter, setFilter] = useState("ALL");
  const [hasReconciled, setHasReconciled] = useState(true);

  const purchaseOrder = MOCK_PURCHASE_ORDERS.find((po) => po.id === selectedId);

  const result = useMemo(
    () =>
      hasReconciled
        ? reconcilePurchaseOrder(purchaseOrder, MOCK_RECEIPTS, MOCK_INVOICES)
        : null,
    [purchaseOrder, hasReconciled],
  );

  const visibleLines = result
    ? result.lines.filter((line) => filter === "ALL" || line.status === filter)
    : [];

  const unmatchedLines = result
    ? result.lines.filter((line) => line.status !== "MATCHED")
    : [];

  function handleSelection(event) {
    setSelectedId(event.target.value);
    setFilter("ALL");
    setHasReconciled(false);
  }

  function handleReconcile() {
    setHasReconciled(true);
  }

  function handleReset() {
    setSelectedId(MOCK_PURCHASE_ORDERS[0].id);
    setFilter("ALL");
    setHasReconciled(true);
  }

  return (
    <main style={styles.page} data-testid="three-way-match-console">
      <div style={styles.container}>
        <header style={styles.header}>
          <div style={styles.eyebrow}>Procurement controls</div>
          <h1 style={styles.title}>Three-Way Match</h1>
          <p style={styles.muted}>
            Reconcile purchase orders, goods receipts, and supplier invoices.
          </p>
        </header>

        <section style={styles.panel}>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 16,
              alignItems: "end",
              justifyContent: "space-between",
            }}
          >
            <div>
              <label style={styles.field} htmlFor="purchase-order-select">
                Purchase order
              </label>
              <select
                id="purchase-order-select"
                data-testid="purchase-order-select"
                style={styles.select}
                value={selectedId}
                onChange={handleSelection}
              >
                {MOCK_PURCHASE_ORDERS.map((po) => (
                  <option key={po.id} value={po.id}>
                    {po.id} — {po.supplier}
                  </option>
                ))}
              </select>
              <div
                data-testid="selected-purchase-order"
                style={{ marginTop: 9, color: "#64748b", fontSize: 12 }}
              >
                Supplier: {purchaseOrder.supplier}
              </div>
            </div>
            <div style={{ display: "flex", gap: 9 }}>
              <button
                type="button"
                style={styles.button}
                data-testid="reconcile-button"
                onClick={handleReconcile}
              >
                Reconcile
              </button>
              <button
                type="button"
                style={styles.secondaryButton}
                data-testid="reset-button"
                onClick={handleReset}
              >
                Reset
              </button>
            </div>
          </div>
        </section>

        {result ? (
          <>
            <section
              style={styles.panel}
              data-testid="match-summary"
              aria-label="Reconciliation summary"
            >
              <h2 style={{ fontSize: 17, margin: "0 0 15px" }}>
                Reconciliation summary
              </h2>
              <div style={styles.grid}>
                <Metric label="Total lines" value={result.summary.totalLines} />
                <Metric
                  label="Matched"
                  value={result.summary.matched}
                  testId="matched-count"
                />
                <Metric
                  label="Quantity variance"
                  value={result.summary.quantityVariance}
                  testId="quantity-variance-count"
                />
                <Metric
                  label="Price variance"
                  value={result.summary.priceVariance}
                  testId="price-variance-count"
                />
                <Metric
                  label="Missing receipt"
                  value={result.summary.missingReceipt}
                  testId="missing-receipt-count"
                />
                <Metric
                  label="Missing invoice"
                  value={result.summary.missingInvoice}
                  testId="missing-invoice-count"
                />
                <Metric
                  label="Missing both"
                  value={result.summary.missingBoth}
                  testId="missing-both-count"
                />
              </div>
            </section>

            <section
              style={styles.panel}
              data-testid="variance-summary"
              aria-label="Amount comparison"
            >
              <h2 style={{ fontSize: 17, margin: "0 0 15px" }}>
                Amount comparison
              </h2>
              <div style={styles.grid}>
                <Metric
                  label="Ordered amount"
                  value={money(result.summary.totalOrderedAmountCents)}
                  testId="total-ordered-amount"
                />
                <Metric
                  label="Received amount"
                  value={money(result.summary.totalReceivedAmountCents)}
                  testId="total-received-amount"
                />
                <Metric
                  label="Invoiced amount"
                  value={money(result.summary.totalInvoicedAmountCents)}
                  testId="total-invoiced-amount"
                />
              </div>
            </section>

            <section style={styles.panel} data-testid="match-results">
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 12,
                  marginBottom: 14,
                }}
              >
                <h2 style={{ fontSize: 17, margin: 0 }}>Line reconciliation</h2>
                <div>
                  <label
                    htmlFor="status-filter"
                    style={{
                      ...styles.field,
                      display: "inline",
                      marginRight: 8,
                    }}
                  >
                    Status
                  </label>
                  <select
                    id="status-filter"
                    data-testid="status-filter"
                    style={{ ...styles.select, width: "auto", maxWidth: 250 }}
                    value={filter}
                    onChange={(event) => setFilter(event.target.value)}
                  >
                    <option value="ALL">All statuses</option>
                    {Object.entries(STATUS_LABELS).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {visibleLines.length ? (
                <div style={styles.tableWrap}>
                  <table style={styles.table}>
                    <thead>
                      <tr>
                        {[
                          "SKU / Description",
                          "Ordered",
                          "Received",
                          "Invoiced",
                          "PO unit price",
                          "Invoice unit price",
                          "Status",
                        ].map((heading) => (
                          <th style={styles.th} key={heading}>
                            {heading}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {visibleLines.map((line) => (
                        <tr
                          key={line.purchaseOrderLineId}
                          data-testid={`match-row-${line.purchaseOrderLineId}`}
                        >
                          <td style={styles.td}>
                            <strong>{line.sku}</strong>
                            <div style={{ color: "#64748b", marginTop: 4 }}>
                              {line.description}
                            </div>
                          </td>
                          <td style={styles.td}>{line.orderedQty}</td>
                          <td style={styles.td}>{line.receivedQty}</td>
                          <td style={styles.td}>{line.invoicedQty}</td>
                          <td style={styles.td}>
                            {money(line.unitPriceCents)}
                          </td>
                          <td style={styles.td}>
                            {line.invoiceUnitPriceCents === null
                              ? "—"
                              : money(line.invoiceUnitPriceCents)}
                          </td>
                          <td style={styles.td}>
                            <StatusPill
                              status={line.status}
                              testId={`line-status-${line.purchaseOrderLineId}`}
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p data-testid="empty-results" style={styles.muted}>
                  No lines match the selected status.
                </p>
              )}
            </section>

            <section style={styles.panel} data-testid="unmatched-lines">
              <h2 style={{ fontSize: 17, margin: "0 0 14px" }}>
                Lines requiring review
              </h2>
              {unmatchedLines.length ? (
                <div style={styles.tableWrap}>
                  <table style={styles.table}>
                    <thead>
                      <tr>
                        <th style={styles.th}>SKU</th>
                        <th style={styles.th}>Description</th>
                        <th style={styles.th}>Quantity difference</th>
                        <th style={styles.th}>Price difference</th>
                        <th style={styles.th}>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {unmatchedLines.map((line) => (
                        <tr
                          key={line.purchaseOrderLineId}
                          data-testid={`unmatched-row-${line.purchaseOrderLineId}`}
                        >
                          <td style={styles.td}>{line.sku}</td>
                          <td style={styles.td}>{line.description}</td>
                          <td style={styles.td}>
                            {line.quantityVariance
                              ? `Received ${line.receivedQty} / ordered ${line.orderedQty}; invoiced ${line.invoicedQty}`
                              : "—"}
                          </td>
                          <td style={styles.td}>
                            {line.priceVariance
                              ? `${money(line.invoiceUnitPriceCents ?? 0)} vs ${money(line.unitPriceCents)}`
                              : "—"}
                          </td>
                          <td style={styles.td}>
                            <StatusPill status={line.status} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p style={styles.muted}>
                  All purchase order lines are matched.
                </p>
              )}
            </section>
          </>
        ) : (
          <section style={styles.panel} data-testid="empty-results">
            <p style={styles.muted}>
              Select Reconcile to calculate the three-way match for this
              purchase order.
            </p>
          </section>
        )}
      </div>
    </main>
  );
}
