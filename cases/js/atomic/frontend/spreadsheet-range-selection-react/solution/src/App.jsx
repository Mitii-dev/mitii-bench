import React, { useRef, useState } from "react";

const ROWS = 10;
const COLS = 8;

const columnName = (col) => String.fromCharCode(65 + col);
const keyOf = (row, col) => `${row}:${col}`;

const normalizeRange = (a, b) => ({
  start: { row: Math.min(a.row, b.row), col: Math.min(a.col, b.col) },
  end: { row: Math.max(a.row, b.row), col: Math.max(a.col, b.col) },
});

const contains = (range, row, col) =>
  row >= range.start.row &&
  row <= range.end.row &&
  col >= range.start.col &&
  col <= range.end.col;

export function App() {
  const initialValues = Array.from({ length: ROWS }, (_, row) =>
    Array.from({ length: COLS }, (_, col) => `${columnName(col)}${row + 1}`),
  );

  const [values, setValues] = useState(initialValues);
  const [ranges, setRanges] = useState([
    normalizeRange({ row: 0, col: 0 }, { row: 0, col: 0 }),
  ]);
  const [active, setActive] = useState({ row: 0, col: 0 });
  const [anchor, setAnchor] = useState({ row: 0, col: 0 });
  const [dragging, setDragging] = useState(false);

  const dragRef = useRef(false);
  const clipboardRef = useRef("");

  const updateValue = (row, col, value) => {
    setValues((previous) =>
      previous.map((line, r) =>
        r === row ? line.map((cell, c) => (c === col ? value : cell)) : line,
      ),
    );
  };

  const selectCell = (row, col, event = {}) => {
    const point = { row, col };
    setActive(point);

    if (event.ctrlKey || event.metaKey) {
      setAnchor(point);
      setRanges((previous) => {
        const existing = previous.findIndex(
          (range) =>
            range.start.row === row &&
            range.start.col === col &&
            range.end.row === row &&
            range.end.col === col,
        );

        if (existing !== -1) {
          return previous.length === 1
            ? [normalizeRange(point, point)]
            : previous.filter((_, index) => index !== existing);
        }

        return [...previous, normalizeRange(point, point)];
      });
      return;
    }

    if (event.shiftKey) {
      setRanges((previous) => {
        const next = normalizeRange(anchor, point);
        return [...previous.slice(0, -1), next];
      });
      return;
    }

    setAnchor(point);
    setRanges([normalizeRange(point, point)]);
  };

  const handleKeyDown = (event) => {
    const { row, col } = active;
    let next = null;

    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "a") {
      event.preventDefault();
      setAnchor({ row: 0, col: 0 });
      setActive({ row: 0, col: 0 });
      setRanges([
        normalizeRange({ row: 0, col: 0 }, { row: ROWS - 1, col: COLS - 1 }),
      ]);
      return;
    }

    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "c") {
      event.preventDefault();
      copySelection(event.clipboardData);
      return;
    }

    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "v") {
      event.preventDefault();
      return;
    }

    switch (event.key) {
      case "ArrowUp":
        next = { row: Math.max(0, row - 1), col };
        break;
      case "ArrowDown":
        next = { row: Math.min(ROWS - 1, row + 1), col };
        break;
      case "ArrowLeft":
        next = { row, col: Math.max(0, col - 1) };
        break;
      case "ArrowRight":
        next = { row, col: Math.min(COLS - 1, col + 1) };
        break;
      case "Home":
        next = { row, col: 0 };
        break;
      case "End":
        next = { row, col: COLS - 1 };
        break;
      default:
        return;
    }

    event.preventDefault();
    setActive(next);

    if (event.shiftKey) {
      setRanges((previous) => [
        ...previous.slice(0, -1),
        normalizeRange(anchor, next),
      ]);
    } else {
      setAnchor(next);
      setRanges([normalizeRange(next, next)]);
    }
  };

  const copySelection = (clipboardData) => {
    const blocks = ranges.map((range) => {
      const rows = [];

      for (let r = range.start.row; r <= range.end.row; r++) {
        const line = [];

        for (let c = range.start.col; c <= range.end.col; c++) {
          line.push(values[r][c]);
        }

        rows.push(line.join("\t"));
      }

      return rows.join("\n");
    });

    const text = blocks.join("\n\n");
    clipboardRef.current = text;

    if (clipboardData?.setData) {
      clipboardData.setData("text/plain", text);
    } else if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
  };

  const handlePaste = (event) => {
    event.preventDefault();

    const text =
      event.clipboardData?.getData("text/plain") || clipboardRef.current;

    if (!text) return;

    const matrix = text
      .replace(/\r\n/g, "\n")
      .replace(/\r/g, "\n")
      .split("\n")
      .map((line) => line.split("\t"));

    setValues((previous) =>
      previous.map((line, r) =>
        line.map((cell, c) => {
          const sourceRow = r - active.row;
          const sourceCol = c - active.col;

          if (
            sourceRow >= 0 &&
            sourceRow < matrix.length &&
            sourceCol >= 0 &&
            sourceCol < (matrix[sourceRow]?.length || 0)
          ) {
            return matrix[sourceRow][sourceCol];
          }

          return cell;
        }),
      ),
    );
  };

  const handleMouseDown = (row, col, event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey) {
      selectCell(row, col, event);
      return;
    }

    selectCell(row, col);
    dragRef.current = true;
    setDragging(true);
  };

  const handleMouseEnter = (row, col) => {
    if (!dragRef.current) return;

    const point = { row, col };
    setActive(point);
    setRanges([normalizeRange(anchor, point)]);
  };

  const handleMouseUp = () => {
    dragRef.current = false;
    setDragging(false);
  };

  const isSelected = (row, col) =>
    ranges.some((range) => contains(range, row, col));

  const isPrimaryRange = (row, col) =>
    ranges.length > 0 && contains(ranges[ranges.length - 1], row, col);

  const gridStyle = {
    display: "grid",
    gridTemplateColumns: `48px repeat(${COLS}, minmax(100px, 1fr))`,
    gridTemplateRows: `36px repeat(${ROWS}, 36px)`,
    minWidth: "848px",
    width: "100%",
  };

  const headerStyle = {
    background: "#e2e8f0",
    fontWeight: 700,
    textAlign: "center",
    padding: 8,
    border: "1px solid #cbd5e1",
    position: "sticky",
    top: 0,
    zIndex: 4,
  };

  const cellBase = {
    border: "1px solid #cbd5e1",
    padding: "5px 8px",
    minWidth: 0,
    outline: "none",
    background: "#fff",
    color: "#172033",
    fontSize: 13,
    width: "100%",
    height: "100%",
    boxSizing: "border-box",
  };

  return (
    <main
      style={{
        fontFamily: "Arial, sans-serif",
        padding: 24,
        color: "#172033",
        maxWidth: 1100,
        margin: "0 auto",
      }}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
    >
      <h1 style={{ fontSize: 24, margin: "0 0 8px" }}>
        Spreadsheet Range Selection
      </h1>

      <p style={{ color: "#64748b", fontSize: 13 }}>
        Select cells with your mouse or keyboard. Use Ctrl/Cmd for multiple
        ranges and Shift for range extension.
      </p>

      <div
        data-testid="spreadsheet-status"
        aria-live="polite"
        style={{ margin: "14px 0", fontSize: 13 }}
      >
        Active cell: {columnName(active.col)}
        {active.row + 1}
      </div>

      <div
        data-testid="selection-count"
        aria-live="polite"
        style={{ marginBottom: 12, fontSize: 13 }}
      >
        {ranges.length} selected range{ranges.length === 1 ? "" : "s"}
      </div>

      <div
        style={{
          overflow: "auto",
          maxHeight: 460,
          border: "1px solid #cbd5e1",
          borderRadius: 6,
          userSelect: dragging ? "none" : "auto",
        }}
        onKeyDown={handleKeyDown}
        onPaste={handlePaste}
        onCopy={(event) => {
          event.preventDefault();
          copySelection(event.clipboardData);
        }}
        onMouseUp={handleMouseUp}
      >
        <div
          role="grid"
          aria-label="Spreadsheet"
          data-testid="spreadsheet-grid"
          style={gridStyle}
        >
          <div
            role="columnheader"
            style={{
              ...headerStyle,
              position: "sticky",
              top: 0,
              left: 0,
              zIndex: 6,
            }}
          />

          {Array.from({ length: COLS }, (_, col) => (
            <div
              key={col}
              role="columnheader"
              style={{ ...headerStyle, top: 0 }}
            >
              {columnName(col)}
            </div>
          ))}

          {Array.from({ length: ROWS }, (_, row) => (
            <React.Fragment key={row}>
              <div
                role="rowheader"
                style={{
                  ...headerStyle,
                  position: "sticky",
                  left: 0,
                  zIndex: 3,
                  background: "#f1f5f9",
                }}
              >
                {row + 1}
              </div>

              {Array.from({ length: COLS }, (_, col) => {
                const selected = isSelected(row, col);
                const primary = isPrimaryRange(row, col);
                const activeCell = active.row === row && active.col === col;

                return (
                  <div
                    key={keyOf(row, col)}
                    role="gridcell"
                    aria-selected={selected}
                    style={{
                      minWidth: 0,
                      position: "relative",
                      background: selected ? "#dbeafe" : "#fff",
                      outline: activeCell ? "2px solid #2563eb" : "none",
                      outlineOffset: -2,
                      border:
                        primary && selected
                          ? "1px solid #60a5fa"
                          : "1px solid #cbd5e1",
                      zIndex: activeCell ? 2 : 0,
                    }}
                    onMouseDown={(event) => handleMouseDown(row, col, event)}
                    onMouseEnter={() => handleMouseEnter(row, col)}
                  >
                    <input
                      data-testid={activeCell ? "active-cell" : undefined}
                      className="spreadsheet-cell"
                      data-cell="true"
                      data-testid-cell=""
                      aria-label={`Cell ${columnName(col)}${row + 1}`}
                      value={values[row][col]}
                      onChange={(event) =>
                        updateValue(row, col, event.target.value)
                      }
                      onFocus={() => setActive({ row, col })}
                      onKeyDown={(event) => {
                        if (
                          [
                            "ArrowUp",
                            "ArrowDown",
                            "ArrowLeft",
                            "ArrowRight",
                            "Home",
                            "End",
                          ].includes(event.key)
                        ) {
                          handleKeyDown(event);
                        }
                      }}
                      style={cellBase}
                    />
                    <span
                      data-testid="spreadsheet-cell"
                      style={{
                        position: "absolute",
                        width: 1,
                        height: 1,
                        overflow: "hidden",
                        clipPath: "inset(50%)",
                      }}
                    >
                      {columnName(col)}
                      {row + 1}
                    </span>
                  </div>
                );
              })}
            </React.Fragment>
          ))}
        </div>
      </div>
    </main>
  );
}
