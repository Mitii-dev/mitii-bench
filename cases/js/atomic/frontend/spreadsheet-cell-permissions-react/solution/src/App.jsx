import { useMemo, useState } from "react";

const COLUMNS = ["ID", "Owner", "Status", "Budget", "Notes"];

const INITIAL_ROWS = [
  {
    id: "101",
    owner: "Alex",
    status: "Draft",
    budget: "1200",
    notes: "Prepare estimate",
  },
  {
    id: "102",
    owner: "Jordan",
    status: "In Review",
    budget: "2400",
    notes: "Awaiting review",
  },
  {
    id: "103",
    owner: "Alex",
    status: "Approved",
    budget: "1800",
    notes: "Approved project",
  },
  {
    id: "104",
    owner: "Jordan",
    status: "Draft",
    budget: "950",
    notes: "Update proposal",
  },
  {
    id: "105",
    owner: "Casey",
    status: "Draft",
    budget: "3200",
    notes: "Initial planning",
  },
];

const USERS = ["Alex", "Jordan", "Casey"];

const RULES = [
  {
    id: "admin-edit",
    role: "Admin",
    effect: "allow",
    range: "B2:E6",
    conditions: [],
    description: "Admin can edit the workbook data range.",
  },
  {
    id: "admin-id-lock",
    role: "Admin",
    effect: "deny",
    range: "A2:A6",
    conditions: [],
    description: "IDs are immutable.",
  },
  {
    id: "manager-budget-edit",
    role: "Manager",
    effect: "allow",
    range: "D2:D6",
    conditions: [{ column: "Status", operator: "!=", value: "Approved" }],
    description: "Managers can edit budgets when the row is not Approved.",
  },
  {
    id: "manager-approved-lock",
    role: "Manager",
    effect: "deny",
    range: "D2:D6",
    conditions: [{ column: "Status", operator: "==", value: "Approved" }],
    description: "Approved rows are read-only for Managers.",
  },
  {
    id: "contributor-own-draft",
    role: "Contributor",
    effect: "allow",
    range: "E2:E6",
    conditions: [
      { column: "Owner", operator: "==", value: "$CURRENT_USER" },
      { column: "Status", operator: "==", value: "Draft" },
    ],
    description: "Contributors can edit Notes on their own Draft rows.",
  },
];

function columnIndex(letters) {
  let result = 0;

  for (const character of letters) {
    result = result * 26 + character.charCodeAt(0) - 64;
  }

  return result - 1;
}

function parseCellAddress(address) {
  const match = /^([A-Z]+)(\d+)$/i.exec(address);

  if (!match) return null;

  return {
    column: columnIndex(match[1].toUpperCase()),
    row: Number(match[2]),
  };
}

function expandRange(range) {
  const match = /^([A-Z]+\d+):([A-Z]+\d+)$/i.exec(range);

  if (!match) return [];

  const start = parseCellAddress(match[1].toUpperCase());
  const end = parseCellAddress(match[2].toUpperCase());

  if (!start || !end) return [];

  const addresses = [];

  for (
    let row = Math.min(start.row, end.row);
    row <= Math.max(start.row, end.row);
    row += 1
  ) {
    for (
      let column = Math.min(start.column, end.column);
      column <= Math.max(start.column, end.column);
      column += 1
    ) {
      let letters = "";
      let value = column + 1;

      while (value > 0) {
        const remainder = (value - 1) % 26;
        letters = String.fromCharCode(65 + remainder) + letters;
        value = Math.floor((value - 1) / 26);
      }

      addresses.push(`${letters}${row}`);
    }
  }

  return addresses;
}

function conditionMatches(condition, row, currentUser) {
  const actualValue = String(row[condition.column.toLowerCase()] ?? "");
  const expectedValue =
    condition.value === "$CURRENT_USER" ? currentUser : String(condition.value);

  switch (condition.operator) {
    case "==":
      return actualValue === expectedValue;
    case "!=":
      return actualValue !== expectedValue;
    default:
      return false;
  }
}

function evaluatePermission({ role, address, row, currentUser }) {
  const matchingRules = RULES.filter(
    (rule) =>
      rule.role === role &&
      expandRange(rule.range).includes(address) &&
      rule.conditions.every((condition) =>
        conditionMatches(condition, row, currentUser),
      ),
  );

  const denyRule = matchingRules.find((rule) => rule.effect === "deny");

  if (denyRule) {
    return {
      editable: false,
      effect: "deny",
      rule: denyRule,
      explanation: `Denied: ${denyRule.description}`,
    };
  }

  const allowRule = matchingRules.find((rule) => rule.effect === "allow");

  if (allowRule) {
    return {
      editable: true,
      effect: "allow",
      rule: allowRule,
      explanation: `Allowed: ${allowRule.description}`,
    };
  }

  if (role === "Viewer") {
    return {
      editable: false,
      effect: "default",
      rule: null,
      explanation: "Denied: Viewer role cannot edit cells.",
    };
  }

  if (role === "Manager" && address[0] === "D" && row.status === "Approved") {
    return {
      editable: false,
      effect: "default",
      rule: null,
      explanation: "Denied: Approved rows are read-only for Managers.",
    };
  }

  if (role === "Contributor" && address[0] === "E") {
    if (row.owner !== currentUser) {
      return {
        editable: false,
        effect: "default",
        rule: null,
        explanation: "Denied: This row belongs to another user.",
      };
    }

    if (row.status !== "Draft") {
      return {
        editable: false,
        effect: "default",
        rule: null,
        explanation: "Denied: This row is not in Draft status.",
      };
    }
  }

  if (role === "Admin" && address[0] === "A") {
    return {
      editable: false,
      effect: "default",
      rule: null,
      explanation: "Denied: IDs are immutable.",
    };
  }

  return {
    editable: false,
    effect: "default",
    rule: null,
    explanation: "Denied: No matching allow rule applies to this cell.",
  };
}

