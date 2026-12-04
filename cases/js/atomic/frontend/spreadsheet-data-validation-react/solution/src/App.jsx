import React, { useState } from "react";

const COLUMNS = [
  { key: "A", label: "ID" },
  { key: "B", label: "Category" },
  { key: "C", label: "Quantity" },
  { key: "D", label: "Due Date" },
];

const INITIAL_CELLS = {
  A2: "ORD-1001",
  B2: "Hardware",
  C2: "5",
  D2: "2026-02-15",

  A3: "ORD-1002",
  B3: "Software",
  C3: "12",
  D3: "2026-04-02",

  A4: "ORD-1003",
  B4: "Services",
  C4: "8",
  D4: "2026-05-10",

  A5: "ORD-1004",
  B5: "Office",
  C5: "3",
  D5: "2026-06-20",
};

const ROWS = [2, 3, 4, 5];

const DEFAULT_MESSAGE = "Please enter a valid value for this cell.";

function validateValue(value, rule) {
  if (!rule || rule.type === "none") return null;

  const normalized = String(value).trim();

  if (rule.type === "dropdown") {
    if (!rule.options.includes(normalized)) {
      return rule.message;
    }
  }

  if (rule.type === "number") {
    const number = Number(normalized);

    if (normalized === "" || !Number.isFinite(number)) {
      return rule.message;
    }

    if (rule.min !== null && number < rule.min) {
      return rule.message;
    }

    if (rule.max !== null && number > rule.max) {
      return rule.message;
    }
  }

  if (rule.type === "date") {
    const date = new Date(`${normalized}T00:00:00.000Z`);

    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(normalized) ||
      Number.isNaN(date.getTime()) ||
      date.toISOString().slice(0, 10) !== normalized
    ) {
      return rule.message;
    }

    if (rule.min && normalized < rule.min) {
      return rule.message;
    }

    if (rule.max && normalized > rule.max) {
      return rule.message;
    }
  }

  return null;
}

