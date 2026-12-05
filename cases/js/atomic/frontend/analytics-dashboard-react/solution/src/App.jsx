import { useCallback, useEffect, useMemo, useState } from "react";

const WIDGETS = [
  { id: "revenue", label: "Revenue", type: "kpi" },
  { id: "orders", label: "Orders", type: "kpi" },
  { id: "visitors", label: "Visitors", type: "kpi" },
  { id: "conversion", label: "Conversion Rate", type: "kpi" },
  { id: "revenue-chart", label: "Revenue Trend", type: "chart" },
  { id: "traffic-chart", label: "Traffic Trend", type: "chart" },
];

const CATEGORIES = ["SaaS", "Hardware", "Services"];
const REGIONS = ["North America", "Europe", "Asia Pacific"];

const INITIAL_ROWS = [
  {
    date: "2025-01-05",
    category: "SaaS",
    region: "North America",
    revenue: 4200,
    orders: 42,
    visitors: 1200,
  },
  {
    date: "2025-01-12",
    category: "Hardware",
    region: "Europe",
    revenue: 6100,
    orders: 36,
    visitors: 1450,
  },
  {
    date: "2025-01-19",
    category: "Services",
    region: "Asia Pacific",
    revenue: 3500,
    orders: 31,
    visitors: 980,
  },
  {
    date: "2025-02-02",
    category: "SaaS",
    region: "Europe",
    revenue: 5300,
    orders: 51,
    visitors: 1600,
  },
  {
    date: "2025-02-09",
    category: "Hardware",
    region: "North America",
    revenue: 7200,
    orders: 48,
    visitors: 1800,
  },
  {
    date: "2025-02-16",
    category: "Services",
    region: "Europe",
    revenue: 2800,
    orders: 25,
    visitors: 870,
  },
  {
    date: "2025-03-02",
    category: "SaaS",
    region: "Asia Pacific",
    revenue: 6400,
    orders: 62,
    visitors: 2100,
  },
  {
    date: "2025-03-09",
    category: "Hardware",
    region: "Europe",
    revenue: 4900,
    orders: 34,
    visitors: 1300,
  },
  {
    date: "2025-03-16",
    category: "Services",
    region: "North America",
    revenue: 3900,
    orders: 38,
    visitors: 1100,
  },
  {
    date: "2025-04-06",
    category: "SaaS",
    region: "North America",
    revenue: 8100,
    orders: 75,
    visitors: 2400,
  },
  {
    date: "2025-04-13",
    category: "Hardware",
    region: "Asia Pacific",
    revenue: 5700,
    orders: 41,
    visitors: 1550,
  },
  {
    date: "2025-04-20",
    category: "Services",
    region: "Europe",
    revenue: 0,
    orders: 0,
    visitors: 0,
  },
];

const DEFAULT_FILTERS = {
  startDate: "2025-01-01",
  endDate: "2025-04-30",
  categories: [],
  regions: [],
};

const DEFAULT_WIDGETS = [
  "revenue",
  "orders",
  "visitors",
  "conversion",
  "revenue-chart",
  "traffic-chart",
];

function readInitialState() {
  const params = new URLSearchParams(window.location.search);

  try {
    const urlWidgets = params.get("widgets");
    const urlFilters = params.get("filters");
    const stored = JSON.parse(
      localStorage.getItem("analytics-dashboard") || "null",
    );

    const filters = urlFilters
      ? { ...DEFAULT_FILTERS, ...JSON.parse(urlFilters) }
      : stored?.filters || DEFAULT_FILTERS;

    const widgets = urlWidgets
      ? JSON.parse(urlWidgets)
      : stored?.widgets || DEFAULT_WIDGETS;

    return {
      filters: {
        ...DEFAULT_FILTERS,
        ...filters,
        categories: Array.isArray(filters.categories) ? filters.categories : [],
        regions: Array.isArray(filters.regions) ? filters.regions : [],
      },
      widgets: Array.isArray(widgets)
        ? [
            ...new Set(
              widgets.filter((id) => WIDGETS.some((item) => item.id === id)),
            ),
          ]
        : DEFAULT_WIDGETS,
    };
  } catch {
    return { filters: DEFAULT_FILTERS, widgets: DEFAULT_WIDGETS };
  }
}

