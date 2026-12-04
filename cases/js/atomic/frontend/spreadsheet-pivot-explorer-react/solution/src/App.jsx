import React, { useMemo, useState } from "react";

const SOURCE_DATA = [
  {
    id: 1,
    region: "North",
    product: "Widget",
    quarter: "Q1",
    channel: "Online",
    sales: 120,
    units: 3,
  },
  {
    id: 2,
    region: "North",
    product: "Widget",
    quarter: "Q2",
    channel: "Retail",
    sales: 150,
    units: 4,
  },
  {
    id: 3,
    region: "North",
    product: "Gadget",
    quarter: "Q1",
    channel: "Online",
    sales: 80,
    units: 2,
  },
  {
    id: 4,
    region: "North",
    product: "Gadget",
    quarter: "Q2",
    channel: "Retail",
    sales: 100,
    units: 2,
  },
  {
    id: 5,
    region: "South",
    product: "Widget",
    quarter: "Q1",
    channel: "Online",
    sales: 90,
    units: 2,
  },
  {
    id: 6,
    region: "South",
    product: "Widget",
    quarter: "Q2",
    channel: "Retail",
    sales: 110,
    units: 3,
  },
  {
    id: 7,
    region: "South",
    product: "Gadget",
    quarter: "Q1",
    channel: "Online",
    sales: 60,
    units: 1,
  },
  {
    id: 8,
    region: "South",
    product: "Gadget",
    quarter: "Q2",
    channel: "Retail",
    sales: 70,
    units: 2,
  },
  {
    id: 9,
    region: "East",
    product: "Widget",
    quarter: "Q1",
    channel: "Online",
    sales: 130,
    units: 3,
  },
  {
    id: 10,
    region: "East",
    product: "Widget",
    quarter: "Q2",
    channel: "Retail",
    sales: 140,
    units: 3,
  },
  {
    id: 11,
    region: "East",
    product: "Gadget",
    quarter: "Q1",
    channel: "Online",
    sales: 75,
    units: 2,
  },
  {
    id: 12,
    region: "East",
    product: "Gadget",
    quarter: "Q2",
    channel: "Retail",
    sales: 85,
    units: 2,
  },
];

const DIMENSIONS = [
  { value: "region", label: "Region" },
  { value: "product", label: "Product" },
  { value: "quarter", label: "Quarter" },
  { value: "channel", label: "Channel" },
];

const AGGREGATIONS = [
  { value: "sum", label: "Sum" },
  { value: "average", label: "Average" },
  { value: "count", label: "Count" },
  { value: "minimum", label: "Minimum" },
  { value: "maximum", label: "Maximum" },
];

const styles = {
  page: {
    minHeight: "100vh",
    padding: "32px 18px",
    background: "#f3f5f9",
    color: "#172033",
    fontFamily: "Inter, system-ui, sans-serif",
  },
  container: {
    maxWidth: 1180,
    margin: "0 auto",
  },
  header: {
    marginBottom: 24,
  },
  title: {
    margin: "0 0 8px",
    fontSize: 28,
    fontWeight: 750,
  },
  subtitle: {
    margin: 0,
    color: "#68748a",
    lineHeight: 1.6,
  },
  panel: {
    background: "#fff",
    border: "1px solid #e1e6ef",
    borderRadius: 12,
    padding: 20,
    marginBottom: 18,
  },
  sectionTitle: {
    margin: "0 0 16px",
    fontSize: 16,
    fontWeight: 700,
  },
  controls: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))",
    gap: 14,
  },
  field: {
    display: "flex",
    flexDirection: "column",
    gap: 7,
  },
  label: {
    fontSize: 13,
    fontWeight: 650,
    color: "#344054",
  },
  select: {
    width: "100%",
    minWidth: 0,
    padding: "10px 11px",
    border: "1px solid #cbd5e1",
    borderRadius: 7,
    background: "#fff",
    color: "#172033",
  },
  stats: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
    gap: 12,
  },
  stat: {
    border: "1px solid #e1e6ef",
    borderRadius: 9,
    padding: 14,
    background: "#fafcff",
  },
  statLabel: {
    color: "#68748a",
    fontSize: 12,
    marginBottom: 6,
  },
  statValue: {
    fontSize: 24,
    fontWeight: 750,
  },
  tableWrap: {
    overflowX: "auto",
    width: "100%",
  },
  table: {
    width: "100%",
    borderCollapse: "collapse",
    fontSize: 13,
    minWidth: 620,
  },
  th: {
    padding: "12px",
    textAlign: "right",
    background: "#f5f7fb",
    borderBottom: "1px solid #e1e6ef",
    whiteSpace: "nowrap",
  },
  rowHeader: {
    padding: "12px",
    textAlign: "left",
    background: "#f5f7fb",
    borderBottom: "1px solid #e1e6ef",
    whiteSpace: "nowrap",
  },
  td: {
    padding: "12px",
    textAlign: "right",
    borderBottom: "1px solid #edf0f5",
    fontVariantNumeric: "tabular-nums",
  },
  rowLabel: {
    padding: "12px",
    textAlign: "left",
    borderBottom: "1px solid #edf0f5",
    fontWeight: 650,
  },
  totalCell: {
    padding: "12px",
    textAlign: "right",
    borderBottom: "1px solid #d8dfeb",
    background: "#f8faff",
    fontWeight: 750,
    fontVariantNumeric: "tabular-nums",
  },
  empty: {
    padding: 24,
    textAlign: "center",
    color: "#68748a",
  },
  hint: {
    color: "#68748a",
    fontSize: 12,
    margin: "12px 0 0",
  },
};

