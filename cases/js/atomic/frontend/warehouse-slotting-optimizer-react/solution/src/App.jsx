import React, { useMemo, useState } from "react";

export const MOCK_PRODUCTS = [
  {
    id: "P-100",
    name: "Wireless Headphones",
    sku: "AUD-WH-01",
    demandPerDay: 80,
    pickFrequencyPerDay: 70,
    requiredUnits: 40,
    dimensions: { width: 30, depth: 25, height: 20 },
  },
  {
    id: "P-200",
    name: "USB-C Cable",
    sku: "ACC-UC-02",
    demandPerDay: 120,
    pickFrequencyPerDay: 110,
    requiredUnits: 80,
    dimensions: { width: 15, depth: 12, height: 8 },
  },
  {
    id: "P-300",
    name: "Office Monitor",
    sku: "DSP-MN-03",
    demandPerDay: 25,
    pickFrequencyPerDay: 20,
    requiredUnits: 12,
    dimensions: { width: 65, depth: 20, height: 45 },
  },
  {
    id: "P-400",
    name: "Gaming Keyboard",
    sku: "ACC-KB-04",
    demandPerDay: 45,
    pickFrequencyPerDay: 40,
    requiredUnits: 30,
    dimensions: { width: 45, depth: 18, height: 7 },
  },
  {
    id: "P-500",
    name: "Laptop Stand",
    sku: "ACC-LS-05",
    demandPerDay: 18,
    pickFrequencyPerDay: 12,
    requiredUnits: 15,
    dimensions: { width: 35, depth: 28, height: 12 },
  },
  {
    id: "P-600",
    name: "Industrial Printer",
    sku: "PRN-IP-06",
    demandPerDay: 8,
    pickFrequencyPerDay: 5,
    requiredUnits: 4,
    dimensions: { width: 90, depth: 70, height: 65 },
  },
  {
    id: "P-700",
    name: "Portable SSD",
    sku: "STO-SSD-07",
    demandPerDay: 60,
    pickFrequencyPerDay: 55,
    requiredUnits: 25,
    dimensions: { width: 12, depth: 10, height: 4 },
  },
];

export const MOCK_LOCATIONS = [
  {
    id: "A-01",
    name: "Aisle A · Bin 01",
    zone: "A",
    capacityUnits: 100,
    maxPickFrequencyPerDay: 120,
    pickDistanceMeters: 5,
    dimensions: { width: 50, depth: 35, height: 30 },
  },
  {
    id: "A-02",
    name: "Aisle A · Bin 02",
    zone: "A",
    capacityUnits: 100,
    maxPickFrequencyPerDay: 100,
    pickDistanceMeters: 8,
    dimensions: { width: 50, depth: 35, height: 30 },
  },
  {
    id: "B-01",
    name: "Aisle B · Shelf 01",
    zone: "B",
    capacityUnits: 50,
    maxPickFrequencyPerDay: 60,
    pickDistanceMeters: 15,
    dimensions: { width: 70, depth: 45, height: 50 },
  },
  {
    id: "B-02",
    name: "Aisle B · Shelf 02",
    zone: "B",
    capacityUnits: 20,
    maxPickFrequencyPerDay: 30,
    pickDistanceMeters: 18,
    dimensions: { width: 100, depth: 80, height: 75 },
  },
  {
    id: "C-01",
    name: "Aisle C · Pallet 01",
    zone: "C",
    capacityUnits: 10,
    maxPickFrequencyPerDay: 10,
    pickDistanceMeters: 30,
    dimensions: { width: 120, depth: 100, height: 90 },
  },
  {
    id: "C-02",
    name: "Aisle C · Bin 02",
    zone: "C",
    capacityUnits: 30,
    maxPickFrequencyPerDay: 80,
    pickDistanceMeters: 22,
    dimensions: { width: 40, depth: 30, height: 25 },
  },
];

