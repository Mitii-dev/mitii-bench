import React, { useMemo, useState } from "react";

const ROW_COUNT = 8;
const COLUMN_COUNT = 4;

const INITIAL_GRID = Array.from({ length: ROW_COUNT }, (_, row) =>
  Array.from({ length: COLUMN_COUNT }, (_, column) => {
    if (column === 0 && row < 2) return String(row + 1);
    if (column === 1 && row < 2) return `2026-01-0${row + 1}`;
    if (column === 2 && row < 2) return ["Monday", "Tuesday"][row];
    return "";
  }),
);

const WEEKDAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const columnLetter = (index) => String.fromCharCode(65 + index);
const addressOf = ({ row, column }) => `${columnLetter(column)}${row + 1}`;

const styles = {
  page: {
    minHeight: "100vh",
    padding: 28,
    background: "#F4F6FA",
    color: "#172033",
    fontFamily: "Inter, system-ui, sans-serif",
  },
  container: { maxWidth: 1050, margin: "0 auto" },
  title: { fontSize: 27, margin: "0 0 8px" },
  subtitle: { color: "#64748B", margin: "0 0 24px", lineHeight: 1.5 },
  panel: {
    background: "#FFFFFF",
    border: "1px solid #E2E8F0",
    borderRadius: 12,
    padding: 20,
    marginBottom: 18,
  },
  heading: { fontSize: 16, margin: "0 0 15px" },
  controls: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
    gap: 14,
  },
  field: { display: "flex", flexDirection: "column", gap: 6 },
  label: { fontSize: 12, color: "#475569", fontWeight: 650 },
  input: {
    width: "100%",
    boxSizing: "border-box",
    minHeight: 38,
    border: "1px solid #CBD5E1",
    borderRadius: 7,
    padding: "8px 10px",
    background: "#FFFFFF",
    color: "#172033",
    fontSize: 14,
  },
  tableWrap: {
    overflowX: "auto",
    border: "1px solid #E2E8F0",
    borderRadius: 8,
  },
  table: { borderCollapse: "collapse", width: "100%", minWidth: 570 },
  th: {
    background: "#F8FAFC",
    color: "#475569",
    fontSize: 12,
    fontWeight: 700,
    padding: 10,
    borderBottom: "1px solid #E2E8F0",
  },
  td: { borderBottom: "1px solid #E2E8F0", padding: 4 },
  cell: {
    width: "100%",
    minWidth: 90,
    boxSizing: "border-box",
    border: "1px solid transparent",
    borderRadius: 4,
    padding: "9px 8px",
    fontSize: 13,
    color: "#172033",
    background: "transparent",
    outline: "none",
  },
  button: {
    border: 0,
    borderRadius: 7,
    padding: "10px 16px",
    background: "#2563EB",
    color: "#FFFFFF",
    fontWeight: 700,
    cursor: "pointer",
  },
  muted: { color: "#64748B", fontSize: 12 },
};

function parseNumber(value) {
  if (String(value).trim() === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function parseDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value).trim())) return null;

  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));

  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }

  return date;
}

