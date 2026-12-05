import React, { useMemo, useState } from "react";
import * as XLSX from "xlsx";

const TARGET_FIELDS = [
  {
    key: "customer_id",
    label: "Customer ID",
    required: true,
    aliases: ["customer_id", "customer id", "id", "customerid"],
  },
  {
    key: "full_name",
    label: "Full Name",
    required: true,
    aliases: ["full_name", "full name", "name", "customer_name"],
  },
  {
    key: "email",
    label: "Email",
    required: true,
    aliases: ["email", "email_address", "email address"],
  },
  {
    key: "signup_date",
    label: "Signup Date",
    required: false,
    aliases: ["signup_date", "signup date", "date", "registration_date"],
  },
  {
    key: "monthly_spend",
    label: "Monthly Spend",
    required: false,
    aliases: ["monthly_spend", "monthly spend", "spend", "amount"],
  },
];

const styles = {
  page: {
    minHeight: "100vh",
    padding: "32px 16px",
    background: "#f3f5f9",
    color: "#172033",
    fontFamily: "Inter, system-ui, sans-serif",
  },
  container: {
    maxWidth: 1120,
    margin: "0 auto",
  },
  header: {
    marginBottom: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: 750,
    margin: "0 0 8px",
  },
  subtitle: {
    color: "#68748a",
    margin: 0,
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
    fontSize: 16,
    fontWeight: 700,
    margin: "0 0 14px",
  },
  upload: {
    border: "2px dashed #cbd5e1",
    borderRadius: 10,
    padding: 28,
    textAlign: "center",
    background: "#fafcff",
  },
  button: {
    border: 0,
    borderRadius: 8,
    padding: "10px 16px",
    background: "#2458a6",
    color: "#fff",
    fontWeight: 650,
    cursor: "pointer",
  },
  secondaryButton: {
    border: "1px solid #cbd5e1",
    borderRadius: 8,
    padding: "9px 14px",
    background: "#fff",
    color: "#25324a",
    fontWeight: 600,
    cursor: "pointer",
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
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
    padding: "10px 11px",
    border: "1px solid #cbd5e1",
    borderRadius: 7,
    background: "#fff",
    color: "#172033",
  },
  muted: {
    color: "#68748a",
    fontSize: 13,
  },
  stats: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
    gap: 12,
    marginBottom: 16,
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
    minWidth: 720,
  },
  th: {
    padding: "11px 12px",
    textAlign: "left",
    background: "#f5f7fb",
    borderBottom: "1px solid #e1e6ef",
    whiteSpace: "nowrap",
  },
  td: {
    padding: "11px 12px",
    borderBottom: "1px solid #edf0f5",
    verticalAlign: "top",
  },
  error: {
    padding: 12,
    borderRadius: 8,
    background: "#fff1f0",
    border: "1px solid #fecaca",
    color: "#b42318",
    fontSize: 13,
    marginTop: 12,
  },
  success: {
    padding: 12,
    borderRadius: 8,
    background: "#ecfdf3",
    border: "1px solid #abefc6",
    color: "#067647",
    fontSize: 13,
    marginTop: 12,
  },
  badge: {
    display: "inline-block",
    padding: "3px 8px",
    borderRadius: 20,
    fontSize: 11,
    fontWeight: 700,
  },
};

function normalizeHeader(value) {
  return String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");
}

function getDefaultMappings(headers) {
  const result = {};

  TARGET_FIELDS.forEach((field) => {
    const match = headers.find((header) => {
      const normalized = normalizeHeader(header);
      return field.aliases.some(
        (alias) => normalizeHeader(alias) === normalized,
      );
    });

    result[field.key] = match ?? "";
  });

  return result;
}

function parseRows(matrix) {
  if (!Array.isArray(matrix) || matrix.length === 0) {
    throw new Error("The uploaded file is empty.");
  }

  const headers = matrix[0].map(
    (value, index) => String(value ?? "").trim() || `Column ${index + 1}`,
  );

  if (!headers.some((header) => header.trim())) {
    throw new Error("The file does not contain usable column headers.");
  }

  const rows = matrix
    .slice(1)
    .map((values, index) => {
      const source = {};

      headers.forEach((header, columnIndex) => {
        source[header] = values?.[columnIndex] ?? "";
      });

      return {
        sourceRow: index + 2,
        source,
      };
    })
    .filter(({ source }) =>
      Object.values(source).some((value) => String(value ?? "").trim() !== ""),
    );

  if (rows.length === 0) {
    throw new Error("The file contains headers but no data rows.");
  }

  return { headers, rows };
}