function formatCurrency(value) {
  if (!Number.isFinite(value)) return "—";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}

function formatNumber(value) {
  if (!Number.isFinite(value)) return "—";
  return new Intl.NumberFormat("en-US").format(value);
}

function getChartPoints(values) {
  if (!values.length) return "";
  const max = Math.max(...values, 1);
  return values
    .map((value, index) => {
      const x = 35 + (index / Math.max(values.length - 1, 1)) * 330;
      const y = 145 - (value / max) * 115;
      return `${x},${y}`;
    })
    .join(" ");
}

function Chart({ title, rows, field, testId, onSelect }) {
  const values = rows.map((row) => row[field]);
  const points = getChartPoints(values);
  const hasValues = values.some((value) => Number.isFinite(value) && value > 0);

  return (
    <section style={styles.widget} aria-label={title}>
      <h3>{title}</h3>
      {hasValues ? (
        <svg
          data-testid={testId}
          viewBox="0 0 400 180"
          role="img"
          aria-label={`${title} line chart`}
          style={{ width: "100%", maxHeight: 190 }}
        >
          {[30, 68, 106, 145].map((y) => (
            <line
              key={y}
              x1="30"
              y1={y}
              x2="375"
              y2={y}
              stroke="#e2e8f0"
              strokeDasharray="4 4"
            />
          ))}
          <polyline
            points={points}
            fill="none"
            stroke="#2563eb"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {values.map((value, index) => {
            const x = 35 + (index / Math.max(values.length - 1, 1)) * 330;
            const y = 145 - (value / Math.max(...values, 1)) * 115;
            return (
              <circle
                key={`${index}-${value}`}
                cx={x}
                cy={y}
                r="5"
                fill="#2563eb"
                tabIndex="0"
                role="button"
                aria-label={`${title} data point ${index + 1}: ${value}`}
                onClick={() => onSelect(rows[index])}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    onSelect(rows[index]);
                  }
                }}
              />
            );
          })}
        </svg>
      ) : (
        <p data-testid="missing-data" role="status">
          No data available for this chart and filter selection.
        </p>
      )}
    </section>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    padding: 24,
    background: "#f1f5f9",
    color: "#172554",
    fontFamily: "Arial, sans-serif",
    boxSizing: "border-box",
  },
  panel: {
    background: "#fff",
    border: "1px solid #e2e8f0",
    borderRadius: 12,
    padding: 16,
  },
  widget: {
    background: "#fff",
    border: "1px solid #e2e8f0",
    borderRadius: 12,
    padding: 16,
    minWidth: 0,
  },
  button: {
    padding: "8px 12px",
    border: "1px solid #cbd5e1",
    borderRadius: 7,
    background: "#fff",
    color: "#172554",
    cursor: "pointer",
  },
  input: {
    padding: 8,
    border: "1px solid #cbd5e1",
    borderRadius: 6,
    width: "100%",
    boxSizing: "border-box",
  },
};