function validateSlottingInput(products, locations) {
  if (!Array.isArray(products) || !Array.isArray(locations)) {
    throw new TypeError("Products and locations must be arrays.");
  }

  const validateUniqueIds = (records, label) => {
    const ids = records.map((record) => record?.id);

    if (ids.some((id) => typeof id !== "string" || !id.trim())) {
      throw new TypeError(`${label} must have non-empty string IDs.`);
    }

    if (new Set(ids).size !== ids.length) {
      throw new TypeError(`${label} contain duplicate IDs.`);
    }
  };

  const validateDimensions = (dimensions, label) => {
    if (
      !dimensions ||
      !["width", "depth", "height"].every(
        (key) => Number.isFinite(dimensions[key]) && dimensions[key] > 0,
      )
    ) {
      throw new TypeError(
        `${label} must have positive width, depth, and height.`,
      );
    }
  };

  validateUniqueIds(products, "Products");
  validateUniqueIds(locations, "Locations");

  products.forEach((product) => {
    validateDimensions(product.dimensions, `Product ${product.id} dimensions`);

    if (
      !Number.isFinite(product.demandPerDay) ||
      product.demandPerDay <= 0 ||
      !Number.isFinite(product.pickFrequencyPerDay) ||
      product.pickFrequencyPerDay <= 0 ||
      !Number.isInteger(product.requiredUnits) ||
      product.requiredUnits <= 0
    ) {
      throw new TypeError(
        `Product ${product.id} has invalid demand or stock values.`,
      );
    }
  });

  locations.forEach((location) => {
    validateDimensions(
      location.dimensions,
      `Location ${location.id} dimensions`,
    );

    if (
      !Number.isInteger(location.capacityUnits) ||
      location.capacityUnits <= 0 ||
      !Number.isFinite(location.maxPickFrequencyPerDay) ||
      location.maxPickFrequencyPerDay <= 0 ||
      !Number.isFinite(location.pickDistanceMeters) ||
      location.pickDistanceMeters < 0
    ) {
      throw new TypeError(
        `Location ${location.id} has invalid capacity or constraints.`,
      );
    }
  });
}

function fitsDimensions(product, location) {
  return ["width", "depth", "height"].every(
    (dimension) =>
      product.dimensions[dimension] <= location.dimensions[dimension],
  );
}

function isCompatible(product, location) {
  return (
    fitsDimensions(product, location) &&
    product.requiredUnits <= location.capacityUnits &&
    product.pickFrequencyPerDay <= location.maxPickFrequencyPerDay
  );
}

function assignmentCost(product, location) {
  return (
    product.pickFrequencyPerDay *
    (1 + product.demandPerDay / 100) *
    location.pickDistanceMeters
  );
}

function comparePlans(first, second) {
  if (first.length !== second.length) {
    return second.length - first.length;
  }

  const firstCost = first.reduce((sum, item) => sum + item.weightedPickCost, 0);
  const secondCost = second.reduce(
    (sum, item) => sum + item.weightedPickCost,
    0,
  );

  if (Math.abs(firstCost - secondCost) > 1e-9) {
    return firstCost - secondCost;
  }

  const firstPairs = first
    .map((item) => `${item.productId}\u0000${item.locationId}`)
    .sort();
  const secondPairs = second
    .map((item) => `${item.productId}\u0000${item.locationId}`)
    .sort();

  for (let index = 0; index < firstPairs.length; index += 1) {
    const comparison = firstPairs[index].localeCompare(secondPairs[index]);
    if (comparison !== 0) return comparison;
  }

  return 0;
}

