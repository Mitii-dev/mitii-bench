import React, { useMemo, useState } from "react";
import * as XLSX from "xlsx";

const ROW_COUNT = 5000;
const PREVIEW_LIMIT = 50;
const CHUNK_SIZE = 500;

const CATEGORIES = ["Hardware", "Software", "Services", "Office"];

const HEADERS = [
  "ID",
  "Name",
  "Category",
  "Amount",
  "Quantity",
  "Active",
  "Created At",
];

function createDataset() {
  return Array.from({ length: ROW_COUNT }, (_, index) => {
    const day = (index % 28) + 1;
    const month = index % 12;

    return {
      id: `ORD-${String(index + 1).padStart(5, "0")}`,
      name: `Product ${String((index % 120) + 1).padStart(3, "0")}`,
      category: CATEGORIES[index % CATEGORIES.length],
      amount: Number((((index % 2000) - 500) * 1.37).toFixed(2)),
      quantity: (index % 25) + 1,
      active: index % 2 === 0,
      createdAt: new Date(Date.UTC(2025, month, day)),
    };
  });
}

const DATA = createDataset();

function formatCurrency(value, currency) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
  }).format(value);
}

function formatDate(value, format) {
  if (!(value instanceof Date) || Number.isNaN(value.getTime())) return "";

  if (format === "localized") {
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "2-digit",
      year: "numeric",
      timeZone: "UTC",
    }).format(value);
  }

  return value.toISOString().slice(0, 10);
}