function formatValue(value) {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return "—";
  }

  return Number(value.toFixed(2)).toString();
}

function getUniqueValues(rows, field) {
  if (!field || field === "none") return [];

  return [...new Set(rows.map((row) => String(row[field])))].sort((a, b) =>
    a.localeCompare(b, undefined, { numeric: true }),
  );
}

function aggregateRows(rows, measure, aggregation) {
  if (rows.length === 0) return null;

  if (aggregation === "count") {
    return rows.length;
  }

  const values = rows.map((row) => Number(row[measure]));

  if (values.some((value) => !Number.isFinite(value))) {
    return null;
  }

  switch (aggregation) {
    case "average":
      return values.reduce((sum, value) => sum + value, 0) / values.length;
    case "minimum":
      return Math.min(...values);
    case "maximum":
      return Math.max(...values);
    case "sum":
    default:
      return values.reduce((sum, value) => sum + value, 0);
  }
}

function buildPivot(rows, rowDimension, columnDimension, measure, aggregation) {
  const rowValues = getUniqueValues(rows, rowDimension);
  const columnValues =
    columnDimension === "none"
      ? ["Value"]
      : getUniqueValues(rows, columnDimension);

  const pivotRows = rowValues.map((rowValue) => {
    const matchingRows = rows.filter(
      (row) => String(row[rowDimension]) === rowValue,
    );

    const cells = columnValues.map((columnValue) => {
      const bucket =
        columnDimension === "none"
          ? matchingRows
          : matchingRows.filter(
              (row) => String(row[columnDimension]) === columnValue,
            );

      return {
        key: columnValue,
        value: aggregateRows(bucket, measure, aggregation),
      };
    });

    return {
      key: rowValue,
      cells,
      total: aggregateRows(matchingRows, measure, aggregation),
    };
  });

  const columnTotals = columnValues.map((columnValue) => {
    const bucket =
      columnDimension === "none"
        ? rows
        : rows.filter((row) => String(row[columnDimension]) === columnValue);

    return {
      key: columnValue,
      value: aggregateRows(bucket, measure, aggregation),
    };
  });

  return {
    rowValues,
    columnValues,
    rows: pivotRows,
    columnTotals,
    grandTotal: aggregateRows(rows, measure, aggregation),
  };
}

