import React, { useMemo, useState } from "react";

export const MOCK_LOTS = [
  {
    id: "LOT-1001",
    productName: "Organic Oat Milk",
    sku: "OAT-1L",
    supplier: "Green Valley Foods",
    supplierId: "SUP-101",
    receivedAt: "2026-01-05T09:00:00.000Z",
    expiryDate: "2027-01-05T00:00:00.000Z",
    quantityReceived: 500,
    quantityAvailable: 320,
    recallStatus: "CLEAR",
  },
  {
    id: "LOT-1002",
    productName: "Almond Butter",
    sku: "NUT-500",
    supplier: "NutriSource Ltd",
    supplierId: "SUP-102",
    receivedAt: "2026-02-01T10:30:00.000Z",
    expiryDate: "2026-12-20T00:00:00.000Z",
    quantityReceived: 200,
    quantityAvailable: 25,
    recallStatus: "CLEAR",
  },
  {
    id: "LOT-1003",
    productName: "Wholegrain Pasta",
    sku: "PAS-500",
    supplier: "Harvest Mills",
    supplierId: "SUP-103",
    receivedAt: "2025-10-10T08:00:00.000Z",
    expiryDate: "2026-10-15T00:00:00.000Z",
    quantityReceived: 400,
    quantityAvailable: 0,
    recallStatus: "CLEAR",
  },
  {
    id: "LOT-1004",
    productName: "Coconut Water",
    sku: "COC-330",
    supplier: "Green Valley Foods",
    supplierId: "SUP-101",
    receivedAt: "2026-03-12T11:00:00.000Z",
    expiryDate: "2026-09-30T00:00:00.000Z",
    quantityReceived: 600,
    quantityAvailable: 420,
    recallStatus: "RECALLED",
  },
  {
    id: "LOT-1005",
    productName: "Dark Chocolate",
    sku: "CHO-100",
    supplier: "Cocoa House",
    supplierId: "SUP-104",
    receivedAt: "2026-04-02T07:45:00.000Z",
    expiryDate: "2026-08-01T00:00:00.000Z",
    quantityReceived: 300,
    quantityAvailable: 30,
    recallStatus: "CLEAR",
  },
  {
    id: "LOT-1006",
    productName: "Brown Rice",
    sku: "RIC-1KG",
    supplier: "Harvest Mills",
    supplierId: "SUP-103",
    receivedAt: "2026-05-18T09:15:00.000Z",
    expiryDate: "2027-05-18T00:00:00.000Z",
    quantityReceived: 250,
    quantityAvailable: 180,
    recallStatus: "CLEAR",
  },
  {
    id: "LOT-1007",
    productName: "Tomato Puree",
    sku: "TOM-400",
    supplier: "Valley Produce",
    supplierId: "SUP-105",
    receivedAt: "2026-06-01T12:00:00.000Z",
    expiryDate: "2026-11-01T00:00:00.000Z",
    quantityReceived: 150,
    quantityAvailable: 15,
    recallStatus: "RECALLED",
  },
  {
    id: "LOT-1008",
    productName: "Peanut Snack Bars",
    sku: "SNK-PEA",
    supplier: "NutriSource Ltd",
    supplierId: "SUP-102",
    receivedAt: "2026-07-01T08:30:00.000Z",
    expiryDate: "2027-01-01T00:00:00.000Z",
    quantityReceived: 100,
    quantityAvailable: 75,
    recallStatus: "CLEAR",
  },
];