function formatDate(date) {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function addDays(date, days) {
  const next = new Date(date.getTime());
  next.setUTCDate(next.getUTCDate() + days);
  return next;
}

function addCalendarUnit(date, amount, unit) {
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth();
  const day = date.getUTCDate();

  if (unit === "day") return addDays(date, amount);
  if (unit === "week") return addDays(date, amount * 7);

  const monthOffset = unit === "year" ? amount * 12 : amount;
  const targetMonthDate = new Date(Date.UTC(year, month + monthOffset, 1));
  const lastDay = new Date(
    Date.UTC(
      targetMonthDate.getUTCFullYear(),
      targetMonthDate.getUTCMonth() + 1,
      0,
    ),
  ).getUTCDate();

  targetMonthDate.setUTCDate(Math.min(day, lastDay));
  return targetMonthDate;
}

function getTextSequence(seedValues) {
  const first = seedValues[0]?.trim();
  const second = seedValues[1]?.trim();

  for (const sequence of [WEEKDAYS, MONTHS]) {
    const firstIndex = sequence.findIndex(
      (item) => item.toLowerCase() === first?.toLowerCase(),
    );
    const secondIndex = sequence.findIndex(
      (item) => item.toLowerCase() === second?.toLowerCase(),
    );

    if (firstIndex !== -1 && secondIndex !== -1) {
      const difference =
        (secondIndex - firstIndex + sequence.length) % sequence.length;
      if (difference === 1) {
        return (index) => sequence[(firstIndex + index) % sequence.length];
      }
    }
  }

  return null;
}

function inferAutoType(seedValues) {
  if (seedValues.every((value) => parseNumber(value) !== null))
    return "numeric";
  if (seedValues.every((value) => parseDate(value) !== null)) return "date";
  if (getTextSequence(seedValues)) return "custom";
  return "repeat";
}

function generateValues({
  type,
  seedValues,
  count,
  numericStep,
  dateUnit,
  customSequence,
}) {
  if (count <= 0) return [];

  const first = seedValues[0] ?? "";
  const second = seedValues[1] ?? "";

  if (type === "auto") {
    const detected = inferAutoType(seedValues);

    if (detected === "numeric") type = "numeric";
    else if (detected === "date") type = "date";
    else {
      const textGenerator = getTextSequence(seedValues);
      if (textGenerator) {
        return Array.from({ length: count }, (_, index) =>
          textGenerator(index + seedValues.length),
        );
      }
      return Array.from(
        { length: count },
        (_, index) => seedValues[index % seedValues.length],
      );
    }
  }

  if (type === "numeric") {
    const start = parseNumber(first);
    if (start === null)
      throw new Error("The first seed cell must contain a valid number.");

    const secondNumber = parseNumber(second);
    const step =
      seedValues.length >= 2 && secondNumber !== null
        ? secondNumber - start
        : Number(numericStep);

    if (!Number.isFinite(step)) throw new Error("Enter a valid numeric step.");

    const multiplier = seedValues.length >= 2 ? seedValues.length : 1;

    return Array.from({ length: count }, (_, index) =>
      String(Number((start + step * (multiplier + index)).toFixed(10))),
    );
  }

  if (type === "date") {
    const start = parseDate(first);

    if (!start) {
      throw new Error(
        "The first seed cell must contain a valid date (YYYY-MM-DD).",
      );
    }

    const secondDate = parseDate(second);
    const inferredDays = secondDate
      ? Math.round((secondDate.getTime() - start.getTime()) / 86400000)
      : null;

    return Array.from({ length: count }, (_, index) => {
      let nextDate;

      if (dateUnit !== "day") {
        nextDate = addCalendarUnit(start, index + 1, dateUnit);
      } else if (seedValues.length >= 2 && inferredDays !== null) {
        nextDate = addDays(start, inferredDays * (index + 2));
      } else {
        nextDate = addCalendarUnit(start, index + 1, dateUnit);
      }

      return formatDate(nextDate);
    });
  }

  if (type === "custom") {
    const sequence = customSequence
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
    if (sequence.length === 0)
      throw new Error("Enter at least one custom sequence value.");

    return Array.from(
      { length: count },
      (_, index) => sequence[index % sequence.length],
    );
  }

  throw new Error("The selected series type is not supported.");
}

export function App() {
  const [grid, setGrid] = useState(INITIAL_GRID);
  const [start, setStart] = useState({ row: 0, column: 0 });
  const [end, setEnd] = useState({ row: 3, column: 0 });
  const [hasRange, setHasRange] = useState(false);
  const [seriesType, setSeriesType] = useState("auto");
  const [numericStep, setNumericStep] = useState("1");
  const [dateUnit, setDateUnit] = useState("day");
  const [customSequence, setCustomSequence] = useState("Red, Green, Blue");
  const [error, setError] = useState("");

  const selection = useMemo(() => {
    if (!hasRange) return null;

    const sameColumn = start.column === end.column && end.row >= start.row;
    const sameRow = start.row === end.row && end.column >= start.column;

    if (!sameColumn && !sameRow) return null;

    const cells = [];
    if (sameColumn) {
      for (let row = start.row; row <= end.row; row++) {
        cells.push({ row, column: start.column });
      }
    } else {
      for (let column = start.column; column <= end.column; column++) {
        cells.push({ row: start.row, column });
      }
    }

    return cells;
  }, [start, end, hasRange]);

  const selectionLabel = selection?.length
    ? `${addressOf(selection[0])}:${addressOf(selection[selection.length - 1])}`
    : "Select a start cell, then Shift-click an endpoint";

  const handleCellClick = (event, row, column) => {
    setError("");

    if (event.shiftKey) {
      setEnd({ row, column });
      setHasRange(true);
      return;
    }

    setStart({ row, column });
    setEnd({ row, column });
    setHasRange(false);
  };

  const updateCell = (row, column, value) => {
    setGrid((current) =>
      current.map((line, rowIndex) =>
        rowIndex === row
          ? line.map((cell, columnIndex) =>
              columnIndex === column ? value : cell,
            )
          : line,
      ),
    );
  };

  const fillSeries = () => {
    setError("");

    if (!selection || selection.length < 2) {
      setError("Select at least two cells in the same row or column.");
      return;
    }

    const seedValues = selection
      .slice(0, 2)
      .map(({ row, column }) => grid[row][column]);

    if (seriesType !== "custom") {
      while (seedValues.length > 1 && seedValues.at(-1).trim() === "") {
        seedValues.pop();
      }
    }

    const fillCount = selection.length - seedValues.length;
    if (fillCount <= 0) {
      setError("Select at least one target cell after the seed cells.");
      return;
    }

    try {
      const generated = generateValues({
        type: seriesType,
        seedValues,
        count: fillCount,
        numericStep,
        dateUnit,
        customSequence,
      });

      setGrid((current) => {
        const next = current.map((line) => [...line]);

        selection.slice(seedValues.length).forEach((cell, index) => {
          next[cell.row][cell.column] = generated[index];
        });

        return next;
      });
    } catch (fillError) {
      setError(fillError.message || "Unable to generate this series.");
    }
  };

  return (
    <main style={styles.page}>
      <div style={styles.container}>
        <h1 style={styles.title}>Spreadsheet Fill Series</h1>
        <p style={styles.subtitle}>
          Select a range, detect a pattern, and extend numeric, date, or custom
          sequences.
        </p>

        <section style={styles.panel}>
          <h2 style={styles.heading}>Worksheet</h2>
          <p
            data-testid="selection-range"
            style={styles.muted}
            aria-live="polite"
          >
            Selected range: {selectionLabel}
          </p>

          <div style={styles.tableWrap}>
            <table data-testid="spreadsheet-grid" style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.th}>#</th>
                  {Array.from({ length: COLUMN_COUNT }, (_, column) => (
                    <th key={column} style={styles.th}>
                      {columnLetter(column)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {grid.map((line, row) => (
                  <tr key={row}>
                    <th scope="row" style={styles.th}>
                      {row + 1}
                    </th>
                    {line.map((value, column) => {
                      const selected = selection?.some(
                        (cell) => cell.row === row && cell.column === column,
                      );

                      return (
                        <td key={column} style={styles.td}>
                          <input
                            aria-label={`Cell ${addressOf({ row, column })}`}
                            data-testid="spreadsheet-cell"
                            data-cell={addressOf({ row, column })}
                            value={value}
                            onChange={(event) =>
                              updateCell(row, column, event.target.value)
                            }
                            onClick={(event) =>
                              handleCellClick(event, row, column)
                            }
                            style={{
                              ...styles.cell,
                              background: selected ? "#DBEAFE" : "#FFFFFF",
                              borderColor: selected ? "#3B82F6" : "transparent",
                            }}
                          />
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section style={styles.panel}>
          <h2 style={styles.heading}>Fill series</h2>

          <div style={styles.controls}>
            <label style={styles.field}>
              <span style={styles.label}>Series type</span>
              <select
                aria-label="Series type"
                data-testid="series-type"
                value={seriesType}
                onChange={(event) => setSeriesType(event.target.value)}
                style={styles.input}
              >
                <option value="auto">Auto detect</option>
                <option value="numeric">Numeric</option>
                <option value="date">Date</option>
                <option value="custom">Custom</option>
              </select>
            </label>

            <label style={styles.field}>
              <span style={styles.label}>Numeric step</span>
              <input
                aria-label="Numeric step"
                data-testid="numeric-step"
                type="number"
                value={numericStep}
                onChange={(event) => setNumericStep(event.target.value)}
                style={styles.input}
              />
            </label>

            <label style={styles.field}>
              <span style={styles.label}>Date unit</span>
              <select
                aria-label="Date unit"
                data-testid="date-unit"
                value={dateUnit}
                onChange={(event) => setDateUnit(event.target.value)}
                style={styles.input}
              >
                <option value="day">Day</option>
                <option value="week">Week</option>
                <option value="month">Month</option>
                <option value="year">Year</option>
              </select>
            </label>

            <label style={styles.field}>
              <span style={styles.label}>Custom sequence</span>
              <input
                aria-label="Custom sequence"
                data-testid="custom-sequence"
                value={customSequence}
                onChange={(event) => setCustomSequence(event.target.value)}
                style={styles.input}
                placeholder="Red, Green, Blue"
              />
            </label>
          </div>

          <div
            style={{
              marginTop: 18,
              display: "flex",
              alignItems: "center",
              gap: 14,
              flexWrap: "wrap",
            }}
          >
            <button
              type="button"
              data-testid="fill-series"
              onClick={fillSeries}
              style={styles.button}
            >
              Fill Series
            </button>
            <span style={styles.muted}>
              The first two selected cells are used as pattern seeds.
            </span>
          </div>

          {error && (
            <p
              role="alert"
              data-testid="fill-error"
              style={{ color: "#B91C1C", fontSize: 13, marginBottom: 0 }}
            >
              {error}
            </p>
          )}
        </section>
      </div>
    </main>
  );
}