function SelectField({
  id,
  label,
  value,
  onChange,
  options,
  disabled = false,
}) {
  return (
    <div style={styles.field}>
      <label htmlFor={id} style={styles.label}>
        {label}
      </label>
      <select
        id={id}
        data-testid={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        disabled={disabled}
        style={styles.select}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}

export function App() {
  const [rowDimension, setRowDimension] = useState("region");
  const [columnDimension, setColumnDimension] = useState("quarter");
  const [measure, setMeasure] = useState("sales");
  const [aggregation, setAggregation] = useState("sum");
  const [filterField, setFilterField] = useState("none");
  const [filterValue, setFilterValue] = useState("all");

  const filterOptions = useMemo(() => {
    if (filterField === "none") return [];

    return getUniqueValues(SOURCE_DATA, filterField);
  }, [filterField]);

  const filteredRows = useMemo(() => {
    if (filterField === "none" || filterValue === "all") {
      return SOURCE_DATA;
    }

    return SOURCE_DATA.filter(
      (row) => String(row[filterField]) === filterValue,
    );
  }, [filterField, filterValue]);

  const pivot = useMemo(
    () =>
      buildPivot(
        filteredRows,
        rowDimension,
        columnDimension,
        measure,
        aggregation,
      ),
    [filteredRows, rowDimension, columnDimension, measure, aggregation],
  );

  const filterFieldOptions = [
    { value: "none", label: "No filter" },
    ...DIMENSIONS,
  ];

  const columnOptions = [{ value: "none", label: "None" }, ...DIMENSIONS];

  const filterValueOptions = [
    { value: "all", label: "All values" },
    ...filterOptions.map((value) => ({ value, label: value })),
  ];

  return (
    <main data-testid="pivot-explorer" style={styles.page}>
      <div style={styles.container}>
        <header style={styles.header}>
          <h1 style={styles.title}>Pivot Table Explorer</h1>
          <p style={styles.subtitle}>
            Group, filter, and summarize sales data across configurable
            dimensions and measures.
          </p>
        </header>

        <section style={styles.panel}>
          <h2 style={styles.sectionTitle}>Pivot configuration</h2>

          <div style={styles.controls}>
            <SelectField
              id="row-dimension"
              label="Row dimension"
              value={rowDimension}
              onChange={setRowDimension}
              options={DIMENSIONS}
            />

            <SelectField
              id="column-dimension"
              label="Column dimension"
              value={columnDimension}
              onChange={setColumnDimension}
              options={columnOptions}
            />

            <SelectField
              id="measure"
              label="Measure"
              value={measure}
              onChange={setMeasure}
              options={[
                { value: "sales", label: "Sales" },
                { value: "units", label: "Units" },
              ]}
            />

            <SelectField
              id="aggregation"
              label="Aggregation"
              value={aggregation}
              onChange={setAggregation}
              options={AGGREGATIONS}
            />

            <SelectField
              id="filter-field"
              label="Filter field"
              value={filterField}
              onChange={(value) => {
                setFilterField(value);
                setFilterValue("all");
              }}
              options={filterFieldOptions}
            />

            <SelectField
              id="filter-value"
              label="Filter value"
              value={filterValue}
              onChange={setFilterValue}
              options={filterValueOptions}
              disabled={filterField === "none"}
            />
          </div>

          <p style={styles.hint}>
            The sample dataset contains {SOURCE_DATA.length} sales records.
            Configuration changes update the pivot automatically.
          </p>
        </section>

        <section style={styles.panel}>
          <h2 style={styles.sectionTitle}>Dataset summary</h2>

          <div style={styles.stats}>
            <div style={styles.stat}>
              <div style={styles.statLabel}>Source records</div>
              <div data-testid="source-row-count" style={styles.statValue}>
                {SOURCE_DATA.length}
              </div>
            </div>

            <div style={styles.stat}>
              <div style={styles.statLabel}>Filtered records</div>
              <div data-testid="filtered-row-count" style={styles.statValue}>
                {filteredRows.length}
              </div>
            </div>

            <div style={styles.stat}>
              <div style={styles.statLabel}>Row groups</div>
              <div data-testid="group-count" style={styles.statValue}>
                {pivot.rowValues.length}
              </div>
            </div>
          </div>
        </section>

        <section style={styles.panel}>
          <h2 style={styles.sectionTitle}>Pivot results</h2>

          {filteredRows.length === 0 ? (
            <div style={styles.empty} role="status">
              No records match the selected filter.
            </div>
          ) : (
            <div style={styles.tableWrap}>
              <table data-testid="pivot-table" style={styles.table}>
                <thead>
                  <tr>
                    <th scope="col" style={styles.rowHeader}>
                      {
                        DIMENSIONS.find(
                          (dimension) => dimension.value === rowDimension,
                        )?.label
                      }
                    </th>

                    {pivot.columnValues.map((columnValue) => (
                      <th scope="col" key={columnValue} style={styles.th}>
                        {columnValue}
                      </th>
                    ))}

                    <th scope="col" style={styles.th}>
                      Total
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {pivot.rows.map((row) => (
                    <tr data-testid="pivot-row" key={row.key}>
                      <th scope="row" style={styles.rowLabel}>
                        {row.key}
                      </th>

                      {row.cells.map((cell) => (
                        <td key={cell.key} style={styles.td}>
                          {formatValue(cell.value)}
                        </td>
                      ))}

                      <td style={styles.totalCell}>{formatValue(row.total)}</td>
                    </tr>
                  ))}

                  <tr data-testid="pivot-grand-total">
                    <th scope="row" style={styles.rowLabel}>
                      Grand total
                    </th>

                    {pivot.columnTotals.map((cell) => (
                      <td key={cell.key} style={styles.totalCell}>
                        {formatValue(cell.value)}
                      </td>
                    ))}

                    <td style={styles.totalCell}>
                      {formatValue(pivot.grandTotal)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

