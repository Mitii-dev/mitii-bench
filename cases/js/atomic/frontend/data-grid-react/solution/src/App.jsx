import { useMemo, useState } from "react";

const INITIAL_COLUMNS = [
  { key: "id", label: "ID", width: 90, visible: true, pinned: false },
  { key: "name", label: "Name", width: 180, visible: true, pinned: false },
  {
    key: "department",
    label: "Department",
    width: 150,
    visible: true,
    pinned: false,
  },
  { key: "region", label: "Region", width: 140, visible: true, pinned: false },
  { key: "score", label: "Score", width: 100, visible: true, pinned: false },
  { key: "status", label: "Status", width: 130, visible: true, pinned: false },
];

const DEPARTMENTS = ["Engineering", "Sales", "Marketing", "Operations"];
const REGIONS = ["North America", "Europe", "Asia Pacific"];
const STATUSES = ["Active", "Pending", "Inactive"];

const INITIAL_ROWS = Array.from({ length: 120 }, (_, index) => ({
  id: index + 1,
  name: `Employee ${String(index + 1).padStart(3, "0")}`,
  department: DEPARTMENTS[index % DEPARTMENTS.length],
  region: REGIONS[index % REGIONS.length],
  score: 50 + ((index * 7) % 51),
  status: STATUSES[index % STATUSES.length],
}));

const clone = (value) => JSON.parse(JSON.stringify(value));