export const MOCK_MOVEMENTS = [
  {
    id: "MOV-001",
    lotId: "LOT-1001",
    type: "RECEIVED",
    quantity: 500,
    occurredAt: "2026-01-05T09:00:00.000Z",
    reference: "PO-7001",
    note: "Initial supplier receipt",
  },
  {
    id: "MOV-002",
    lotId: "LOT-1001",
    type: "PICKED",
    quantity: 120,
    occurredAt: "2026-01-08T13:00:00.000Z",
    reference: "ORD-8101",
    note: "Order fulfillment",
  },
  {
    id: "MOV-003",
    lotId: "LOT-1001",
    type: "TRANSFERRED",
    quantity: 60,
    occurredAt: "2026-01-10T10:00:00.000Z",
    reference: "TRF-3001",
    note: "Moved to warehouse B",
  },
  {
    id: "MOV-004",
    lotId: "LOT-1001",
    type: "ADJUSTED",
    quantity: 0,
    occurredAt: "2026-01-11T10:00:00.000Z",
    reference: "ADJ-2001",
    note: "Cycle count verified",
  },
  {
    id: "MOV-005",
    lotId: "LOT-1002",
    type: "RECEIVED",
    quantity: 200,
    occurredAt: "2026-02-01T10:30:00.000Z",
    reference: "PO-7002",
    note: "Initial supplier receipt",
  },
  {
    id: "MOV-006",
    lotId: "LOT-1002",
    type: "PICKED",
    quantity: 175,
    occurredAt: "2026-02-05T14:00:00.000Z",
    reference: "ORD-8102",
    note: "Retail dispatch",
  },
  {
    id: "MOV-007",
    lotId: "LOT-1003",
    type: "RECEIVED",
    quantity: 400,
    occurredAt: "2025-10-10T08:00:00.000Z",
    reference: "PO-7003",
    note: "Initial supplier receipt",
  },
  {
    id: "MOV-008",
    lotId: "LOT-1003",
    type: "PICKED",
    quantity: 400,
    occurredAt: "2025-11-01T09:00:00.000Z",
    reference: "ORD-8103",
    note: "Full lot dispatched",
  },
  {
    id: "MOV-009",
    lotId: "LOT-1004",
    type: "RECEIVED",
    quantity: 600,
    occurredAt: "2026-03-12T11:00:00.000Z",
    reference: "PO-7004",
    note: "Initial supplier receipt",
  },
  {
    id: "MOV-010",
    lotId: "LOT-1004",
    type: "ADJUSTED",
    quantity: 0,
    occurredAt: "2026-03-14T12:00:00.000Z",
    reference: "QA-4401",
    note: "Quality hold and recall notice",
  },
  {
    id: "MOV-011",
    lotId: "LOT-1005",
    type: "RECEIVED",
    quantity: 300,
    occurredAt: "2026-04-02T07:45:00.000Z",
    reference: "PO-7005",
    note: "Initial supplier receipt",
  },
  {
    id: "MOV-012",
    lotId: "LOT-1005",
    type: "PICKED",
    quantity: 270,
    occurredAt: "2026-04-04T11:00:00.000Z",
    reference: "ORD-8105",
    note: "Customer orders",
  },
  {
    id: "MOV-013",
    lotId: "LOT-1006",
    type: "RECEIVED",
    quantity: 250,
    occurredAt: "2026-05-18T09:15:00.000Z",
    reference: "PO-7006",
    note: "Initial supplier receipt",
  },
  {
    id: "MOV-014",
    lotId: "LOT-1006",
    type: "TRANSFERRED",
    quantity: 40,
    occurredAt: "2026-05-20T10:00:00.000Z",
    reference: "TRF-3006",
    note: "Moved to warehouse C",
  },
  {
    id: "MOV-015",
    lotId: "LOT-1007",
    type: "RECEIVED",
    quantity: 150,
    occurredAt: "2026-06-01T12:00:00.000Z",
    reference: "PO-7007",
    note: "Initial supplier receipt",
  },
  {
    id: "MOV-016",
    lotId: "LOT-1007",
    type: "ADJUSTED",
    quantity: 0,
    occurredAt: "2026-06-03T12:00:00.000Z",
    reference: "QA-4402",
    note: "Recall investigation opened",
  },
  {
    id: "MOV-017",
    lotId: "LOT-1008",
    type: "RECEIVED",
    quantity: 100,
    occurredAt: "2026-07-01T08:30:00.000Z",
    reference: "PO-7008",
    note: "Initial supplier receipt",
  },
  {
    id: "MOV-018",
    lotId: "LOT-1008",
    type: "PICKED",
    quantity: 25,
    occurredAt: "2026-07-02T10:00:00.000Z",
    reference: "ORD-8108",
    note: "Customer orders",
  },
];

export function getLotStatus(lot, now = Date.now()) {
  const timestamp = Number(now);
  const expiry = Date.parse(lot?.expiryDate);
  const received = Number(lot?.quantityReceived);
  const available = Number(lot?.quantityAvailable);

  if (
    !Number.isFinite(timestamp) ||
    !Number.isFinite(expiry) ||
    !Number.isFinite(received) ||
    !Number.isFinite(available) ||
    received < 0 ||
    available < 0 ||
    available > received
  ) {
    throw new TypeError("Lot contains invalid dates or stock quantities.");
  }

  if (lot.recallStatus === "RECALLED" || lot.recallStatus === true) {
    return "RECALLED";
  }

  if (timestamp >= expiry) return "EXPIRED";
  if (available === 0) return "DEPLETED";
  if (available <= received * 0.2) return "LOW_STOCK";
  return "IN_STOCK";
}