export function optimizeSlotting(products, locations) {
  validateSlottingInput(products, locations);

  const sortedProducts = [...products].sort((a, b) => a.id.localeCompare(b.id));
  const sortedLocations = [...locations].sort((a, b) =>
    a.id.localeCompare(b.id),
  );

  const compatibleLocations = new Map(
    sortedProducts.map((product) => [
      product.id,
      sortedLocations.filter((location) => isCompatible(product, location)),
    ]),
  );

  let bestPlan = [];
  let bestCost = Infinity;
  const usedLocations = new Set();
  const currentPlan = [];

  function search(index, currentCost) {
    if (index === sortedProducts.length) {
      const candidate = [...currentPlan];

      if (
        candidate.length > bestPlan.length ||
        (candidate.length === bestPlan.length &&
          (currentCost < bestCost - 1e-9 ||
            (Math.abs(currentCost - bestCost) <= 1e-9 &&
              comparePlans(candidate, bestPlan) < 0)))
      ) {
        bestPlan = candidate;
        bestCost = currentCost;
      }

      return;
    }

    if (currentPlan.length + sortedProducts.length - index < bestPlan.length) {
      return;
    }

    const product = sortedProducts[index];

    for (const location of compatibleLocations.get(product.id)) {
      if (usedLocations.has(location.id)) continue;

      const cost = assignmentCost(product, location);

      usedLocations.add(location.id);
      currentPlan.push({
        productId: product.id,
        productName: product.name,
        sku: product.sku,
        locationId: location.id,
        locationName: location.name,
        zone: location.zone,
        weightedPickCost: cost,
      });

      search(index + 1, currentCost + cost);

      currentPlan.pop();
      usedLocations.delete(location.id);
    }

    search(index + 1, currentCost);
  }

  search(0, 0);

  const assignedIds = new Set(bestPlan.map((item) => item.productId));

  const unassigned = sortedProducts
    .filter((product) => !assignedIds.has(product.id))
    .map((product) => {
      const compatible = compatibleLocations.get(product.id);

      let reason;

      if (sortedLocations.length === 0) {
        reason = "NO_LOCATIONS";
      } else if (compatible.length === 0) {
        reason = "NO_COMPATIBLE_LOCATION";
      } else {
        reason = "LOCATION_CONTENTION";
      }

      return {
        productId: product.id,
        productName: product.name,
        reason,
      };
    });

  const assignments = [...bestPlan].sort((a, b) =>
    a.productId.localeCompare(b.productId),
  );

  const totalWeightedPickCost = assignments.reduce(
    (sum, item) => sum + item.weightedPickCost,
    0,
  );

  return {
    assignments,
    unassigned,
    totalProducts: products.length,
    assignedCount: assignments.length,
    unassignedCount: unassigned.length,
    totalWeightedPickCost: Number(totalWeightedPickCost.toFixed(6)),
  };
}

const REASON_LABELS = {
  NO_LOCATIONS: "No storage locations were supplied.",
  NO_COMPATIBLE_LOCATION:
    "No location satisfies all physical, capacity, and pick-frequency constraints.",
  LOCATION_CONTENTION:
    "Compatible locations exist, but they are assigned to other products in the optimal plan.",
};

