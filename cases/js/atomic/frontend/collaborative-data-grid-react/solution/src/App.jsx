import { useReducer, useState } from "react";

const COLUMNS = [
  { id: "name", label: "Name" },
  { id: "role", label: "Role" },
  { id: "status", label: "Status" },
];

const INITIAL_ROWS = [
  {
    id: "row-1",
    name: "Maya Chen",
    role: "Designer",
    status: "Active",
  },
  {
    id: "row-2",
    name: "Noah Williams",
    role: "Engineer",
    status: "Active",
  },
  {
    id: "row-3",
    name: "Ava Patel",
    role: "Product Manager",
    status: "Review",
  },
];

function createInitialState() {
  const cells = {};

  INITIAL_ROWS.forEach((row) => {
    COLUMNS.forEach((column) => {
      const key = `${row.id}:${column.id}`;
      cells[key] = {
        value: row[column.id],
        version: 1,
        updatedBy: "System",
      };
    });
  });

  return {
    cells,
    conflicts: {},
    feedback: "Grid synchronized. Ready for edits.",
    feedbackType: "success",
    syncStatus: "Synchronized",
  };
}

function cellKey(rowId, columnId) {
  return `${rowId}:${columnId}`;
}

function gridReducer(state, action) {
  switch (action.type) {
    case "EDIT_CELL": {
      const { rowId, columnId, value, baseVersion, collaborator } = action;

      const key = cellKey(rowId, columnId);
      const currentCell = state.cells[key];

      if (!currentCell || !value.trim()) {
        return {
          ...state,
          feedback: "A valid cell value is required.",
          feedbackType: "error",
        };
      }

      if (state.conflicts[key]) {
        return {
          ...state,
          feedback: "Resolve the existing conflict before editing this cell.",
          feedbackType: "error",
        };
      }

      if (baseVersion !== currentCell.version) {
        return {
          ...state,
          conflicts: {
            ...state.conflicts,
            [key]: {
              localValue: value,
              remoteValue: currentCell.value,
              localVersion: baseVersion,
              remoteVersion: currentCell.version,
              collaborator,
            },
          },
          syncStatus: "Conflict detected",
          feedback: `Concurrent edit detected in ${rowId} / ${columnId}.`,
          feedbackType: "error",
        };
      }

      return {
        ...state,
        cells: {
          ...state.cells,
          [key]: {
            value,
            version: currentCell.version + 1,
            updatedBy: collaborator,
          },
        },
        feedback: `${collaborator} updated ${columnId} in ${rowId}.`,
        feedbackType: "success",
        syncStatus: "Synchronized",
      };
    }

    case "RESOLVE_CONFLICT": {
      const { rowId, columnId, choice } = action;
      const key = cellKey(rowId, columnId);
      const conflict = state.conflicts[key];
      const currentCell = state.cells[key];

      if (!conflict || !currentCell) {
        return state;
      }

      const selectedValue =
        choice === "local" ? conflict.localValue : conflict.remoteValue;

      const nextCells = {
        ...state.cells,
        [key]: {
          value: selectedValue,
          version: currentCell.version + 1,
          updatedBy:
            choice === "local" ? conflict.collaborator : currentCell.updatedBy,
        },
      };

      const nextConflicts = { ...state.conflicts };
      delete nextConflicts[key];

      return {
        ...state,
        cells: nextCells,
        conflicts: nextConflicts,
        syncStatus:
          Object.keys(nextConflicts).length > 0
            ? "Conflict detected"
            : "Synchronized",
        feedback:
          choice === "local"
            ? `Kept ${conflict.collaborator}'s value for ${columnId}.`
            : `Kept the current value for ${columnId}.`,
        feedbackType: "success",
      };
    }

    default:
      return state;
  }
}