export function getLotMovementHistory(movements, lotId) {
  if (!Array.isArray(movements)) {
    throw new TypeError("Movements must be an array.");
  }

  return movements
    .filter((movement) => movement.lotId === lotId)
    .slice()
    .sort(
      (a, b) =>
        Date.parse(a.occurredAt) - Date.parse(b.occurredAt) ||
        String(a.id).localeCompare(String(b.id)),
    );
}

export function lookupRecall(lots, query) {
  if (!Array.isArray(lots)) {
    throw new TypeError("Lots must be an array.");
  }

  const term = String(query ?? "")
    .trim()
    .toLowerCase();
  if (!term) return [];

  return lots.filter((lot) =>
    [lot.id, lot.productName, lot.sku, lot.supplier, lot.supplierId].some(
      (value) =>
        String(value ?? "")
          .toLowerCase()
          .includes(term),
    ),
  );
}

const STATUS_LABELS = {
  RECALLED: "Recalled",
  EXPIRED: "Expired",
  DEPLETED: "Depleted",
  LOW_STOCK: "Low stock",
  IN_STOCK: "In stock",
};

const STATUS_COLORS = {
  RECALLED: "#b91c1c",
  EXPIRED: "#9f1239",
  DEPLETED: "#64748b",
  LOW_STOCK: "#b45309",
  IN_STOCK: "#15803d",
};