function escapeCsv(value) {
  const text = String(value ?? "");
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

function toCsv(rows, currency, dateFormat) {
  const lines = [HEADERS.map(escapeCsv).join(",")];

  for (const row of rows) {
    const values = [
      row.id,
      row.name,
      row.category,
      formatCurrency(row.amount, currency),
      row.quantity,
      row.active,
      formatDate(row.createdAt, dateFormat),
    ];

    lines.push(values.map(escapeCsv).join(","));
  }

  return `\uFEFF${lines.join("\r\n")}`;
}

async function prepareInChunks(rows, transform) {
  const result = [];

  for (let start = 0; start < rows.length; start += CHUNK_SIZE) {
    const chunk = rows.slice(start, start + CHUNK_SIZE);
    result.push(...chunk.map(transform));

    if (start + CHUNK_SIZE < rows.length) {
      await new Promise((resolve) => setTimeout(resolve, 0));
    }
  }

  return result;
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");

  anchor.href = url;
  anchor.download = filename;
  anchor.style.display = "none";

  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function buildWorkbook(rows, currency, dateFormat) {
  const worksheet = XLSX.utils.aoa_to_sheet(
    [
      HEADERS,
      ...rows.map((row) => [
        row.id,
        row.name,
        row.category,
        row.amount,
        row.quantity,
        row.active,
        row.createdAt,
      ]),
    ],
    { cellDates: true },
  );

  for (let rowIndex = 2; rowIndex <= rows.length + 1; rowIndex += 1) {
    const amountCell = worksheet[`D${rowIndex}`];
    const dateCell = worksheet[`G${rowIndex}`];

    if (amountCell && typeof amountCell.v === "number") {
      amountCell.t = "n";
      amountCell.z = currency === "EUR" ? "€#,##0.00" : "$#,##0.00";
    }

    if (dateCell) {
      dateCell.z = dateFormat === "localized" ? "mmm dd, yyyy" : "yyyy-mm-dd";
    }
  }

  worksheet["!cols"] = [
    { wch: 14 },
    { wch: 22 },
    { wch: 16 },
    { wch: 14 },
    { wch: 12 },
    { wch: 12 },
    { wch: 16 },
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Export");

  return workbook;
}

export function App() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [currency, setCurrency] = useState("USD");
  const [dateFormat, setDateFormat] = useState("iso");
  const [status, setStatus] = useState("Ready to export.");
  const [exporting, setExporting] = useState(false);

  const filteredRows = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return DATA.filter((row) => {
      const matchesSearch =
        !normalizedSearch ||
        row.name.toLowerCase().includes(normalizedSearch) ||
        row.id.toLowerCase().includes(normalizedSearch);

      const matchesCategory = category === "all" || row.category === category;

      return matchesSearch && matchesCategory;
    });
  }, [search, category]);

  const previewRows = filteredRows.slice(0, PREVIEW_LIMIT);

  async function exportCsv() {
    if (exporting || filteredRows.length === 0) return;

    setExporting(true);
    setStatus("Preparing CSV export...");

    try {
      const preparedRows = await prepareInChunks(filteredRows, (row) => row);
      const csv = toCsv(preparedRows, currency, dateFormat);

      downloadBlob(
        new Blob([csv], { type: "text/csv;charset=utf-8;" }),
        "spreadsheet-export.csv",
      );

      setStatus(`CSV export complete: ${preparedRows.length} rows exported.`);
    } catch {
      setStatus("CSV export failed. Please try again.");
    } finally {
      setExporting(false);
    }
  }

  async function exportXlsx() {
    if (exporting || filteredRows.length === 0) return;

    setExporting(true);
    setStatus("Preparing XLSX export...");

    try {
      const preparedRows = await prepareInChunks(filteredRows, (row) => row);
      const workbook = buildWorkbook(preparedRows, currency, dateFormat);
      const output = XLSX.write(workbook, {
        bookType: "xlsx",
        type: "array",
        cellDates: true,
        cellStyles: true,
      });

      downloadBlob(
        new Blob([output], {
          type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        }),
        "spreadsheet-export.xlsx",
      );

      setStatus(`XLSX export complete: ${preparedRows.length} rows exported.`);
    } catch {
      setStatus("XLSX export failed. Please try again.");
    } finally {
      setExporting(false);
    }
  }

  const styles = {
    page: {
      minHeight: "100vh",
      padding: 24,
      background: "#f4f6fa",
      color: "#172033",
      fontFamily: "Arial, sans-serif",
    },
    panel: {
      maxWidth: 1100,
      margin: "0 auto",
      padding: 24,
      background: "#fff",
      border: "1px solid #e1e6ef",
      borderRadius: 12,
    },
    controls: {
      display: "flex",
      flexWrap: "wrap",
      gap: 12,
      margin: "20px 0",
      alignItems: "end",
    },
    field: {
      display: "grid",
      gap: 6,
      minWidth: 150,
      flex: "1 1 170px",
    },
    input: {
      width: "100%",
      boxSizing: "border-box",
      padding: "10px 12px",
      border: "1px solid #cbd3df",
      borderRadius: 7,
      background: "#fff",
      color: "#172033",
    },
    button: {
      padding: "10px 15px",
      border: 0,
      borderRadius: 7,
      background: "#2457d6",
      color: "#fff",
      fontWeight: 600,
      cursor: "pointer",
    },
    tableWrap: {
      overflowX: "auto",
      border: "1px solid #e1e6ef",
      borderRadius: 8,
    },
    table: {
      width: "100%",
      borderCollapse: "collapse",
      fontSize: 13,
      whiteSpace: "nowrap",
    },
    cell: {
      padding: "10px 12px",
      textAlign: "left",
      borderBottom: "1px solid #edf0f5",
    },
  };

  return (
    <main style={styles.page} data-testid="spreadsheet-exporter">
      <section style={styles.panel}>
        <h1 style={{ marginTop: 0 }}>Spreadsheet Export Pipeline</h1>
        <p style={{ color: "#647086" }}>
          Filter records, choose export formatting, and download CSV or Excel.
        </p>

        <div style={styles.controls}>
          <label style={styles.field}>
            Search by name or ID
            <input
              data-testid="search-input"
              style={styles.input}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search records..."
            />
          </label>

          <label style={styles.field}>
            Category
            <select
              data-testid="category-filter"
              style={styles.input}
              value={category}
              onChange={(event) => setCategory(event.target.value)}
            >
              <option value="all">All categories</option>
              {CATEGORIES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>

          <label style={styles.field}>
            Currency format
            <select
              data-testid="currency-format"
              style={styles.input}
              value={currency}
              onChange={(event) => setCurrency(event.target.value)}
            >
              <option value="USD">USD ($)</option>
              <option value="EUR">EUR (€)</option>
            </select>
          </label>

          <label style={styles.field}>
            Date format
            <select
              data-testid="date-format"
              style={styles.input}
              value={dateFormat}
              onChange={(event) => setDateFormat(event.target.value)}
            >
              <option value="iso">ISO (YYYY-MM-DD)</option>
              <option value="localized">Localized (MMM DD, YYYY)</option>
            </select>
          </label>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            gap: 12,
            flexWrap: "wrap",
            marginBottom: 12,
          }}
        >
          <strong data-testid="filtered-row-count">
            {filteredRows.length} matching rows
          </strong>

          <span style={{ color: "#647086", fontSize: 13 }}>
            Showing {previewRows.length} of {filteredRows.length} matching rows
          </span>
        </div>

        <div style={{ display: "flex", gap: 10, marginBottom: 16 }}>
          <button
            data-testid="csv-export"
            type="button"
            style={styles.button}
            disabled={exporting || filteredRows.length === 0}
            onClick={exportCsv}
          >
            {exporting ? "Exporting..." : "Export CSV"}
          </button>

          <button
            data-testid="xlsx-export"
            type="button"
            style={{ ...styles.button, background: "#18794e" }}
            disabled={exporting || filteredRows.length === 0}
            onClick={exportXlsx}
          >
            {exporting ? "Exporting..." : "Export XLSX"}
          </button>
        </div>

        <p
          data-testid="export-status"
          role="status"
          aria-live="polite"
          style={{ minHeight: 20, color: "#475569" }}
        >
          {status}
        </p>

        <div style={styles.tableWrap} data-testid="spreadsheet-preview">
          <table style={styles.table}>
            <thead>
              <tr style={{ background: "#f7f9fc" }}>
                {HEADERS.map((header) => (
                  <th key={header} style={styles.cell}>
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {previewRows.map((row) => (
                <tr key={row.id}>
                  <td style={styles.cell}>{row.id}</td>
                  <td style={styles.cell}>{row.name}</td>
                  <td style={styles.cell}>{row.category}</td>
                  <td style={styles.cell}>
                    {formatCurrency(row.amount, currency)}
                  </td>
                  <td style={styles.cell}>{row.quantity}</td>
                  <td style={styles.cell}>{String(row.active)}</td>
                  <td style={styles.cell}>
                    {formatDate(row.createdAt, dateFormat)}
                  </td>
                </tr>
              ))}
              {previewRows.length === 0 && (
                <tr>
                  <td style={styles.cell} colSpan={HEADERS.length}>
                    No matching records.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