export function App() {
  const [state, dispatch] = useReducer(
    gridReducer,
    undefined,
    createInitialState,
  );
  const [activeCollaborator, setActiveCollaborator] = useState("Alice");
  const [drafts, setDrafts] = useState({});

  function getDraft(rowId, columnId) {
    const key = cellKey(rowId, columnId);
    return drafts[key] ?? state.cells[key].value;
  }

  function updateDraft(rowId, columnId, value) {
    const key = cellKey(rowId, columnId);
    setDrafts((current) => ({ ...current, [key]: value }));
  }

  function submitEdit(rowId, columnId, collaborator = activeCollaborator) {
    const key = cellKey(rowId, columnId);
    const cell = state.cells[key];
    const value = getDraft(rowId, columnId).trim();

    dispatch({
      type: "EDIT_CELL",
      rowId,
      columnId,
      value,
      baseVersion: cell.version,
      collaborator,
    });

    setDrafts((current) => {
      const next = { ...current };
      delete next[key];
      return next;
    });
  }

  function simulateRemoteEdit(rowId, columnId) {
    const key = cellKey(rowId, columnId);
    const cell = state.cells[key];
    const remoteCollaborator = activeCollaborator === "Alice" ? "Bob" : "Alice";

    dispatch({
      type: "EDIT_CELL",
      rowId,
      columnId,
      value: `${cell.value} (${remoteCollaborator})`,
      baseVersion: cell.version - 1,
      collaborator: remoteCollaborator,
    });
  }

  function resolveConflict(rowId, columnId, choice) {
    dispatch({
      type: "RESOLVE_CONFLICT",
      rowId,
      columnId,
      choice,
    });
  }

  return (
    <main style={styles.page}>
      <header style={styles.header}>
        <div>
          <p style={styles.eyebrow}>WORKSPACE / SHARED DATA</p>
          <h1 style={styles.heading}>Collaborative Data Grid</h1>
          <p style={styles.subtitle}>
            Edit shared records and resolve concurrent changes.
          </p>
        </div>

        <div style={styles.syncPanel}>
          <span
            data-testid="sync-status"
            style={{
              ...styles.syncStatus,
              ...(state.syncStatus === "Conflict detected"
                ? styles.conflictStatus
                : {}),
            }}
          >
            {state.syncStatus}
          </span>
          <span style={styles.versionLabel}>Versioned cells</span>
        </div>
      </header>

      <section style={styles.toolbar}>
        <label htmlFor="collaborator-select">Editing as</label>
        <select
          id="collaborator-select"
          data-testid="collaborator-select"
          value={activeCollaborator}
          onChange={(event) => setActiveCollaborator(event.target.value)}
          style={styles.select}
        >
          <option value="Alice">Alice</option>
          <option value="Bob">Bob</option>
        </select>
        <span data-testid="active-collaborator" style={styles.activeUser}>
          {activeCollaborator}
        </span>
      </section>

      <div style={styles.tableWrap}>
        <table data-testid="data-grid" style={styles.table}>
          <thead>
            <tr>
              <th style={styles.rowHeader}>Record</th>
              {COLUMNS.map((column) => (
                <th key={column.id} style={styles.th}>
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {INITIAL_ROWS.map((row, rowIndex) => (
              <tr key={row.id}>
                <th scope="row" style={styles.rowHeader}>
                  <span style={styles.rowNumber}>
                    {String(rowIndex + 1).padStart(2, "0")}
                  </span>
                  {row.id}
                </th>

                {COLUMNS.map((column) => {
                  const key = cellKey(row.id, column.id);
                  const cell = state.cells[key];
                  const conflict = state.conflicts[key];

                  return (
                    <td key={column.id} style={styles.td}>
                      <div
                        data-testid={`grid-cell-${row.id}-${column.id}`}
                        style={{
                          ...styles.cell,
                          ...(conflict ? styles.conflictedCell : {}),
                        }}
                      >
                        <input
                          aria-label={`${row.id} ${column.label}`}
                          value={getDraft(row.id, column.id)}
                          disabled={Boolean(conflict)}
                          onChange={(event) =>
                            updateDraft(row.id, column.id, event.target.value)
                          }
                          onKeyDown={(event) => {
                            if (event.key === "Enter") {
                              submitEdit(row.id, column.id);
                            }
                          }}
                          style={styles.input}
                        />

                        <div style={styles.cellMeta}>
                          <span>v{cell.version}</span>
                          <span>{cell.updatedBy}</span>
                        </div>

                        <div style={styles.actions}>
                          <button
                            type="button"
                            onClick={() => submitEdit(row.id, column.id)}
                            style={styles.saveButton}
                            disabled={Boolean(conflict)}
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            data-testid={`simulate-remote-${row.id}-${column.id}`}
                            onClick={() =>
                              simulateRemoteEdit(row.id, column.id)
                            }
                            style={styles.remoteButton}
                            disabled={Boolean(conflict)}
                          >
                            Simulate remote edit
                          </button>
                        </div>

                        {conflict && (
                          <section
                            data-testid={`cell-conflict-${row.id}-${column.id}`}
                            style={styles.conflictBox}
                            aria-label={`Conflict in ${row.id} ${column.label}`}
                          >
                            <strong>Concurrent edit detected</strong>
                            <p>
                              {conflict.collaborator} submitted:{" "}
                              <b>{conflict.localValue}</b>
                            </p>
                            <p>
                              Current value: <b>{conflict.remoteValue}</b>
                            </p>
                            <div style={styles.actions}>
                              <button
                                type="button"
                                data-testid={`resolve-local-${row.id}-${column.id}`}
                                onClick={() =>
                                  resolveConflict(row.id, column.id, "local")
                                }
                                style={styles.resolveButton}
                              >
                                Keep attempted value
                              </button>
                              <button
                                type="button"
                                data-testid={`resolve-remote-${row.id}-${column.id}`}
                                onClick={() =>
                                  resolveConflict(row.id, column.id, "remote")
                                }
                                style={styles.remoteButton}
                              >
                                Keep current value
                              </button>
                            </div>
                          </section>
                        )}
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p
        data-testid="edit-feedback"
        role="status"
        aria-live="polite"
        style={{
          ...styles.feedback,
          ...(state.feedbackType === "error" ? styles.errorFeedback : {}),
        }}
      >
        {state.feedback}
      </p>
    </main>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    padding: "36px",
    background: "#f4f6fa",
    color: "#172033",
    fontFamily: "Inter, system-ui, sans-serif",
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "24px",
    flexWrap: "wrap",
    marginBottom: "28px",
  },
  eyebrow: {
    color: "#64748b",
    fontSize: "11px",
    fontWeight: 700,
    letterSpacing: "1.5px",
  },
  heading: { margin: "8px 0", fontSize: "30px" },
  subtitle: { margin: 0, color: "#64748b" },
  syncPanel: {
    display: "flex",
    flexDirection: "column",
    alignItems: "flex-end",
    gap: "8px",
  },
  syncStatus: {
    padding: "8px 12px",
    borderRadius: "20px",
    background: "#dcfce7",
    color: "#166534",
    fontSize: "13px",
    fontWeight: 700,
  },
  conflictStatus: { background: "#fee2e2", color: "#991b1b" },
  versionLabel: { color: "#64748b", fontSize: "12px" },
  toolbar: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
    marginBottom: "18px",
  },
  select: {
    padding: "8px 12px",
    border: "1px solid #cbd5e1",
    borderRadius: "8px",
    background: "white",
  },
  activeUser: { color: "#475569", fontSize: "13px" },
  tableWrap: {
    overflowX: "auto",
    border: "1px solid #e2e8f0",
    borderRadius: "12px",
    background: "white",
  },
  table: { width: "100%", borderCollapse: "collapse", minWidth: "900px" },
  th: {
    padding: "14px",
    textAlign: "left",
    background: "#f8fafc",
    borderBottom: "1px solid #e2e8f0",
    color: "#475569",
    fontSize: "13px",
  },
  rowHeader: {
    padding: "14px",
    minWidth: "110px",
    textAlign: "left",
    background: "#f8fafc",
    borderBottom: "1px solid #e2e8f0",
    color: "#475569",
    fontSize: "12px",
  },
  rowNumber: {
    display: "block",
    marginBottom: "4px",
    color: "#94a3b8",
    fontSize: "10px",
  },
  td: {
    padding: "10px",
    verticalAlign: "top",
    borderBottom: "1px solid #e2e8f0",
  },
  cell: {
    minWidth: "190px",
    padding: "10px",
    border: "1px solid #e2e8f0",
    borderRadius: "8px",
  },
  conflictedCell: { borderColor: "#ef4444", background: "#fff7f7" },
  input: {
    boxSizing: "border-box",
    width: "100%",
    padding: "8px",
    border: "1px solid #cbd5e1",
    borderRadius: "6px",
    background: "white",
    color: "#172033",
  },
  cellMeta: {
    display: "flex",
    justifyContent: "space-between",
    margin: "7px 0",
    color: "#64748b",
    fontSize: "11px",
  },
  actions: {
    display: "flex",
    flexWrap: "wrap",
    gap: "6px",
    marginTop: "8px",
  },
  saveButton: {
    padding: "6px 9px",
    border: 0,
    borderRadius: "6px",
    background: "#1d4ed8",
    color: "white",
    cursor: "pointer",
  },
  remoteButton: {
    padding: "6px 9px",
    border: "1px solid #cbd5e1",
    borderRadius: "6px",
    background: "white",
    color: "#334155",
    cursor: "pointer",
  },
  conflictBox: {
    marginTop: "10px",
    padding: "10px",
    border: "1px solid #fecaca",
    borderRadius: "8px",
    background: "#fff1f2",
    color: "#991b1b",
    fontSize: "12px",
  },
  resolveButton: {
    padding: "7px 9px",
    border: 0,
    borderRadius: "6px",
    background: "#991b1b",
    color: "white",
    cursor: "pointer",
  },
  feedback: {
    marginTop: "18px",
    padding: "12px 14px",
    borderRadius: "8px",
    background: "#e0f2fe",
    color: "#075985",
    fontSize: "13px",
  },
  errorFeedback: { background: "#fee2e2", color: "#991b1b" },
};