function localDateValue(date) {
  const parsed = new Date(date);
  return new Date(parsed.getTime() - parsed.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
}

function displayDate(value) {
  return new Date(value).toLocaleDateString();
}

function StatusBadge({ status, testId }) {
  return (
    <span
      data-testid={testId}
      style={{
        ...styles.badge,
        color: STATUS_COLORS[status],
        background: `${STATUS_COLORS[status]}15`,
      }}
    >
      {STATUS_LABELS[status]}
    </span>
  );
}

export function App() {
  const [lots] = useState(MOCK_LOTS);
  const [movements] = useState(MOCK_MOVEMENTS);
  const [search, setSearch] = useState("");
  const [recallQuery, setRecallQuery] = useState("");
  const [recallSubmitted, setRecallSubmitted] = useState("");
  const [selectedLotId, setSelectedLotId] = useState(MOCK_LOTS[0].id);
  const [nowValue, setNowValue] = useState(() => localDateValue(new Date()));
  const [error, setError] = useState("");

  const now = new Date(nowValue).getTime();
  const validNow = Number.isFinite(now);

  const visibleLots = useMemo(() => {
    const term = search.trim().toLowerCase();

    return lots.filter((lot) => {
      if (!term) return true;

      return [
        lot.id,
        lot.productName,
        lot.sku,
        lot.supplier,
        lot.supplierId,
      ].some((value) => value.toLowerCase().includes(term));
    });
  }, [lots, search]);

  const selectedLot = lots.find((lot) => lot.id === selectedLotId) ?? null;

  const selectedHistory = selectedLot
    ? getLotMovementHistory(movements, selectedLot.id)
    : [];

  const recallResults = recallSubmitted
    ? lookupRecall(lots, recallSubmitted)
    : [];

  function handleRecallLookup() {
    const query = recallQuery.trim();

    if (!query) {
      setRecallSubmitted("");
      setError("Enter a lot, product, SKU, or supplier to search.");
      return;
    }

    setRecallSubmitted(query);
    setError("");
  }

  function handleClearRecall() {
    setRecallQuery("");
    setRecallSubmitted("");
    setError("");
  }

  function handleCurrentTimeChange(value) {
    setNowValue(value);
    setError(
      Number.isFinite(new Date(value).getTime())
        ? ""
        : "Choose a valid inspection date and time.",
    );
  }

  return (
    <main data-testid="inventory-lot-traceability" style={styles.page}>
      <div style={styles.container}>
        <header style={styles.header}>
          <div>
            <p style={styles.eyebrow}>INVENTORY OPERATIONS</p>
            <h1 style={styles.title}>Lot Traceability</h1>
            <p style={styles.subtitle}>
              Track inventory provenance, stock movements, expiry, and recalls.
            </p>
          </div>
          <span style={styles.environment}>MOCK INVENTORY</span>
        </header>

        <section style={styles.panel}>
          <div style={styles.toolbar}>
            <label style={styles.field}>
              <span>Search inventory</span>
              <input
                data-testid="lot-search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Lot, product, SKU, supplier..."
                style={styles.input}
              />
            </label>

            <label style={styles.field}>
              <span>Inspect status at</span>
              <input
                data-testid="current-time"
                type="datetime-local"
                value={nowValue}
                onChange={(event) =>
                  handleCurrentTimeChange(event.target.value)
                }
                style={styles.input}
              />
            </label>

            <button
              type="button"
              data-testid="clear-search"
              onClick={() => setSearch("")}
              style={styles.secondaryButton}
            >
              Clear search
            </button>
          </div>

          {error && (
            <p role="alert" style={styles.error}>
              {error}
            </p>
          )}

          <div style={styles.listHeader}>
            <h2 style={styles.sectionTitle}>Inventory lots</h2>
            <span data-testid="lot-count" style={styles.count}>
              {visibleLots.length} of {lots.length} lots
            </span>
          </div>

          <div data-testid="lot-list" style={styles.lotList}>
            {visibleLots.map((lot) => {
              const status = validNow ? getLotStatus(lot, now) : "IN_STOCK";

              return (
                <button
                  key={lot.id}
                  type="button"
                  data-testid={`lot-row-${lot.id}`}
                  onClick={() => setSelectedLotId(lot.id)}
                  style={{
                    ...styles.lotRow,
                    ...(selectedLotId === lot.id ? styles.selectedRow : {}),
                  }}
                >
                  <div style={styles.lotMain}>
                    <div>
                      <strong style={styles.productName}>
                        {lot.productName}
                      </strong>
                      <span style={styles.sku}>
                        {lot.sku} · {lot.id}
                      </span>
                    </div>
                    <StatusBadge
                      status={status}
                      testId={`lot-status-${lot.id}`}
                    />
                  </div>

                  <div style={styles.lotMeta}>
                    <span>
                      Supplier: <strong>{lot.supplier}</strong>
                    </span>
                    <span>
                      Available:{" "}
                      <strong>{lot.quantityAvailable.toLocaleString()}</strong>
                    </span>
                    <span>
                      Received:{" "}
                      <strong>{lot.quantityReceived.toLocaleString()}</strong>
                    </span>
                    <span>
                      Expires: <strong>{displayDate(lot.expiryDate)}</strong>
                    </span>
                  </div>
                </button>
              );
            })}

            {visibleLots.length === 0 && (
              <p style={styles.empty}>No lots match this search.</p>
            )}
          </div>
        </section>

        <section style={styles.panel} data-testid="selected-lot-details">
          <div style={styles.listHeader}>
            <div>
              <p style={styles.eyebrow}>LOT DETAILS</p>
              <h2 style={styles.sectionTitle}>
                {selectedLot ? selectedLot.productName : "Select a lot"}
              </h2>
            </div>
            {selectedLot && validNow && (
              <StatusBadge status={getLotStatus(selectedLot, now)} />
            )}
          </div>

          {selectedLot && (
            <>
              <div style={styles.detailGrid}>
                <Detail label="Lot ID" value={selectedLot.id} />
                <Detail label="SKU" value={selectedLot.sku} />
                <Detail label="Supplier" value={selectedLot.supplier} />
                <Detail label="Supplier ID" value={selectedLot.supplierId} />
                <Detail
                  label="Received"
                  value={displayDate(selectedLot.receivedAt)}
                />
                <Detail
                  label="Expiry"
                  value={displayDate(selectedLot.expiryDate)}
                />
                <Detail
                  label="Quantity received"
                  value={selectedLot.quantityReceived}
                />
                <Detail
                  label="Quantity available"
                  value={selectedLot.quantityAvailable}
                />
                <Detail
                  label="Recall state"
                  value={
                    selectedLot.recallStatus === "RECALLED"
                      ? "Recalled"
                      : "Clear"
                  }
                />
              </div>

              <div style={styles.historyHeader}>
                <h3 style={styles.sectionTitle}>Stock movement history</h3>
                <span style={styles.count}>
                  {selectedHistory.length} movements
                </span>
              </div>

              <div data-testid="movement-history" style={styles.movementList}>
                {selectedHistory.map((movement) => (
                  <article
                    key={movement.id}
                    data-testid={`movement-row-${movement.id}`}
                    style={styles.movementRow}
                  >
                    <div style={styles.movementIcon}>
                      {movement.type.slice(0, 1)}
                    </div>
                    <div style={styles.movementContent}>
                      <div style={styles.movementTop}>
                        <strong>{movement.type}</strong>
                        <span style={styles.movementDate}>
                          {new Date(movement.occurredAt).toLocaleString()}
                        </span>
                      </div>
                      <p style={styles.movementNote}>{movement.note}</p>
                      <span style={styles.reference}>
                        {movement.reference} · Quantity: {movement.quantity}
                      </span>
                    </div>
                  </article>
                ))}

                {selectedHistory.length === 0 && (
                  <p style={styles.empty}>No movement history for this lot.</p>
                )}
              </div>
            </>
          )}
        </section>

        <section style={styles.panel}>
          <div style={styles.listHeader}>
            <div>
              <p style={styles.eyebrow}>QUALITY & COMPLIANCE</p>
              <h2 style={styles.sectionTitle}>Recall lookup</h2>
              <p style={styles.subtitle}>
                Find inventory by lot, product, SKU, or supplier.
              </p>
            </div>
          </div>

          <div style={styles.recallControls}>
            <input
              data-testid="recall-query"
              value={recallQuery}
              onChange={(event) => setRecallQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") handleRecallLookup();
              }}
              placeholder="Search a lot, product, SKU, or supplier..."
              style={styles.input}
            />
            <button
              type="button"
              data-testid="recall-lookup"
              onClick={handleRecallLookup}
              style={styles.primaryButton}
            >
              Find affected lots
            </button>
            <button
              type="button"
              data-testid="clear-recall"
              onClick={handleClearRecall}
              style={styles.secondaryButton}
            >
              Clear
            </button>
          </div>

          <div data-testid="recall-lookup-results" style={styles.recallResults}>
            {!recallSubmitted ? (
              <p style={styles.empty}>
                Enter a search term to look up matching lots.
              </p>
            ) : (
              <>
                <div style={styles.listHeader}>
                  <strong style={styles.resultHeading}>
                    Results for “{recallSubmitted}”
                  </strong>
                  <span style={styles.count}>
                    {recallResults.length} matches
                  </span>
                </div>

                {recallResults.map((lot) => (
                  <button
                    type="button"
                    key={lot.id}
                    data-testid={`recall-result-${lot.id}`}
                    onClick={() => setSelectedLotId(lot.id)}
                    style={styles.recallRow}
                  >
                    <span>
                      <strong>{lot.productName}</strong>
                      <small>
                        {lot.id} · {lot.supplier} · {lot.sku}
                      </small>
                    </span>
                    <span
                      style={{
                        ...styles.badge,
                        color:
                          lot.recallStatus === "RECALLED"
                            ? "#b91c1c"
                            : "#15803d",
                        background:
                          lot.recallStatus === "RECALLED"
                            ? "#fee2e2"
                            : "#dcfce7",
                      }}
                    >
                      {lot.recallStatus === "RECALLED"
                        ? "Recalled"
                        : "Not recalled"}
                    </span>
                  </button>
                ))}

                {recallResults.length === 0 && (
                  <p style={styles.empty}>No lots match this recall lookup.</p>
                )}
              </>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}

function Detail({ label, value }) {
  return (
    <div style={styles.detail}>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    padding: "34px 20px",
    background: "#f3f5f9",
    color: "#172033",
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif",
  },
  container: { maxWidth: 1120, margin: "0 auto" },
  header: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 16,
    flexWrap: "wrap",
    marginBottom: 24,
  },
  eyebrow: {
    margin: "0 0 7px",
    color: "#64748b",
    fontSize: 10,
    fontWeight: 800,
    letterSpacing: 1.6,
  },
  title: { margin: 0, fontSize: 30, letterSpacing: -0.8 },
  subtitle: { margin: "7px 0 0", color: "#64748b", fontSize: 13 },
  environment: {
    borderRadius: 20,
    padding: "8px 12px",
    background: "#e2e8f0",
    color: "#475569",
    fontSize: 10,
    fontWeight: 800,
    letterSpacing: 0.8,
  },
  panel: {
    padding: 20,
    marginBottom: 18,
    border: "1px solid #e5eaf1",
    borderRadius: 13,
    background: "#fff",
    boxShadow: "0 4px 16px rgba(15, 23, 42, 0.03)",
  },
  toolbar: {
    display: "grid",
    gridTemplateColumns: "minmax(220px, 1fr) minmax(210px, 0.8fr) auto",
    alignItems: "end",
    gap: 12,
  },
  field: {
    display: "flex",
    flexDirection: "column",
    gap: 7,
    color: "#475569",
    fontSize: 11,
    fontWeight: 700,
  },
  input: {
    width: "100%",
    boxSizing: "border-box",
    minWidth: 0,
    padding: "10px 11px",
    border: "1px solid #cbd5e1",
    borderRadius: 8,
    background: "#fff",
    color: "#172033",
    fontSize: 12,
  },
  primaryButton: {
    border: 0,
    borderRadius: 8,
    padding: "11px 15px",
    background: "#253c70",
    color: "#fff",
    fontSize: 11,
    fontWeight: 750,
    cursor: "pointer",
    whiteSpace: "nowrap",
  },
  secondaryButton: {
    border: "1px solid #cbd5e1",
    borderRadius: 8,
    padding: "10px 13px",
    background: "#fff",
    color: "#475569",
    fontSize: 11,
    fontWeight: 700,
    cursor: "pointer",
    whiteSpace: "nowrap",
  },
  error: { margin: "12px 0 0", color: "#b91c1c", fontSize: 12 },
  listHeader: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    flexWrap: "wrap",
    margin: "20px 0 12px",
  },
  sectionTitle: { margin: 0, fontSize: 15, fontWeight: 800 },
  count: { color: "#94a3b8", fontSize: 11 },
  lotList: { display: "grid", gap: 8 },
  lotRow: {
    display: "block",
    width: "100%",
    padding: 13,
    border: "1px solid #e8edf4",
    borderRadius: 9,
    background: "#fff",
    color: "inherit",
    textAlign: "left",
    cursor: "pointer",
  },
  selectedRow: { borderColor: "#7890bd", background: "#f7f9fd" },
  lotMain: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 10,
  },
  productName: { display: "block", fontSize: 13 },
  sku: { display: "block", marginTop: 4, color: "#94a3b8", fontSize: 10 },
  badge: {
    display: "inline-block",
    borderRadius: 20,
    padding: "6px 9px",
    fontSize: 10,
    fontWeight: 800,
    whiteSpace: "nowrap",
  },
  lotMeta: {
    display: "flex",
    flexWrap: "wrap",
    gap: "7px 20px",
    marginTop: 12,
    color: "#64748b",
    fontSize: 10,
  },
  detailGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
    gap: 10,
    marginTop: 16,
  },
  detail: {
    display: "flex",
    flexDirection: "column",
    gap: 6,
    padding: 12,
    border: "1px solid #e8edf4",
    borderRadius: 8,
  },
  detailLabel: { color: "#94a3b8", fontSize: 10 },
  historyHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 10,
    margin: "22px 0 12px",
  },
  movementList: { display: "grid", gap: 0 },
  movementRow: {
    display: "flex",
    alignItems: "flex-start",
    gap: 12,
    padding: "13px 4px",
    borderBottom: "1px solid #eef2f7",
  },
  movementIcon: {
    width: 28,
    height: 28,
    flex: "0 0 28px",
    display: "grid",
    placeItems: "center",
    borderRadius: 8,
    background: "#edf2fa",
    color: "#38517f",
    fontSize: 11,
    fontWeight: 800,
  },
  movementContent: { flex: 1, minWidth: 0 },
  movementTop: {
    display: "flex",
    justifyContent: "space-between",
    gap: 12,
    fontSize: 11,
  },
  movementDate: { color: "#94a3b8", fontSize: 10 },
  movementNote: { margin: "5px 0", color: "#475569", fontSize: 11 },
  reference: { color: "#94a3b8", fontSize: 10 },
  recallControls: {
    display: "grid",
    gridTemplateColumns: "minmax(180px, 1fr) auto auto",
    gap: 9,
    alignItems: "center",
    marginTop: 16,
  },
  recallResults: { marginTop: 14 },
  resultHeading: { fontSize: 12 },
  recallRow: {
    display: "flex",
    width: "100%",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
    padding: 12,
    border: "1px solid #e8edf4",
    borderRadius: 8,
    marginBottom: 7,
    background: "#fff",
    textAlign: "left",
    cursor: "pointer",
  },
  empty: { padding: 18, color: "#94a3b8", textAlign: "center", fontSize: 12 },
};