async function readFileMatrix(file) {
  const extension = file.name.split(".").pop()?.toLowerCase();

  if (extension !== "csv" && extension !== "xlsx") {
    throw new Error("Unsupported file type. Upload a CSV or XLSX file.");
  }

  let workbook;

  if (extension === "csv") {
    const text = await file.text();
    workbook = XLSX.read(text, {
      type: "string",
      raw: true,
      cellDates: true,
    });
  } else {
    const buffer = await file.arrayBuffer();
    workbook = XLSX.read(buffer, {
      type: "array",
      raw: false,
      cellDates: true,
    });
  }

  const firstSheet = workbook.SheetNames[0];

  if (!firstSheet) {
    throw new Error("The workbook does not contain a worksheet.");
  }

  const worksheet = workbook.Sheets[firstSheet];

  return XLSX.utils.sheet_to_json(worksheet, {
    header: 1,
    defval: "",
    raw: false,
    blankrows: false,
  });
}

function parsePositiveInteger(value) {
  const text = String(value ?? "").trim();

  if (!/^\d+$/.test(text)) return null;

  const number = Number(text);

  return Number.isSafeInteger(number) && number > 0 ? number : null;
}

function parseNonNegativeNumber(value) {
  const text = String(value ?? "").trim();

  if (!text) return "";

  const number = Number(text);

  return Number.isFinite(number) && number >= 0 ? number : null;
}

function normalizeDate(value) {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    const year = value.getUTCFullYear();
    const month = String(value.getUTCMonth() + 1).padStart(2, "0");
    const day = String(value.getUTCDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  const text = String(value ?? "").trim();
  if (!text) return "";

  // Preserve date-only values without timezone conversion.
  const isoMatch = text.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);

  if (isoMatch) {
    const [, year, month, day] = isoMatch;
    const date = new Date(
      Date.UTC(Number(year), Number(month) - 1, Number(day)),
    );

    if (
      date.getUTCFullYear() === Number(year) &&
      date.getUTCMonth() === Number(month) - 1 &&
      date.getUTCDate() === Number(day)
    ) {
      return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    }

    return null;
  }

  const parsed = new Date(text);
  if (Number.isNaN(parsed.getTime())) return null;

  return [
    parsed.getFullYear(),
    String(parsed.getMonth() + 1).padStart(2, "0"),
    String(parsed.getDate()).padStart(2, "0"),
  ].join("-");
}

function transformRow(row, mappings) {
  const output = {};
  const errors = [];

  TARGET_FIELDS.forEach((field) => {
    const sourceColumn = mappings[field.key];

    if (!sourceColumn) {
      if (field.required) {
        errors.push(`${field.label}: required column is not mapped.`);
      }

      output[field.key] = "";
      return;
    }

    const rawValue = row.source[sourceColumn];
    const text = String(rawValue ?? "").trim();

    if (field.key === "customer_id") {
      if (!text) {
        errors.push("Customer ID is required.");
        output.customer_id = "";
      } else {
        const parsed = parsePositiveInteger(rawValue);
        if (parsed === null) {
          errors.push("Customer ID must be a positive integer.");
          output.customer_id = rawValue;
        } else {
          output.customer_id = parsed;
        }
      }
      return;
    }

    if (field.key === "full_name") {
      output.full_name = text;

      if (!text) errors.push("Full Name is required.");
      return;
    }

    if (field.key === "email") {
      const email = text.toLowerCase();
      output.email = email;

      if (!email) {
        errors.push("Email is required.");
      } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        errors.push("Email must be a valid email address.");
      }
      return;
    }

    if (field.key === "signup_date") {
      if (!text) {
        output.signup_date = "";
      } else {
        const parsed = normalizeDate(rawValue);
        output.signup_date = parsed ?? rawValue;

        if (parsed === null) {
          errors.push("Signup Date must be a valid date.");
        }
      }
      return;
    }

    if (field.key === "monthly_spend") {
      if (!text) {
        output.monthly_spend = "";
      } else {
        const parsed = parseNonNegativeNumber(rawValue);
        output.monthly_spend = parsed === null ? rawValue : parsed;

        if (parsed === null) {
          errors.push("Monthly Spend must be a non-negative number.");
        }
      }
    }
  });

  return {
    sourceRow: row.sourceRow,
    data: output,
    errors,
    valid: errors.length === 0,
  };
}