export function App() {
  const [cells, setCells] = useState(INITIAL_CELLS);
  const [rules, setRules] = useState({});
  const [selectedCell, setSelectedCell] = useState("B2");

  const [draftType, setDraftType] = useState("dropdown");
  const [draftOptions, setDraftOptions] = useState(
    "Hardware, Software, Services, Office",
  );
  const [draftMin, setDraftMin] = useState("1");
  const [draftMax, setDraftMax] = useState("100");
  const [draftMinDate, setDraftMinDate] = useState("2026-01-01");
  const [draftMaxDate, setDraftMaxDate] = useState("2026-12-31");
  const [draftMessage, setDraftMessage] = useState(DEFAULT_MESSAGE);
  const [draftValue, setDraftValue] = useState(INITIAL_CELLS.B2);

  const [error, setError] = useState("");
  const [status, setStatus] = useState(
    "Select a cell to configure validation.",
  );

  const selectedColumn = COLUMNS.find(
    (column) => column.key === selectedCell[0],
  );

  const selectedRule = rules[selectedCell];

  function selectCell(cellId) {
    const rule = rules[cellId];

    setSelectedCell(cellId);
    setDraftValue(cells[cellId]);
    setDraftType(rule?.type || "dropdown");
    setDraftOptions(
      rule?.options?.join(", ") || "Hardware, Software, Services, Office",
    );
    setDraftMin(rule?.min == null ? "1" : String(rule.min));
    setDraftMax(rule?.max == null ? "100" : String(rule.max));
    setDraftMinDate(rule?.min || "2026-01-01");
    setDraftMaxDate(rule?.max || "2026-12-31");
    setDraftMessage(rule?.message || DEFAULT_MESSAGE);
    setError("");
    setStatus(`Selected ${cellId}.`);
  }

  function applyValidation() {
    let rule = null;

    if (draftType === "dropdown") {
      const options = [
        ...new Set(
          draftOptions
            .split(",")
            .map((option) => option.trim())
            .filter(Boolean),
        ),
      ];

      if (options.length === 0) {
        setError("Enter at least one allowed option.");
        return;
      }

      rule = {
        type: "dropdown",
        options,
        message: draftMessage.trim() || DEFAULT_MESSAGE,
      };
    }

    if (draftType === "number") {
      const min = draftMin.trim() === "" ? null : Number(draftMin);
      const max = draftMax.trim() === "" ? null : Number(draftMax);

      if (
        (min !== null && !Number.isFinite(min)) ||
        (max !== null && !Number.isFinite(max)) ||
        (min !== null && max !== null && min > max)
      ) {
        setError("Enter a valid numeric range.");
        return;
      }

      rule = {
        type: "number",
        min,
        max,
        message: draftMessage.trim() || DEFAULT_MESSAGE,
      };
    }

    if (draftType === "date") {
      const isValidDate = (value) => {
        if (!value) return true;
        if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;

        const parsed = new Date(`${value}T00:00:00.000Z`);

        return (
          !Number.isNaN(parsed.getTime()) &&
          parsed.toISOString().slice(0, 10) === value
        );
      };

      if (
        !isValidDate(draftMinDate) ||
        !isValidDate(draftMaxDate) ||
        (draftMinDate && draftMaxDate && draftMinDate > draftMaxDate)
      ) {
        setError("Enter a valid date range.");
        return;
      }

      rule = {
        type: "date",
        min: draftMinDate,
        max: draftMaxDate,
        message: draftMessage.trim() || DEFAULT_MESSAGE,
      };
    }

    setRules((previous) => {
      const next = { ...previous };

      if (rule) {
        next[selectedCell] = rule;
      } else {
        delete next[selectedCell];
      }

      return next;
    });

    setError("");
    setStatus(
      rule
        ? `${draftType} validation applied to ${selectedCell}.`
        : `Validation removed from ${selectedCell}.`,
    );
  }

  function updateCell() {
    const message = validateValue(draftValue, selectedRule);

    if (message) {
      setError(message);
      setStatus(`Value not saved for ${selectedCell}.`);
      return;
    }

    setCells((previous) => ({
      ...previous,
      [selectedCell]: draftValue,
    }));

    setError("");
    setStatus(`${selectedCell} updated successfully.`);
  }

  function clearValidation() {
    setRules((previous) => {
      const next = { ...previous };
      delete next[selectedCell];
      return next;
    });

    setDraftType("none");
    setError("");
    setStatus(`Validation removed from ${selectedCell}.`);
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
      maxWidth: 1050,
      margin: "0 auto",
      padding: 24,
      background: "#fff",
      border: "1px solid #e1e6ef",
      borderRadius: 12,
    },
    section: {
      marginTop: 24,
      padding: 18,
      border: "1px solid #e1e6ef",
      borderRadius: 8,
    },
    field: {
      display: "grid",
      gap: 6,
      marginBottom: 14,
      minWidth: 0,
    },
    input: {
      width: "100%",
      boxSizing: "border-box",
      padding: "9px 11px",
      border: "1px solid #cbd3df",
      borderRadius: 6,
      background: "#fff",
      color: "#172033",
    },
    button: {
      padding: "9px 13px",
      border: 0,
      borderRadius: 6,
      background: "#2457d6",
      color: "#fff",
      fontWeight: 600,
      cursor: "pointer",
    },
    table: {
      width: "100%",
      borderCollapse: "collapse",
      marginTop: 14,
    },
    cell: {
      padding: 8,
      border: "1px solid #e1e6ef",
      textAlign: "left",
    },
    cellButton: {
      width: "100%",
      padding: 9,
      border: "1px solid transparent",
      borderRadius: 4,
      textAlign: "left",
      background: "transparent",
      color: "#172033",
      cursor: "pointer",
    },
    controls: {
      display: "flex",
      flexWrap: "wrap",
      gap: 10,
      marginTop: 12,
    },
  };

  return (
    <main style={styles.page}>
      <section style={styles.panel}>
        <h1 style={{ marginTop: 0 }}>Spreadsheet Data Validation Rules</h1>

        <p>
          Select a cell, configure its validation rules, and try updating its
          value.
        </p>

        <section aria-label="Spreadsheet">
          <h2>Spreadsheet</h2>

          <table aria-label="Spreadsheet data" style={styles.table}>
            <thead>
              <tr>
                {COLUMNS.map((column) => (
                  <th key={column.key} style={styles.cell} scope="col">
                    {column.label}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {ROWS.map((rowNumber) => (
                <tr key={rowNumber}>
                  {COLUMNS.map((column) => {
                    const cellId = `${column.key}${rowNumber}`;
                    const isSelected = selectedCell === cellId;

                    return (
                      <td key={cellId} style={styles.cell}>
                        <button
                          type="button"
                          style={{
                            ...styles.cellButton,
                            background: isSelected ? "#e8efff" : "transparent",
                            borderColor: isSelected ? "#2457d6" : "transparent",
                          }}
                          aria-label={`${cellId} ${column.label}: ${cells[cellId]}`}
                          aria-pressed={isSelected}
                          onClick={() => selectCell(cellId)}
                        >
                          {cells[cellId]}
                          {rules[cellId] && (
                            <span
                              aria-label={`${rules[cellId].type} validation`}
                              style={{
                                marginLeft: 6,
                                color: "#2457d6",
                                fontSize: 11,
                              }}
                            >
                              ●
                            </span>
                          )}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section style={styles.section} aria-label="Validation configuration">
          <h2>Cell validation</h2>

          <p>
            Selected cell: <strong>{selectedCell}</strong> —{" "}
            {selectedColumn?.label}
          </p>

          <label style={styles.field}>
            Validation type
            <select
              aria-label="Validation type"
              style={styles.input}
              value={draftType}
              onChange={(event) => {
                setDraftType(event.target.value);
                setError("");
              }}
            >
              <option value="none">No validation</option>
              <option value="dropdown">Dropdown</option>
              <option value="number">Number range</option>
              <option value="date">Date range</option>
            </select>
          </label>

          {draftType === "dropdown" && (
            <label style={styles.field}>
              Allowed options
              <input
                aria-label="Allowed options"
                style={styles.input}
                value={draftOptions}
                onChange={(event) => setDraftOptions(event.target.value)}
                placeholder="Hardware, Software, Services"
              />
            </label>
          )}

          {draftType === "number" && (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                gap: 12,
              }}
            >
              <label style={styles.field}>
                Minimum value
                <input
                  aria-label="Minimum value"
                  type="number"
                  style={styles.input}
                  value={draftMin}
                  onChange={(event) => setDraftMin(event.target.value)}
                />
              </label>

              <label style={styles.field}>
                Maximum value
                <input
                  aria-label="Maximum value"
                  type="number"
                  style={styles.input}
                  value={draftMax}
                  onChange={(event) => setDraftMax(event.target.value)}
                />
              </label>
            </div>
          )}

          {draftType === "date" && (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                gap: 12,
              }}
            >
              <label style={styles.field}>
                Minimum date
                <input
                  aria-label="Minimum date"
                  type="date"
                  style={styles.input}
                  value={draftMinDate}
                  onChange={(event) => setDraftMinDate(event.target.value)}
                />
              </label>

              <label style={styles.field}>
                Maximum date
                <input
                  aria-label="Maximum date"
                  type="date"
                  style={styles.input}
                  value={draftMaxDate}
                  onChange={(event) => setDraftMaxDate(event.target.value)}
                />
              </label>
            </div>
          )}

          <label style={styles.field}>
            Error message
            <input
              aria-label="Error message"
              style={styles.input}
              value={draftMessage}
              onChange={(event) => setDraftMessage(event.target.value)}
              placeholder="Enter a custom validation message"
            />
          </label>

          <div style={styles.controls}>
            <button
              type="button"
              style={styles.button}
              onClick={applyValidation}
            >
              Apply validation
            </button>

            <button
              type="button"
              style={{
                ...styles.button,
                background: "#647086",
              }}
              onClick={clearValidation}
            >
              Clear validation
            </button>
          </div>
        </section>

        <section style={styles.section} aria-label="Cell editor">
          <h2>Edit selected cell</h2>

          <label style={styles.field}>
            Cell value
            {selectedRule?.type === "dropdown" ? (
              <select
                aria-label="Cell value"
                style={styles.input}
                value={draftValue}
                onChange={(event) => setDraftValue(event.target.value)}
              >
                <option value="">Select a value</option>
                {selectedRule.options.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            ) : (
              <input
                aria-label="Cell value"
                style={styles.input}
                value={draftValue}
                onChange={(event) => setDraftValue(event.target.value)}
              />
            )}
          </label>

          <button type="button" style={styles.button} onClick={updateCell}>
            Update cell
          </button>

          {error && (
            <p role="alert" style={{ color: "#b42318", marginBottom: 0 }}>
              {error}
            </p>
          )}

          <p
            role="status"
            aria-live="polite"
            style={{ color: "#475569", marginBottom: 0 }}
          >
            {status}
          </p>
        </section>
      </section>
    </main>
  );
}