export function App() {
  const [rows, setRows] = useState(INITIAL_ROWS);
  const [columns, setColumns] = useState(INITIAL_COLUMNS);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [groupBy, setGroupBy] = useState("none");
  const [sort, setSort] = useState({ key: "id", direction: "asc" });
  const [selected, setSelected] = useState([]);
  const [bulkStatus, setBulkStatus] = useState("Active");
  const [scrollTop, setScrollTop] = useState(0);
  const [editing, setEditing] = useState(null);
  const [draft, setDraft] = useState("");
  const [cellError, setCellError] = useState("");
  const [conflict, setConflict] = useState(null);
  const [message, setMessage] = useState("");
  const [history, setHistory] = useState([]);
  const [future, setFuture] = useState([]);
  const [active, setActive] = useState({ row: 0, col: 0 });

  const visibleColumns = columns.filter((column) => column.visible);

  const filteredRows = useMemo(() => {
    let result = rows.filter((row) => {
      const matchesSearch = Object.values(row).some((value) =>
        String(value).toLowerCase().includes(search.toLowerCase()),
      );
      const matchesStatus =
        statusFilter === "All" || row.status === statusFilter;
      return matchesSearch && matchesStatus;
    });

    result = [...result].sort((a, b) => {
      const left = a[sort.key];
      const right = b[sort.key];
      const comparison =
        typeof left === "number"
          ? left - right
          : String(left).localeCompare(String(right));
      return sort.direction === "asc" ? comparison : -comparison;
    });

    return result;
  }, [rows, search, statusFilter, sort]);

  const groupedRows = useMemo(() => {
    if (groupBy === "none") return filteredRows;

    const groups = new Map();
    filteredRows.forEach((row) => {
      const key = row[groupBy];
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(row);
    });

    return Array.from(groups.entries()).flatMap(([label, items]) => [
      { __group: true, label, count: items.length },
      ...items,
    ]);
  }, [filteredRows, groupBy]);

  const rowHeight = 38;
  const visibleCount = 11;
  const startIndex = Math.max(0, Math.floor(scrollTop / rowHeight));
  const endIndex = Math.min(groupedRows.length, startIndex + visibleCount + 4);
  const renderedRows = groupedRows.slice(startIndex, endIndex);
  const topSpace = startIndex * rowHeight;
  const bottomSpace = Math.max(0, (groupedRows.length - endIndex) * rowHeight);

  const saveHistory = (nextRows) => {
    setHistory((previous) => [...previous.slice(-49), clone(rows)]);
    setFuture([]);
    setRows(nextRows);
  };

  const updateSort = (key) => {
    setSort((current) => ({
      key,
      direction:
        current.key === key && current.direction === "asc" ? "desc" : "asc",
    }));
  };

  const toggleColumn = (key) => {
    setColumns((current) => {
      const shown = current.filter((column) => column.visible);
      if (shown.length === 1 && shown[0].key === key) return current;

      return current.map((column) =>
        column.key === key ? { ...column, visible: !column.visible } : column,
      );
    });
  };

  const togglePin = (key) => {
    setColumns((current) =>
      current.map((column) =>
        column.key === key ? { ...column, pinned: !column.pinned } : column,
      ),
    );
  };

  const resizeColumn = (key, width) => {
    setColumns((current) =>
      current.map((column) =>
        column.key === key ? { ...column, width: Number(width) } : column,
      ),
    );
  };

  const beginEdit = (row, column) => {
    if (column === "id") return;
    setEditing({ rowId: row.id, column, original: row[column] });
    setDraft(String(row[column]));
    setCellError("");
    setConflict(null);
  };

  const commitEdit = () => {
    if (!editing) return;

    const column = editing.column;
    let value = draft.trim();

    if (!value) {
      setCellError("A value is required.");
      return;
    }

    if (column === "score") {
      value = Number(value);
      if (!Number.isFinite(value) || value < 0 || value > 100) {
        setCellError("Score must be between 0 and 100.");
        return;
      }
    }

    const nextRows = rows.map((row) =>
      row.id === editing.rowId ? { ...row, [column]: value } : row,
    );

    saveHistory(nextRows);
    setEditing(null);
    setCellError("");
    setMessage("Cell updated.");
  };

  const cancelEdit = () => {
    setEditing(null);
    setConflict(null);
    setCellError("");
  };

  const simulateConflict = () => {
    if (!editing) {
      setMessage("Start editing a cell before simulating a conflict.");
      return;
    }

    const latest =
      editing.column === "score"
        ? Math.min(100, Number(editing.original) + 5)
        : `${editing.original} (external)`;

    setRows((current) =>
      current.map((row) =>
        row.id === editing.rowId ? { ...row, [editing.column]: latest } : row,
      ),
    );

    setConflict({ latest });
    setMessage("An external update was detected.");
  };

  const resolveConflict = (choice) => {
    if (!editing || !conflict) return;

    if (choice === "keep") {
      let value = draft.trim();
      if (editing.column === "score") {
        value = Number(value);
        if (!Number.isFinite(value) || value < 0 || value > 100) {
          setCellError("Score must be between 0 and 100.");
          return;
        }
      }

      const nextRows = rows.map((row) =>
        row.id === editing.rowId ? { ...row, [editing.column]: value } : row,
      );
      saveHistory(nextRows);
    } else {
      setDraft(String(conflict.latest));
    }

    setEditing(null);
    setConflict(null);
    setCellError("");
    setMessage(
      choice === "keep" ? "Your edit was kept." : "Latest value applied.",
    );
  };

  const toggleRow = (id) => {
    setSelected((current) =>
      current.includes(id)
        ? current.filter((value) => value !== id)
        : [...current, id],
    );
  };

  const selectAllVisible = (checked) => {
    setSelected(checked ? filteredRows.map((row) => row.id) : []);
  };

  const applyBulkStatus = () => {
    if (!selected.length) return;

    const nextRows = rows.map((row) =>
      selected.includes(row.id) ? { ...row, status: bulkStatus } : row,
    );

    saveHistory(nextRows);
    setSelected([]);
    setMessage("Bulk update completed.");
  };

  const undo = () => {
    if (!history.length) return;
    const previous = history[history.length - 1];
    setFuture((current) => [clone(rows), ...current]);
    setRows(previous);
    setHistory((current) => current.slice(0, -1));
    setMessage("Last change undone.");
  };

  const redo = () => {
    if (!future.length) return;
    const next = future[0];
    setHistory((current) => [...current, clone(rows)]);
    setRows(next);
    setFuture((current) => current.slice(1));
    setMessage("Change restored.");
  };

  const copySelection = async () => {
    const selectedRows = filteredRows.filter((row) =>
      selected.includes(row.id),
    );
    if (!selectedRows.length) {
      setMessage("Select at least one row to copy.");
      return;
    }

    const text = [
      visibleColumns.map((column) => column.label).join("\t"),
      ...selectedRows.map((row) =>
        visibleColumns.map((column) => row[column.key]).join("\t"),
      ),
    ].join("\n");

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      }
      setMessage("Selected rows copied.");
    } catch {
      setMessage("Clipboard access is unavailable.");
    }
  };

  const pasteValues = (event, row, column) => {
    const text = event.clipboardData?.getData("text");
    if (!text || !row || !column || column === "id") return;

    event.preventDefault();
    const values = text.split(/\t|\n/).filter(Boolean);
    const value = column === "score" ? Number(values[0]) : values[0];

    if (
      column === "score" &&
      (!Number.isFinite(value) || value < 0 || value > 100)
    ) {
      setMessage("Pasted score must be between 0 and 100.");
      return;
    }

    saveHistory(
      rows.map((item) =>
        item.id === row.id ? { ...item, [column]: value } : item,
      ),
    );
    setMessage("Clipboard data pasted.");
  };

  const handleGridKeyDown = (event) => {
    if (editing) {
      if (event.key === "Escape") {
        event.preventDefault();
        cancelEdit();
      } else if (event.key === "Enter" && !conflict) {
        event.preventDefault();
        commitEdit();
      }
      return;
    }

    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "z") {
      event.preventDefault();
      undo();
      return;
    }

    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "y") {
      event.preventDefault();
      redo();
      return;
    }

    const rowDelta =
      event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? -1 : 0;
    const colDelta =
      event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;

    if (rowDelta || colDelta) {
      event.preventDefault();
      setActive((current) => ({
        row: Math.max(
          0,
          Math.min(filteredRows.length - 1, current.row + rowDelta),
        ),
        col: Math.max(
          0,
          Math.min(visibleColumns.length - 1, current.col + colDelta),
        ),
      }));
    } else if (event.key === "Enter") {
      const row = filteredRows[active.row];
      const column = visibleColumns[active.col];
      if (row && column) beginEdit(row, column.key);
    }
  };

  const activeRow = filteredRows[active.row];
  const activeColumn = visibleColumns[active.col];

  const cellStyle = (column, index) => {
    const pinnedBefore = visibleColumns
      .slice(0, index)
      .filter((item) => item.pinned)
      .reduce((sum, item) => sum + item.width, 0);

    return {
      width: column.width,
      minWidth: column.width,
      maxWidth: column.width,
      boxSizing: "border-box",
      padding: "8px",
      borderBottom: "1px solid #e2e8f0",
      background: column.pinned ? "#f8fafc" : "white",
      position: column.pinned ? "sticky" : "relative",
      left: column.pinned ? pinnedBefore : undefined,
      zIndex: column.pinned ? 2 : 1,
      overflow: "hidden",
      textOverflow: "ellipsis",
      whiteSpace: "nowrap",
    };
  };

  return (
    <main
      data-testid="data-grid"
      style={{
        padding: 24,
        color: "#172554",
        background: "#f1f5f9",
        minHeight: "100vh",
        fontFamily: "Arial, sans-serif",
      }}
      onKeyDown={handleGridKeyDown}
    >
      <header
        style={{
          display: "flex",
          justifyContent: "space-between",
          gap: 12,
          flexWrap: "wrap",
        }}
      >
        <div>
          <h1 style={{ margin: 0 }}>Data Grid</h1>
          <p style={{ color: "#64748b" }}>Spreadsheet-style data management</p>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button
            data-testid="undo"
            type="button"
            disabled={!history.length}
            onClick={undo}
          >
            Undo
          </button>
          <button
            data-testid="redo"
            type="button"
            disabled={!future.length}
            onClick={redo}
          >
            Redo
          </button>
        </div>
      </header>

      <section
        style={{ display: "flex", gap: 12, flexWrap: "wrap", margin: "16px 0" }}
      >
        <input
          data-testid="grid-search"
          aria-label="Search rows"
          placeholder="Search rows..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />

        <select
          data-testid="status-filter"
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
        >
          <option>All</option>
          {STATUSES.map((status) => (
            <option key={status}>{status}</option>
          ))}
        </select>

        <select
          data-testid="group-by"
          aria-label="Group rows by"
          value={groupBy}
          onChange={(event) => setGroupBy(event.target.value)}
        >
          <option value="none">No grouping</option>
          <option value="department">Department</option>
          <option value="region">Region</option>
        </select>

        <details data-testid="column-visibility">
          <summary>Columns</summary>
          <div
            style={{
              padding: 8,
              background: "white",
              border: "1px solid #cbd5e1",
            }}
          >
            {columns.map((column) => (
              <label key={column.key} style={{ display: "block", padding: 4 }}>
                <input
                  data-testid="column-toggle"
                  type="checkbox"
                  checked={column.visible}
                  onChange={() => toggleColumn(column.key)}
                />
                {column.label}
                <label style={{ marginLeft: 8 }}>
                  <input
                    data-testid="pin-column"
                    type="checkbox"
                    checked={column.pinned}
                    onChange={() => togglePin(column.key)}
                  />
                  Pin
                </label>
                <input
                  data-testid="resize-column"
                  aria-label={`Resize ${column.label}`}
                  type="range"
                  min="80"
                  max="300"
                  value={column.width}
                  onChange={(event) =>
                    resizeColumn(column.key, event.target.value)
                  }
                />
              </label>
            ))}
          </div>
        </details>
      </section>

      <section
        style={{
          display: "flex",
          alignItems: "center",
          gap: 10,
          flexWrap: "wrap",
          marginBottom: 12,
        }}
      >
        <label>
          <input
            data-testid="select-all"
            type="checkbox"
            checked={
              filteredRows.length > 0 && selected.length === filteredRows.length
            }
            onChange={(event) => selectAllVisible(event.target.checked)}
          />
          Select all visible
        </label>

        <span data-testid="selected-count">{selected.length} selected</span>

        <select
          data-testid="bulk-status"
          aria-label="Bulk status"
          value={bulkStatus}
          onChange={(event) => setBulkStatus(event.target.value)}
        >
          {STATUSES.map((status) => (
            <option key={status}>{status}</option>
          ))}
        </select>

        <button
          data-testid="apply-bulk-status"
          type="button"
          onClick={applyBulkStatus}
          disabled={!selected.length}
        >
          Apply status
        </button>

        <button
          data-testid="copy-selection"
          type="button"
          onClick={copySelection}
        >
          Copy selected
        </button>

        <button
          data-testid="conflict-simulation"
          type="button"
          onClick={simulateConflict}
        >
          Simulate external update
        </button>
      </section>

      <div
        data-testid="grid-viewport"
        role="grid"
        aria-label="Employee data grid"
        tabIndex={0}
        onScroll={(event) => setScrollTop(event.currentTarget.scrollTop)}
        onPaste={(event) => pasteValues(event, activeRow, activeColumn?.key)}
        style={{
          height: 420,
          overflow: "auto",
          background: "white",
          border: "1px solid #cbd5e1",
          borderRadius: 8,
          outline: "none",
        }}
      >
        <table
          style={{
            borderCollapse: "separate",
            borderSpacing: 0,
            tableLayout: "fixed",
            width: "max-content",
            minWidth: "100%",
          }}
        >
          <thead
            style={{
              position: "sticky",
              top: 0,
              zIndex: 4,
              background: "#e2e8f0",
            }}
          >
            <tr>
              <th style={{ padding: 8, width: 44 }}>Select</th>
              {visibleColumns.map((column, index) => (
                <th
                  key={column.key}
                  data-testid="grid-header"
                  scope="col"
                  onClick={() => updateSort(column.key)}
                  style={{
                    ...cellStyle(column, index),
                    background: "#e2e8f0",
                    cursor: "pointer",
                    fontWeight: 700,
                  }}
                >
                  {column.label}
                  {sort.key === column.key
                    ? sort.direction === "asc"
                      ? " ↑"
                      : " ↓"
                    : ""}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {topSpace > 0 && (
              <tr aria-hidden="true">
                <td
                  colSpan={visibleColumns.length + 1}
                  style={{ height: topSpace, padding: 0, border: 0 }}
                />
              </tr>
            )}

            {renderedRows.map((row, renderedIndex) => {
              if (row.__group) {
                return (
                  <tr key={`group-${row.label}`}>
                    <td
                      colSpan={visibleColumns.length + 1}
                      style={{
                        padding: 9,
                        background: "#dbeafe",
                        fontWeight: 700,
                      }}
                    >
                      {row.label} ({row.count})
                    </td>
                  </tr>
                );
              }

              const rowIndex = filteredRows.findIndex(
                (item) => item.id === row.id,
              );

              return (
                <tr
                  key={row.id}
                  data-testid="grid-row"
                  aria-rowindex={rowIndex + 2}
                >
                  <td style={{ padding: 8, borderBottom: "1px solid #e2e8f0" }}>
                    <input
                      type="checkbox"
                      aria-label={`Select row ${row.id}`}
                      checked={selected.includes(row.id)}
                      onChange={() => toggleRow(row.id)}
                    />
                  </td>

                  {visibleColumns.map((column, columnIndex) => {
                    const isEditing =
                      editing?.rowId === row.id &&
                      editing?.column === column.key;
                    const isActive =
                      active.row === rowIndex && active.col === columnIndex;

                    return (
                      <td
                        key={column.key}
                        data-testid="grid-cell"
                        data-row-id={row.id}
                        data-column={column.key}
                        data-active={isActive ? "true" : "false"}
                        style={{
                          ...cellStyle(column, columnIndex),
                          outline: isActive ? "2px solid #2563eb" : "none",
                          outlineOffset: -2,
                          cursor: column.key === "id" ? "default" : "cell",
                        }}
                        onClick={() =>
                          setActive({ row: rowIndex, col: columnIndex })
                        }
                        onDoubleClick={() => beginEdit(row, column.key)}
                        tabIndex={isActive ? 0 : -1}
                        role="gridcell"
                        aria-label={`${column.label}, ${row[column.key]}`}
                      >
                        {isEditing ? (
                          <input
                            data-testid="cell-editor"
                            aria-label={`Edit ${column.label} row ${row.id}`}
                            autoFocus
                            value={draft}
                            onChange={(event) => setDraft(event.target.value)}
                            style={{ width: "100%", boxSizing: "border-box" }}
                          />
                        ) : (
                          row[column.key]
                        )}
                      </td>
                    );
                  })}
                </tr>
              );
            })}

            {bottomSpace > 0 && (
              <tr aria-hidden="true">
                <td
                  colSpan={visibleColumns.length + 1}
                  style={{ height: bottomSpace, padding: 0, border: 0 }}
                />
              </tr>
            )}

            {renderedRows.length === 0 && (
              <tr>
                <td
                  colSpan={visibleColumns.length + 1}
                  style={{ padding: 24, textAlign: "center" }}
                >
                  No matching rows.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {editing && (
        <section
          style={{
            marginTop: 12,
            padding: 12,
            background: "white",
            border: "1px solid #cbd5e1",
            borderRadius: 8,
          }}
        >
          <strong>
            Editing row {editing.rowId}: {editing.column}
          </strong>
          {cellError && (
            <p data-testid="cell-error" role="alert">
              {cellError}
            </p>
          )}
          <button
            type="button"
            onClick={commitEdit}
            disabled={Boolean(conflict)}
          >
            Save edit
          </button>
          <button type="button" onClick={cancelEdit}>
            Cancel edit
          </button>

          {conflict && (
            <div
              data-testid="conflict-resolution"
              role="alert"
              style={{ marginTop: 10 }}
            >
              <p>
                This cell changed externally. Latest value:{" "}
                <strong>{String(conflict.latest)}</strong>
              </p>
              <button
                data-testid="use-latest"
                type="button"
                onClick={() => resolveConflict("latest")}
              >
                Use latest value
              </button>
              <button
                data-testid="keep-mine"
                type="button"
                onClick={() => resolveConflict("keep")}
              >
                Keep my edit
              </button>
            </div>
          )}
        </section>
      )}

      <p data-testid="paste-status" role="status" aria-live="polite">
        {message || `${filteredRows.length} rows`}
      </p>

      <p style={{ color: "#64748b", fontSize: 13 }}>
        Double-click a cell to edit. Use arrow keys to navigate, Enter to edit,
        Escape to cancel, and Ctrl/Cmd+Z or Ctrl/Cmd+Y for history.
      </p>
    </main>
  );
}

export default App;