export function App() {
  const [fileName, setFileName] = useState("");
  const [headers, setHeaders] = useState([]);
  const [sourceRows, setSourceRows] = useState([]);
  const [mappings, setMappings] = useState({});
  const [uploadError, setUploadError] = useState("");
  const [importedCount, setImportedCount] = useState(null);

  const preview = useMemo(
    () => sourceRows.map((row) => transformRow(row, mappings)),
    [sourceRows, mappings],
  );

  const validRows = preview.filter((row) => row.valid);
  const invalidRows = preview.filter((row) => !row.valid);

  const handleUpload = async (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    setUploadError("");
    setImportedCount(null);
    setFileName("");
    setHeaders([]);
    setSourceRows([]);
    setMappings({});

    try {
      const matrix = await readFileMatrix(file);
      const parsed = parseRows(matrix);

      setFileName(file.name);
      setHeaders(parsed.headers);
      setSourceRows(parsed.rows);
      setMappings(getDefaultMappings(parsed.headers));
    } catch (error) {
      setUploadError(error.message || "Unable to read the uploaded file.");
    }

    event.target.value = "";
  };

  const updateMapping = (fieldKey, sourceColumn) => {
    setImportedCount(null);

    setMappings((current) => {
      const next = { ...current };

      if (sourceColumn) {
        Object.keys(next).forEach((key) => {
          if (key !== fieldKey && next[key] === sourceColumn) {
            next[key] = "";
          }
        });
      }

      next[fieldKey] = sourceColumn;
      return next;
    });
  };

  const handleImport = () => {
    if (validRows.length === 0) return;

    setImportedCount(validRows.length);
  };

  return (
    <main style={styles.page} data-testid="spreadsheet-import-mapper">
      <div style={styles.container}>
        <header style={styles.header}>
          <h1 style={styles.title}>Spreadsheet Import Mapper</h1>
          <p style={styles.subtitle}>
            Upload a spreadsheet, map its columns, preview transformed records,
            and review invalid rows before importing.
          </p>
        </header>

        <section style={styles.panel}>
          <h2 style={styles.sectionTitle}>1. Upload spreadsheet</h2>

          <div style={styles.upload}>
            <div style={{ fontSize: 30, marginBottom: 8 }}>⇧</div>
            <p style={{ margin: "0 0 8px", fontWeight: 650 }}>
              Select a CSV or Excel workbook
            </p>
            <p style={styles.muted}>Supported formats: .csv and .xlsx</p>

            <input
              data-testid="file-input"
              aria-label="Upload spreadsheet"
              type="file"
              accept=".csv,.xlsx"
              onChange={handleUpload}
              style={{ maxWidth: "100%", marginTop: 12 }}
            />
          </div>

          {fileName && (
            <p
              data-testid="file-name"
              style={{ ...styles.muted, marginBottom: 0 }}
            >
              Uploaded: <strong>{fileName}</strong>
            </p>
          )}

          {uploadError && (
            <div data-testid="upload-error" role="alert" style={styles.error}>
              {uploadError}
            </div>
          )}

          {headers.length > 0 && (
            <div style={{ marginTop: 16 }}>
              <strong style={{ fontSize: 13 }}>Detected source columns</strong>
              <div
                data-testid="source-columns"
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: 8,
                  marginTop: 9,
                }}
              >
                {headers.map((header, index) => (
                  <span
                    key={`${header}-${index}`}
                    style={{
                      background: "#eef2ff",
                      color: "#344a83",
                      padding: "5px 9px",
                      borderRadius: 6,
                      fontSize: 12,
                    }}
                  >
                    {header}
                  </span>
                ))}
              </div>
            </div>
          )}
        </section>

        {headers.length > 0 && (
          <>
            <section style={styles.panel}>
              <h2 style={styles.sectionTitle}>2. Map source columns</h2>
              <p style={{ ...styles.muted, marginTop: -6 }}>
                Each source column can be assigned to only one target field.
              </p>

              <div data-testid="mapping-panel" style={styles.grid}>
                {TARGET_FIELDS.map((field) => (
                  <div key={field.key} style={styles.field}>
                    <label
                      htmlFor={`mapping-${field.key}`}
                      style={styles.label}
                    >
                      {field.label}
                      {field.required ? " *" : " (optional)"}
                    </label>

                    <select
                      id={`mapping-${field.key}`}
                      data-testid={`mapping-select-${field.key}`}
                      aria-label={`${field.label} source column`}
                      value={mappings[field.key] ?? ""}
                      onChange={(event) =>
                        updateMapping(field.key, event.target.value)
                      }
                      style={styles.select}
                    >
                      <option value="">Not mapped</option>
                      {headers.map((header, index) => (
                        <option
                          key={`${header}-${index}`}
                          value={header}
                          disabled={Object.entries(mappings).some(
                            ([key, value]) =>
                              key !== field.key && value === header,
                          )}
                        >
                          {header}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            </section>

            <section style={styles.panel}>
              <h2 style={styles.sectionTitle}>3. Transformation preview</h2>

              <div style={styles.stats}>
                <div style={styles.stat}>
                  <div style={styles.statLabel}>Total rows</div>
                  <div style={styles.statValue}>{preview.length}</div>
                </div>

                <div style={styles.stat}>
                  <div style={styles.statLabel}>Valid rows</div>
                  <div
                    data-testid="valid-row-count"
                    style={{ ...styles.statValue, color: "#067647" }}
                  >
                    {validRows.length}
                  </div>
                </div>

                <div style={styles.stat}>
                  <div style={styles.statLabel}>Invalid rows</div>
                  <div
                    data-testid="invalid-row-count"
                    style={{ ...styles.statValue, color: "#b42318" }}
                  >
                    {invalidRows.length}
                  </div>
                </div>
              </div>

              <div style={styles.tableWrap}>
                <table data-testid="preview-table" style={styles.table}>
                  <thead>
                    <tr>
                      <th style={styles.th}>Source row</th>
                      {TARGET_FIELDS.map((field) => (
                        <th key={field.key} style={styles.th}>
                          {field.label}
                        </th>
                      ))}
                      <th style={styles.th}>Validation</th>
                    </tr>
                  </thead>

                  <tbody>
                    {preview.map((row) => (
                      <tr key={row.sourceRow}>
                        <td style={styles.td}>{row.sourceRow}</td>

                        {TARGET_FIELDS.map((field) => (
                          <td key={field.key} style={styles.td}>
                            {String(row.data[field.key] ?? "") || "—"}
                          </td>
                        ))}

                        <td style={styles.td}>
                          <span
                            style={{
                              ...styles.badge,
                              background: row.valid ? "#dcfae6" : "#fee4e2",
                              color: row.valid ? "#067647" : "#b42318",
                            }}
                          >
                            {row.valid ? "Valid" : "Invalid"}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section style={styles.panel}>
              <h2 style={styles.sectionTitle}>4. Invalid rows</h2>

              <div
                data-testid="invalid-rows"
                style={{ display: "grid", gap: 12 }}
              >
                {invalidRows.length === 0 ? (
                  <p style={styles.muted}>No invalid rows detected.</p>
                ) : (
                  invalidRows.map((row) => (
                    <div
                      key={row.sourceRow}
                      style={{
                        padding: 13,
                        border: "1px solid #fecaca",
                        borderRadius: 8,
                        background: "#fffafa",
                      }}
                    >
                      <strong style={{ fontSize: 13 }}>
                        Source row {row.sourceRow}
                      </strong>
                      <ul
                        style={{
                          margin: "7px 0 0",
                          paddingLeft: 20,
                          color: "#b42318",
                          fontSize: 13,
                        }}
                      >
                        {row.errors.map((error, index) => (
                          <li key={`${row.sourceRow}-${index}`}>{error}</li>
                        ))}
                      </ul>
                    </div>
                  ))
                )}
              </div>
            </section>

            <section style={styles.panel}>
              <h2 style={styles.sectionTitle}>5. Import records</h2>
              <p style={styles.muted}>
                Only valid transformed records will be included.
              </p>

              <button
                type="button"
                data-testid="import-button"
                onClick={handleImport}
                disabled={validRows.length === 0}
                style={{
                  ...styles.button,
                  opacity: validRows.length === 0 ? 0.5 : 1,
                  cursor: validRows.length === 0 ? "not-allowed" : "pointer",
                }}
              >
                Import {validRows.length} valid rows
              </button>

              {importedCount !== null && (
                <div
                  data-testid="import-summary"
                  role="status"
                  style={styles.success}
                >
                  Successfully imported {importedCount} records.
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </main>
  );
}