export function App() {
  const [products, setProducts] = useState(() =>
    MOCK_PRODUCTS.map((product) => ({ ...product })),
  );
  const [locations, setLocations] = useState(() =>
    MOCK_LOCATIONS.map((location) => ({ ...location })),
  );
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  const assignmentByLocation = useMemo(
    () =>
      new Map(
        (result?.assignments ?? []).map((assignment) => [
          assignment.locationId,
          assignment,
        ]),
      ),
    [result],
  );

  function handleOptimize() {
    try {
      const nextResult = optimizeSlotting(products, locations);
      setResult(nextResult);
      setError("");
    } catch (optimizationError) {
      setResult(null);
      setError(optimizationError.message);
    }
  }

  function handleReset() {
    setProducts(MOCK_PRODUCTS.map((product) => ({ ...product })));
    setLocations(MOCK_LOCATIONS.map((location) => ({ ...location })));
    setResult(null);
    setError("");
  }

  return (
    <main data-testid="warehouse-slotting-planner" style={styles.page}>
      <div style={styles.container}>
        <header style={styles.header}>
          <div>
            <p style={styles.eyebrow}>WAREHOUSE OPERATIONS</p>
            <h1 style={styles.title}>Slotting Planner</h1>
            <p style={styles.subtitle}>
              Optimize product placement against demand, capacity, dimensions,
              and picking throughput.
            </p>
          </div>
          <span style={styles.environment}>PLANNING SIMULATION</span>
        </header>

        <section style={styles.panel}>
          <div style={styles.inventoryHeader}>
            <div>
              <h2 style={styles.sectionTitle}>Planning inputs</h2>
              <p style={styles.muted}>
                Products and locations available for this planning run.
              </p>
            </div>
            <div style={styles.countGroup}>
              <span data-testid="product-count" style={styles.countPill}>
                {products.length} products
              </span>
              <span data-testid="location-count" style={styles.countPill}>
                {locations.length} locations
              </span>
            </div>
          </div>

          <div style={styles.actions}>
            <button
              type="button"
              data-testid="optimize-slotting"
              onClick={handleOptimize}
              style={styles.primaryButton}
            >
              Run slotting optimizer
            </button>
            <button
              type="button"
              data-testid="reset-slotting"
              onClick={handleReset}
              style={styles.secondaryButton}
            >
              Reset plan
            </button>
          </div>

          {error && (
            <p role="alert" style={styles.error}>
              {error}
            </p>
          )}
        </section>

        {result && (
          <>
            <section data-testid="slotting-summary" style={styles.summaryGrid}>
              <SummaryCard
                label="Products assigned"
                value={result.assignedCount}
                testId="assigned-count"
              />
              <SummaryCard
                label="Products unassigned"
                value={result.unassignedCount}
                testId="unassigned-count"
              />
              <SummaryCard
                label="Weighted pick cost"
                value={result.totalWeightedPickCost.toFixed(2)}
                testId="total-weighted-pick-cost"
              />
            </section>

            <section style={styles.panel}>
              <div style={styles.sectionHeader}>
                <h2 style={styles.sectionTitle}>Optimized assignments</h2>
                <span style={styles.muted}>
                  {result.assignedCount} of {result.totalProducts} products
                  placed
                </span>
              </div>

              <div data-testid="slotting-results" style={styles.tableWrap}>
                <table style={styles.table}>
                  <thead>
                    <tr>
                      <th style={styles.th}>Product</th>
                      <th style={styles.th}>SKU</th>
                      <th style={styles.th}>Location</th>
                      <th style={styles.th}>Zone</th>
                      <th style={{ ...styles.th, textAlign: "right" }}>
                        Weighted pick cost
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.assignments.map((assignment) => (
                      <tr
                        key={assignment.productId}
                        data-testid={`assignment-row-${assignment.productId}`}
                      >
                        <td style={styles.td}>
                          <strong>{assignment.productName}</strong>
                          <small style={styles.subCell}>
                            {assignment.productId}
                          </small>
                        </td>
                        <td style={styles.td}>{assignment.sku}</td>
                        <td style={styles.td}>{assignment.locationName}</td>
                        <td style={styles.td}>
                          <span style={styles.zone}>{assignment.zone}</span>
                        </td>
                        <td style={{ ...styles.td, textAlign: "right" }}>
                          {assignment.weightedPickCost.toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {result.assignments.length === 0 && (
                  <p style={styles.empty}>No products could be assigned.</p>
                )}
              </div>
            </section>

            <section style={styles.panel} data-testid="unassigned-products">
              <div style={styles.sectionHeader}>
                <h2 style={styles.sectionTitle}>Unassigned products</h2>
                <span style={styles.muted}>
                  {result.unassignedCount} products
                </span>
              </div>

              {result.unassigned.map((product) => (
                <article
                  key={product.productId}
                  data-testid={`unassigned-row-${product.productId}`}
                  style={styles.unassignedRow}
                >
                  <div>
                    <strong>{product.productName}</strong>
                    <small style={styles.subCell}>{product.productId}</small>
                  </div>
                  <span style={styles.reason}>
                    {REASON_LABELS[product.reason]}
                  </span>
                </article>
              ))}

              {result.unassigned.length === 0 && (
                <p style={styles.success}>
                  All products were assigned successfully.
                </p>
              )}
            </section>
          </>
        )}

        <section style={styles.panel}>
          <div style={styles.sectionHeader}>
            <h2 style={styles.sectionTitle}>Location utilization</h2>
            <span style={styles.muted}>
              {result
                ? "Based on latest optimization"
                : "Run optimizer to allocate locations"}
            </span>
          </div>

          <div data-testid="location-utilization" style={styles.locationGrid}>
            {locations.map((location) => {
              const assignment = assignmentByLocation.get(location.id);

              return (
                <article
                  key={location.id}
                  data-testid={`location-row-${location.id}`}
                  style={{
                    ...styles.locationCard,
                    borderColor: assignment ? "#a5b4fc" : "#e5eaf1",
                  }}
                >
                  <div style={styles.locationTop}>
                    <strong>{location.id}</strong>
                    <span
                      style={{
                        ...styles.locationState,
                        color: assignment ? "#4338ca" : "#15803d",
                        background: assignment ? "#eef2ff" : "#ecfdf5",
                      }}
                    >
                      {assignment ? "Assigned" : "Available"}
                    </span>
                  </div>
                  <p style={styles.locationName}>{location.name}</p>
                  {assignment ? (
                    <p style={styles.locationProduct}>
                      {assignment.productName} · {assignment.productId}
                    </p>
                  ) : (
                    <p style={styles.locationProduct}>No product allocated</p>
                  )}
                  <div style={styles.locationMeta}>
                    <span>Zone {location.zone}</span>
                    <span>{location.capacityUnits} units</span>
                    <span>{location.pickDistanceMeters} m</span>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </div>
    </main>
  );
}

function SummaryCard({ label, value, testId }) {
  return (
    <article style={styles.summaryCard}>
      <span style={styles.summaryLabel}>{label}</span>
      <strong data-testid={testId} style={styles.summaryValue}>
        {value}
      </strong>
    </article>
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
    justifyContent: "space-between",
    alignItems: "center",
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
  subtitle: {
    margin: "7px 0 0",
    color: "#64748b",
    fontSize: 13,
    maxWidth: 650,
  },
  environment: {
    padding: "8px 12px",
    borderRadius: 20,
    background: "#e2e8f0",
    color: "#475569",
    fontSize: 10,
    fontWeight: 800,
    letterSpacing: 0.7,
  },
  panel: {
    padding: 20,
    marginBottom: 18,
    border: "1px solid #e5eaf1",
    borderRadius: 13,
    background: "#fff",
    boxShadow: "0 4px 16px rgba(15, 23, 42, 0.03)",
  },
  inventoryHeader: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 14,
    flexWrap: "wrap",
  },
  sectionTitle: { margin: 0, fontSize: 15, fontWeight: 800 },
  muted: { display: "block", marginTop: 5, color: "#94a3b8", fontSize: 11 },
  countGroup: { display: "flex", gap: 8 },
  countPill: {
    padding: "7px 10px",
    borderRadius: 20,
    background: "#f1f5f9",
    color: "#475569",
    fontSize: 11,
    fontWeight: 700,
  },
  actions: { display: "flex", gap: 9, flexWrap: "wrap", marginTop: 18 },
  primaryButton: {
    border: 0,
    borderRadius: 8,
    padding: "11px 15px",
    background: "#253c70",
    color: "#fff",
    fontSize: 11,
    fontWeight: 750,
    cursor: "pointer",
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
  },
  error: { margin: "12px 0 0", color: "#b91c1c", fontSize: 12 },
  summaryGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
    gap: 12,
    marginBottom: 18,
  },
  summaryCard: {
    padding: 17,
    border: "1px solid #e5eaf1",
    borderRadius: 11,
    background: "#fff",
  },
  summaryLabel: { display: "block", color: "#64748b", fontSize: 11 },
  summaryValue: { display: "block", marginTop: 9, fontSize: 25 },
  sectionHeader: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    flexWrap: "wrap",
    marginBottom: 14,
  },
  tableWrap: { overflowX: "auto" },
  table: { width: "100%", borderCollapse: "collapse", fontSize: 11 },
  th: {
    padding: "11px 10px",
    borderBottom: "1px solid #e5eaf1",
    color: "#64748b",
    textAlign: "left",
    fontSize: 10,
    whiteSpace: "nowrap",
  },
  td: { padding: "12px 10px", borderBottom: "1px solid #eef2f7" },
  subCell: { display: "block", marginTop: 4, color: "#94a3b8", fontSize: 10 },
  zone: {
    display: "inline-block",
    minWidth: 24,
    padding: "4px 7px",
    borderRadius: 6,
    background: "#eef2ff",
    color: "#4338ca",
    textAlign: "center",
    fontWeight: 800,
  },
  empty: { padding: 20, color: "#94a3b8", textAlign: "center", fontSize: 12 },
  unassignedRow: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 14,
    padding: "12px 2px",
    borderBottom: "1px solid #eef2f7",
    fontSize: 12,
  },
  reason: { maxWidth: 430, color: "#b45309", fontSize: 11, textAlign: "right" },
  success: { color: "#15803d", fontSize: 12 },
  locationGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
    gap: 10,
  },
  locationCard: {
    padding: 13,
    border: "1px solid",
    borderRadius: 10,
    background: "#fff",
  },
  locationTop: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
    fontSize: 12,
  },
  locationState: {
    padding: "5px 8px",
    borderRadius: 20,
    fontSize: 9,
    fontWeight: 800,
  },
  locationName: { margin: "9px 0 5px", fontSize: 11, color: "#475569" },
  locationProduct: {
    minHeight: 28,
    margin: "7px 0",
    fontSize: 11,
    fontWeight: 700,
  },
  locationMeta: {
    display: "flex",
    flexWrap: "wrap",
    gap: 10,
    paddingTop: 9,
    borderTop: "1px solid #eef2f7",
    color: "#94a3b8",
    fontSize: 10,
  },
};