export function App() {
  const initial = useMemo(readInitialState, []);
  const [filters, setFilters] = useState(initial.filters);
  const [widgets, setWidgets] = useState(initial.widgets);
  const [selectedDrilldown, setSelectedDrilldown] = useState(null);
  const [liveTick, setLiveTick] = useState(0);
  const [layoutStatus, setLayoutStatus] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setLiveTick((current) => current + 1);
    }, 5000);

    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const params = new URLSearchParams();
    params.set("filters", JSON.stringify(filters));
    params.set("widgets", JSON.stringify(widgets));
    window.history.replaceState(
      {},
      "",
      `${window.location.pathname}?${params.toString()}`,
    );
    localStorage.setItem(
      "analytics-dashboard",
      JSON.stringify({ filters, widgets }),
    );
  }, [filters, widgets]);

  const filteredRows = useMemo(() => {
    return INITIAL_ROWS.filter((row) => {
      const inDateRange =
        row.date >= filters.startDate && row.date <= filters.endDate;
      const inCategory =
        filters.categories.length === 0 ||
        filters.categories.includes(row.category);
      const inRegion =
        filters.regions.length === 0 || filters.regions.includes(row.region);

      return inDateRange && inCategory && inRegion;
    }).map((row) => ({
      ...row,
      revenue: row.revenue ? row.revenue + liveTick * 25 : 0,
      visitors: row.visitors ? row.visitors + liveTick * 5 : 0,
    }));
  }, [filters, liveTick]);

  const totals = useMemo(() => {
    const validRows = filteredRows.filter(
      (row) =>
        Number.isFinite(row.revenue) &&
        Number.isFinite(row.orders) &&
        Number.isFinite(row.visitors),
    );

    if (validRows.length === 0) {
      return {
        revenue: null,
        orders: null,
        visitors: null,
        conversion: null,
      };
    }

    const revenue = validRows.reduce((sum, row) => sum + row.revenue, 0);
    const orders = validRows.reduce((sum, row) => sum + row.orders, 0);
    const visitors = validRows.reduce((sum, row) => sum + row.visitors, 0);

    return {
      revenue,
      orders,
      visitors,
      conversion: visitors > 0 ? (orders / visitors) * 100 : null,
    };
  }, [filteredRows]);

  const updateFilter = useCallback((key, value) => {
    setFilters((current) => ({ ...current, [key]: value }));
  }, []);

  function toggleMultiFilter(key, value) {
    setFilters((current) => {
      const selected = current[key];
      return {
        ...current,
        [key]: selected.includes(value)
          ? selected.filter((item) => item !== value)
          : [...selected, value],
      };
    });
  }

  function resetFilters() {
    setFilters(DEFAULT_FILTERS);
    setSelectedDrilldown(null);
  }

  function addWidget(id) {
    if (!WIDGETS.some((widget) => widget.id === id)) return;
    setWidgets((current) =>
      current.includes(id) ? current : [...current, id],
    );
  }

  function removeWidget(id) {
    setWidgets((current) => current.filter((item) => item !== id));
  }

  function moveWidget(id, direction) {
    setWidgets((current) => {
      const index = current.indexOf(id);
      const target = index + direction;
      if (index < 0 || target < 0 || target >= current.length) return current;

      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  function exportLayout() {
    const payload = {
      version: 1,
      widgets,
      filters,
    };
    const json = JSON.stringify(payload, null, 2);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "analytics-dashboard-layout.json";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    setLayoutStatus("Layout exported successfully.");
  }

  function importLayout(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (
          parsed.version !== 1 ||
          !Array.isArray(parsed.widgets) ||
          !parsed.filters ||
          !Array.isArray(parsed.filters.categories) ||
          !Array.isArray(parsed.filters.regions)
        ) {
          throw new Error("Unsupported layout format.");
        }

        const validWidgets = [
          ...new Set(
            parsed.widgets.filter((id) =>
              WIDGETS.some((item) => item.id === id),
            ),
          ),
        ];

        if (validWidgets.length !== parsed.widgets.length) {
          throw new Error("Layout contains unknown or duplicate widgets.");
        }

        const nextFilters = {
          ...DEFAULT_FILTERS,
          ...parsed.filters,
        };

        if (
          !nextFilters.startDate ||
          !nextFilters.endDate ||
          nextFilters.startDate > nextFilters.endDate ||
          !nextFilters.categories.every((item) => CATEGORIES.includes(item)) ||
          !nextFilters.regions.every((item) => REGIONS.includes(item))
        ) {
          throw new Error("Layout contains invalid filters.");
        }

        setWidgets(validWidgets);
        setFilters(nextFilters);
        setLayoutStatus("Layout imported successfully.");
      } catch (error) {
        setLayoutStatus(error.message || "Unable to import layout.");
      } finally {
        event.target.value = "";
      }
    };

    reader.onerror = () => {
      setLayoutStatus("Unable to read the selected layout file.");
      event.target.value = "";
    };

    reader.readAsText(file);
  }

  function openDrilldown(title, details) {
    setSelectedDrilldown({ title, details });
  }

  function renderWidget(id) {
    const definition = WIDGETS.find((widget) => widget.id === id);
    if (!definition) return null;

    if (definition.type === "kpi") {
      const value =
        id === "revenue"
          ? formatCurrency(totals.revenue)
          : id === "orders"
            ? formatNumber(totals.orders)
            : id === "visitors"
              ? formatNumber(totals.visitors)
              : totals.conversion === null
                ? "—"
                : `${totals.conversion.toFixed(2)}%`;

      return (
        <button
          type="button"
          key={id}
          style={{ ...styles.widget, textAlign: "left", cursor: "pointer" }}
          aria-label={`Open ${definition.label} details`}
          onClick={() =>
            openDrilldown(definition.label, [
              `Current value: ${value}`,
              `Records: ${filteredRows.length}`,
              `Categories: ${filters.categories.join(", ") || "All"}`,
              `Regions: ${filters.regions.join(", ") || "All"}`,
            ])
          }
        >
          <span style={{ color: "#64748b", fontSize: 13 }}>
            {definition.label}
          </span>
          <strong style={{ display: "block", fontSize: 27, marginTop: 8 }}>
            {value}
          </strong>
          <small style={{ color: "#64748b" }}>View details</small>
        </button>
      );
    }

    if (id === "revenue-chart") {
      return (
        <Chart
          key={id}
          title="Revenue trend"
          rows={filteredRows}
          field="revenue"
          testId="revenue-chart"
          onSelect={(row) =>
            openDrilldown("Revenue data point", [
              `Date: ${row.date}`,
              `Revenue: ${formatCurrency(row.revenue)}`,
              `Category: ${row.category}`,
              `Region: ${row.region}`,
            ])
          }
        />
      );
    }

    return (
      <Chart
        key={id}
        title="Traffic trend"
        rows={filteredRows}
        field="visitors"
        testId="traffic-chart"
        onSelect={(row) =>
          openDrilldown("Traffic data point", [
            `Date: ${row.date}`,
            `Visitors: ${formatNumber(row.visitors)}`,
            `Category: ${row.category}`,
            `Region: ${row.region}`,
          ])
        }
      />
    );
  }

  const availableWidgets = WIDGETS.filter(
    (widget) => !widgets.includes(widget.id),
  );

  return (
    <main data-testid="analytics-dashboard" style={styles.page}>
      <header
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 12,
          marginBottom: 20,
        }}
      >
        <div>
          <h1 style={{ margin: 0 }}>Analytics Dashboard</h1>
          <p style={{ color: "#64748b", marginBottom: 0 }}>
            Monitor business performance and trends.
          </p>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <span data-testid="live-status" role="status" style={{ padding: 8 }}>
            <span aria-hidden="true">●</span> Live · {liveTick}
          </span>
          <button
            type="button"
            style={styles.button}
            onClick={() => setMobileMenuOpen((open) => !open)}
            aria-expanded={mobileMenuOpen}
          >
            Widget options
          </button>
          <button
            type="button"
            data-testid="export-layout"
            style={styles.button}
            onClick={exportLayout}
          >
            Export layout
          </button>
          <label style={styles.button}>
            Import layout
            <input
              type="file"
              accept="application/json,.json"
              data-testid="import-layout"
              aria-label="Import layout"
              onChange={importLayout}
              style={{ display: "none" }}
            />
          </label>
          <input
            type="file"
            accept="application/json,.json"
            data-testid="layout-file-input"
            aria-label="Layout JSON file"
            onChange={importLayout}
            style={{ display: "none" }}
          />
        </div>
      </header>

      {layoutStatus && (
        <p data-testid="layout-status" role="status">
          {layoutStatus}
        </p>
      )}

      <section
        style={{
          ...styles.panel,
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
          gap: 12,
          marginBottom: 18,
        }}
        aria-label="Dashboard filters"
      >
        <div>
          <label htmlFor="start-date">Start date</label>
          <input
            id="start-date"
            type="date"
            data-testid="start-date"
            value={filters.startDate}
            onChange={(event) => updateFilter("startDate", event.target.value)}
            style={styles.input}
          />
        </div>
        <div>
          <label htmlFor="end-date">End date</label>
          <input
            id="end-date"
            type="date"
            data-testid="end-date"
            value={filters.endDate}
            onChange={(event) => updateFilter("endDate", event.target.value)}
            style={styles.input}
          />
        </div>
        <div>
          <label htmlFor="category-filter">Categories</label>
          <select
            id="category-filter"
            data-testid="category-filter"
            multiple
            value={filters.categories}
            onChange={(event) =>
              updateFilter(
                "categories",
                Array.from(
                  event.target.selectedOptions,
                  (option) => option.value,
                ),
              )
            }
            style={{ ...styles.input, minHeight: 72 }}
          >
            {CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="region-filter">Regions</label>
          <select
            id="region-filter"
            data-testid="region-filter"
            multiple
            value={filters.regions}
            onChange={(event) =>
              updateFilter(
                "regions",
                Array.from(
                  event.target.selectedOptions,
                  (option) => option.value,
                ),
              )
            }
            style={{ ...styles.input, minHeight: 72 }}
          >
            {REGIONS.map((region) => (
              <option key={region} value={region}>
                {region}
              </option>
            ))}
          </select>
        </div>
        <button
          type="button"
          data-testid="date-filter"
          style={{ ...styles.button, alignSelf: "end" }}
          onClick={() => {
            if (filters.startDate > filters.endDate) {
              setLayoutStatus(
                "Invalid date range: start date must be before end date.",
              );
            } else {
              setLayoutStatus("Filters applied.");
            }
          }}
        >
          Apply filters
        </button>
        <button
          type="button"
          data-testid="reset-filters"
          style={{ ...styles.button, alignSelf: "end" }}
          onClick={resetFilters}
        >
          Reset filters
        </button>
      </section>

      {filters.startDate > filters.endDate && (
        <p role="alert">Start date must be before or equal to end date.</p>
      )}

      {mobileMenuOpen && (
        <section
          data-testid="widget-library"
          style={{ ...styles.panel, marginBottom: 18 }}
        >
          <h2 style={{ marginTop: 0 }}>Widget library</h2>
          {availableWidgets.length === 0 ? (
            <p>All available widgets are already on your dashboard.</p>
          ) : (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {availableWidgets.map((widget) => (
                <button
                  type="button"
                  key={widget.id}
                  data-testid="widget-item"
                  style={styles.button}
                  onClick={() => addWidget(widget.id)}
                >
                  <span>{widget.label}</span>{" "}
                  <span data-testid="add-widget">Add</span>
                </button>
              ))}
            </div>
          )}
        </section>
      )}

      {filteredRows.length === 0 && (
        <p data-testid="missing-data" role="status">
          No data matches the selected filters.
        </p>
      )}

      <section
        data-testid="dashboard-grid"
        style={{
          display: "grid",
          gridTemplateColumns:
            "repeat(auto-fit, minmax(min(100%, 280px), 1fr))",
          gap: 14,
          alignItems: "stretch",
        }}
      >
        {widgets.map((id, index) => (
          <div key={id} style={{ minWidth: 0, position: "relative" }}>
            {renderWidget(id)}
            <div style={{ display: "flex", gap: 5, marginTop: 5 }}>
              <button
                type="button"
                data-testid="move-widget-up"
                aria-label={`Move ${WIDGETS.find((item) => item.id === id)?.label} up`}
                disabled={index === 0}
                style={styles.button}
                onClick={() => moveWidget(id, -1)}
              >
                ↑
              </button>
              <button
                type="button"
                data-testid="move-widget-down"
                aria-label={`Move ${WIDGETS.find((item) => item.id === id)?.label} down`}
                disabled={index === widgets.length - 1}
                style={styles.button}
                onClick={() => moveWidget(id, 1)}
              >
                ↓
              </button>
              <button
                type="button"
                data-testid="remove-widget"
                aria-label={`Remove ${WIDGETS.find((item) => item.id === id)?.label}`}
                style={styles.button}
                onClick={() => removeWidget(id)}
              >
                Remove
              </button>
            </div>
          </div>
        ))}
      </section>

      {selectedDrilldown && (
        <section
          data-testid="drilldown-panel"
          role="dialog"
          aria-modal="false"
          aria-labelledby="drilldown-title"
          style={{ ...styles.panel, marginTop: 18 }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 12,
            }}
          >
            <h2 id="drilldown-title">{selectedDrilldown.title}</h2>
            <button
              type="button"
              data-testid="close-drilldown"
              style={styles.button}
              onClick={() => setSelectedDrilldown(null)}
            >
              Close
            </button>
          </div>
          <ul>
            {selectedDrilldown.details.map((detail) => (
              <li key={detail}>{detail}</li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}

export default App;