function getCellValue(row, columnIndexValue) {
  const keys = ["id", "owner", "status", "budget", "notes"];
  return row[keys[columnIndexValue]];
}

function getCellKey(columnIndexValue) {
  return ["id", "owner", "status", "budget", "notes"][columnIndexValue];
}

export function App() {
  const [rows, setRows] = useState(INITIAL_ROWS);
  const [role, setRole] = useState("Contributor");
  const [currentUser, setCurrentUser] = useState("Alex");
  const [selectedCell, setSelectedCell] = useState("E2");

  const selectedAddress = parseCellAddress(selectedCell);

  const selectedPermission = useMemo(() => {
    if (
      !selectedAddress ||
      selectedAddress.row < 2 ||
      selectedAddress.row > 6
    ) {
      return {
        editable: false,
        explanation: "Column headers are read-only.",
      };
    }

    return evaluatePermission({
      role,
      address: selectedCell,
      row: rows[selectedAddress.row - 2],
      currentUser,
    });
  }, [role, currentUser, rows, selectedCell, selectedAddress]);

  const handleCellChange = (rowIndex, columnIndexValue, value) => {
    const address = `${String.fromCharCode(65 + columnIndexValue)}${rowIndex + 2}`;
    const permission = evaluatePermission({
      role,
      address,
      row: rows[rowIndex],
      currentUser,
    });

    if (!permission.editable) return;

    const key = getCellKey(columnIndexValue);

    setRows((previousRows) =>
      previousRows.map((row, index) =>
        index === rowIndex ? { ...row, [key]: value } : row,
      ),
    );
  };

  return (
    <main
      style={{
        maxWidth: 1120,
        margin: "0 auto",
        padding: 24,
        fontFamily: "Arial, sans-serif",
        color: "#172033",
      }}
    >
      <header style={{ marginBottom: 22 }}>
        <h1 style={{ margin: "0 0 8px" }}>Spreadsheet Cell Permissions</h1>
        <p style={{ margin: 0, color: "#64748b" }}>
          Edit access is determined by role, cell range, and row conditions.
        </p>
      </header>

      <section
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: 16,
          marginBottom: 18,
          padding: 16,
          border: "1px solid #dbe3ee",
          borderRadius: 10,
        }}
      >
        <label style={fieldStyle}>
          <span>Current role</span>
          <select
            data-testid="role-selector"
            value={role}
            onChange={(event) => setRole(event.target.value)}
            style={inputStyle}
          >
            {["Admin", "Manager", "Contributor", "Viewer"].map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </label>

        <label style={fieldStyle}>
          <span>Current user</span>
          <select
            data-testid="current-user"
            value={currentUser}
            onChange={(event) => setCurrentUser(event.target.value)}
            style={inputStyle}
          >
            {USERS.map((user) => (
              <option key={user} value={user}>
                {user}
              </option>
            ))}
          </select>
        </label>

        <div style={{ alignSelf: "end", color: "#64748b", fontSize: 13 }}>
          Active identity: <strong>{currentUser}</strong> · {role}
        </div>
      </section>

      <section
        data-testid="permission-workbook"
        aria-label="Permission-controlled spreadsheet"
        style={{
          overflowX: "auto",
          border: "1px solid #dbe3ee",
          borderRadius: 10,
          marginBottom: 20,
        }}
      >
        <table
          style={{
            width: "100%",
            borderCollapse: "collapse",
            minWidth: 680,
          }}
        >
          <thead>
            <tr>
              {COLUMNS.map((column) => (
                <th key={column} style={headerStyle}>
                  {column}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {rows.map((row, rowIndex) => (
              <tr key={row.id}>
                {COLUMNS.map((column, columnIndexValue) => {
                  const address = `${String.fromCharCode(65 + columnIndexValue)}${rowIndex + 2}`;
                  const permission = evaluatePermission({
                    role,
                    address,
                    row,
                    currentUser,
                  });
                  const isSelected = selectedCell === address;

                  return (
                    <td
                      key={column}
                      style={{
                        ...cellStyle,
                        background: isSelected ? "#eff6ff" : "#ffffff",
                        border: isSelected
                          ? "2px solid #2563eb"
                          : "1px solid #dbe3ee",
                      }}
                    >
                      <input
                        data-testid={`cell-${address}`}
                        aria-label={`${address} ${column}`}
                        value={getCellValue(row, columnIndexValue)}
                        readOnly={!permission.editable}
                        onFocus={() => setSelectedCell(address)}
                        onClick={() => setSelectedCell(address)}
                        onChange={(event) =>
                          handleCellChange(
                            rowIndex,
                            columnIndexValue,
                            event.target.value,
                          )
                        }
                        title={permission.explanation}
                        style={{
                          width: "100%",
                          boxSizing: "border-box",
                          padding: "10px 8px",
                          border: 0,
                          outline: 0,
                          background: permission.editable
                            ? "transparent"
                            : "#f8fafc",
                          color: permission.editable ? "#172033" : "#64748b",
                          cursor: permission.editable ? "text" : "not-allowed",
                          fontSize: 13,
                        }}
                      />

                      <span
                        data-testid={`cell-permission-${address}`}
                        style={{
                          display: "block",
                          padding: "0 8px 5px",
                          color: permission.editable ? "#166534" : "#94a3b8",
                          fontSize: 10,
                        }}
                      >
                        {permission.editable ? "Editable" : "Read-only"}
                      </span>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section
        style={{
          display: "grid",
          gridTemplateColumns: "minmax(240px, 0.8fr) minmax(300px, 1.2fr)",
          gap: 18,
          alignItems: "start",
        }}
      >
        <section style={panelStyle}>
          <h2 style={panelHeadingStyle}>Selected cell</h2>

          <p style={{ margin: "0 0 12px", fontSize: 14 }}>
            Cell: <strong data-testid="selected-cell">{selectedCell}</strong>
          </p>

          <div
            data-testid="permission-status"
            style={{
              padding: 10,
              borderRadius: 7,
              background: selectedPermission.editable ? "#f0fdf4" : "#fef2f2",
              color: selectedPermission.editable ? "#166534" : "#991b1b",
              fontWeight: 700,
              fontSize: 13,
            }}
          >
            {selectedPermission.editable ? "Editable" : "Read-only"}
          </div>

          <p
            data-testid="permission-explanation"
            style={{
              margin: "12px 0 0",
              color: "#475569",
              fontSize: 13,
              lineHeight: 1.5,
            }}
          >
            {selectedPermission.explanation}
          </p>
        </section>

        <section style={panelStyle}>
          <h2 style={panelHeadingStyle}>Permission rules</h2>

          <div
            data-testid="permission-rules"
            style={{ display: "grid", gap: 10 }}
          >
            {RULES.map((rule) => (
              <article
                key={rule.id}
                style={{
                  padding: 11,
                  border: "1px solid #e2e8f0",
                  borderRadius: 8,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    gap: 8,
                    marginBottom: 6,
                  }}
                >
                  <strong style={{ fontSize: 13 }}>{rule.role}</strong>
                  <span
                    style={{
                      color: rule.effect === "allow" ? "#166534" : "#991b1b",
                      fontSize: 11,
                      fontWeight: 700,
                    }}
                  >
                    {rule.effect.toUpperCase()}
                  </span>
                </div>

                <div style={{ fontSize: 12, color: "#475569" }}>
                  Range: <strong>{rule.range}</strong>
                </div>

                {rule.conditions.length > 0 && (
                  <div
                    style={{
                      marginTop: 4,
                      fontSize: 12,
                      color: "#64748b",
                    }}
                  >
                    Conditions:{" "}
                    {rule.conditions
                      .map(
                        (condition) =>
                          `${condition.column} ${condition.operator} ${
                            condition.value === "$CURRENT_USER"
                              ? "Current User"
                              : condition.value
                          }`,
                      )
                      .join(" AND ")}
                  </div>
                )}

                <p
                  style={{
                    margin: "6px 0 0",
                    color: "#64748b",
                    fontSize: 12,
                    lineHeight: 1.4,
                  }}
                >
                  {rule.description}
                </p>
              </article>
            ))}

            <p style={{ margin: 0, color: "#64748b", fontSize: 11 }}>
              No matching allow rule means read-only. Explicit deny rules
              override matching allow rules.
            </p>
          </div>
        </section>
      </section>
    </main>
  );
}

const fieldStyle = {
  display: "grid",
  gap: 6,
  fontSize: 13,
  fontWeight: 700,
};

const inputStyle = {
  minWidth: 160,
  padding: "9px 10px",
  border: "1px solid #cbd5e1",
  borderRadius: 7,
  background: "#ffffff",
};

const headerStyle = {
  padding: 12,
  border: "1px solid #dbe3ee",
  background: "#f1f5f9",
  textAlign: "left",
  fontSize: 13,
};

const cellStyle = {
  padding: 0,
  verticalAlign: "top",
};

const panelStyle = {
  padding: 15,
  border: "1px solid #dbe3ee",
  borderRadius: 10,
  background: "#ffffff",
};

const panelHeadingStyle = {
  margin: "0 0 13px",
  fontSize: 16,
};
