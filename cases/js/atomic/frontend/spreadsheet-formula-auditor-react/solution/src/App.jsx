import { useMemo, useState } from "react";

const COLUMNS = ["A", "B", "C", "D", "E", "F"];
const ROWS = [1, 2, 3, 4, 5, 6];

const INITIAL_CELLS = {
  A1: "120",
  B1: "30",
  C1: "=A1+B1",
  D1: "=C1*2",
  A2: "=SUM(A1:B1)",
  B2: "=D1/2",
};

const ERROR_MESSAGES = {
  "#REF!": "The formula references a cell outside the A1:F6 workbook.",
  "#CYCLE!": "This cell participates in a circular dependency.",
  "#DIV/0!": "The formula attempts to divide by zero.",
  "#PARSE!":
    "The formula contains invalid syntax or an unsupported expression.",
  "#VALUE!":
    "The cell contains a value that cannot be interpreted as a number.",
  "#DEPENDENCY!":
    "This formula depends on another cell that contains an error.",
};

const CELL_IDS = COLUMNS.flatMap((column) =>
  ROWS.map((row) => `${column}${row}`),
);

function cellAddress(column, row) {
  return `${COLUMNS[column]}${row + 1}`;
}

function parseAddress(address) {
  const match = /^([A-Z]+)(\d+)$/i.exec(address);

  if (!match) return null;

  let column = 0;

  for (const character of match[1].toUpperCase()) {
    column = column * 26 + character.charCodeAt(0) - 64;
  }

  return {
    column: column - 1,
    row: Number(match[2]) - 1,
  };
}

function isValidAddress(address) {
  const position = parseAddress(address);

  return (
    position !== null &&
    position.column >= 0 &&
    position.column < COLUMNS.length &&
    position.row >= 0 &&
    position.row < ROWS.length
  );
}

function tokenize(formula) {
  const source = formula.trim().replace(/^=/, "");
  const tokens = [];
  let position = 0;

  while (position < source.length) {
    const remaining = source.slice(position);

    if (/^\s+$/.test(remaining)) break;

    const match = /^\s*(\d+(?:\.\d+)?|[A-Z]+\d+|[A-Z]+|[()+\-*/:,])/i.exec(
      remaining,
    );

    if (!match) {
      throw new Error(`Unexpected token near "${remaining.trim()}".`);
    }

    tokens.push(match[1].toUpperCase());
    position += match[0].length;
  }

  return tokens;
}

function parseFormula(formula) {
  const tokens = tokenize(formula);
  let position = 0;

  const peek = () => tokens[position];
  const consume = () => tokens[position++];

  function parseExpression() {
    let node = parseTerm();

    while (peek() === "+" || peek() === "-") {
      const operator = consume();
      node = {
        type: "binary",
        operator,
        left: node,
        right: parseTerm(),
      };
    }

    return node;
  }

  function parseTerm() {
    let node = parsePrimary();

    while (peek() === "*" || peek() === "/") {
      const operator = consume();
      node = {
        type: "binary",
        operator,
        left: node,
        right: parsePrimary(),
      };
    }

    return node;
  }

  function parsePrimary() {
    const token = peek();

    if (!token) {
      throw new Error("Expected a value.");
    }

    if (token === "-") {
      consume();
      return {
        type: "unary",
        operator: "-",
        value: parsePrimary(),
      };
    }

    if (token === "+") {
      consume();
      return {
        type: "unary",
        operator: "+",
        value: parsePrimary(),
      };
    }

    if (token === "(") {
      consume();
      const node = parseExpression();

      if (consume() !== ")") {
        throw new Error("Missing closing parenthesis.");
      }

      return node;
    }

    if (/^\d+(?:\.\d+)?$/.test(token)) {
      consume();
      return { type: "number", value: Number(token) };
    }

    if (/^[A-Z]+\d+$/.test(token)) {
      consume();
      return { type: "reference", address: token };
    }

    if (/^[A-Z]+$/.test(token)) {
      consume();

      if (token !== "SUM" || consume() !== "(") {
        throw new Error(`Unsupported function "${token}".`);
      }

      const start = peek();

      if (!/^[A-Z]+\d+$/.test(start ?? "")) {
        throw new Error("SUM requires a cell range.");
      }

      consume();

      let end = start;

      if (peek() === ":") {
        consume();
        end = peek();

        if (!/^[A-Z]+\d+$/.test(end ?? "")) {
          throw new Error("Invalid SUM range.");
        }

        consume();
      }

      if (consume() !== ")") {
        throw new Error("SUM range must end with a closing parenthesis.");
      }

      return {
        type: "sum",
        start,
        end,
      };
    }

    throw new Error(`Unexpected token "${token}".`);
  }

  const ast = parseExpression();

  if (position !== tokens.length) {
    throw new Error(`Unexpected token "${peek()}".`);
  }

  return ast;
}

function expandRange(start, end) {
  const first = parseAddress(start);
  const last = parseAddress(end);

  if (!first || !last) return [];

  const minColumn = Math.min(first.column, last.column);
  const maxColumn = Math.max(first.column, last.column);
  const minRow = Math.min(first.row, last.row);
  const maxRow = Math.max(first.row, last.row);

  const addresses = [];

  for (let row = minRow; row <= maxRow; row += 1) {
    for (let column = minColumn; column <= maxColumn; column += 1) {
      addresses.push(`${columnToLetters(column)}${row + 1}`);
    }
  }

  return addresses;
}

function columnToLetters(index) {
  let value = index + 1;
  let result = "";

  while (value > 0) {
    const remainder = (value - 1) % 26;
    result = String.fromCharCode(65 + remainder) + result;
    value = Math.floor((value - 1) / 26);
  }

  return result;
}

function collectDependencies(node) {
  if (!node) return [];

  if (node.type === "reference") {
    return [node.address];
  }

  if (node.type === "sum") {
    return expandRange(node.start, node.end);
  }

  if (node.type === "binary") {
    return [
      ...collectDependencies(node.left),
      ...collectDependencies(node.right),
    ];
  }

  if (node.type === "unary") {
    return collectDependencies(node.value);
  }

  return [];
}

function createError(code, explanation, source = null) {
  return { error: code, explanation, source };
}

function analyzeWorkbook(cells) {
  const formulas = new Map();
  const dependencies = new Map();
  const parseErrors = new Map();

  CELL_IDS.forEach((address) => {
    const raw = String(cells[address] ?? "").trim();

    if (!raw.startsWith("=")) return;

    try {
      const ast = parseFormula(raw);
      const refs = [...new Set(collectDependencies(ast))];

      formulas.set(address, ast);
      dependencies.set(address, refs);
    } catch (error) {
      parseErrors.set(
        address,
        createError("#PARSE!", `${ERROR_MESSAGES["#PARSE!"]} ${error.message}`),
      );
      dependencies.set(address, []);
    }
  });

  const results = new Map();
  const states = new Map();
  const stack = [];

  function evaluateAst(node, currentAddress) {
    if (node.type === "number") {
      return { value: node.value };
    }

    if (node.type === "unary") {
      const result = evaluateAst(node.value, currentAddress);
      if (result.error) return result;

      return {
        value: node.operator === "-" ? -result.value : result.value,
      };
    }

    if (node.type === "reference") {
      return evaluateReference(node.address);
    }

    if (node.type === "sum") {
      const addresses = expandRange(node.start, node.end);
      let total = 0;

      for (const address of addresses) {
        const result = evaluateReference(address);

        if (result.error) return result;

        total += result.value;
      }

      return { value: total };
    }

    if (node.type === "binary") {
      const left = evaluateAst(node.left, currentAddress);
      if (left.error) return left;

      const right = evaluateAst(node.right, currentAddress);
      if (right.error) return right;

      if (node.operator === "+") {
        return { value: left.value + right.value };
      }

      if (node.operator === "-") {
        return { value: left.value - right.value };
      }

      if (node.operator === "*") {
        return { value: left.value * right.value };
      }

      if (node.operator === "/") {
        if (right.value === 0) {
          return createError("#DIV/0!", ERROR_MESSAGES["#DIV/0!"]);
        }

        return { value: left.value / right.value };
      }
    }

    return createError("#PARSE!", ERROR_MESSAGES["#PARSE!"]);
  }

  function evaluateReference(address) {
    if (!isValidAddress(address)) {
      return createError(
        "#REF!",
        `Reference ${address} is outside the A1:F6 workbook.`,
        address,
      );
    }

    const result = evaluateCell(address);

    if (result.error) {
      return createError(
        "#DEPENDENCY!",
        `${address} contains ${result.error}. ${ERROR_MESSAGES["#DEPENDENCY!"]}`,
        address,
      );
    }

    return result;
  }

  function evaluateCell(address) {
    if (results.has(address)) return results.get(address);

    if (states.get(address) === "visiting") {
      const cycleStart = stack.indexOf(address);
      const cycleCells = stack.slice(cycleStart);

      cycleCells.forEach((cycleAddress) => {
        results.set(
          cycleAddress,
          createError(
            "#CYCLE!",
            `Circular dependency detected among: ${cycleCells.join(
              " → ",
            )} → ${address}.`,
          ),
        );
        states.set(cycleAddress, "done");
      });

      return results.get(address);
    }

    states.set(address, "visiting");
    stack.push(address);

    let result;
    const raw = String(cells[address] ?? "").trim();

    if (parseErrors.has(address)) {
      result = parseErrors.get(address);
    } else if (!raw) {
      result = { value: 0 };
    } else if (!raw.startsWith("=")) {
      const numericValue = Number(raw);

      result = Number.isFinite(numericValue)
        ? { value: numericValue }
        : createError("#VALUE!", ERROR_MESSAGES["#VALUE!"]);
    } else {
      result = evaluateAst(formulas.get(address), address);
    }

    stack.pop();

    if (states.get(address) !== "done") {
      results.set(address, result);
      states.set(address, "done");
    }

    return results.get(address);
  }

  CELL_IDS.forEach((address) => evaluateCell(address));

  const formulaCount = formulas.size + parseErrors.size;
  const errorCells = CELL_IDS.filter((address) => results.get(address)?.error);

  const validFormulaCount = [...formulas.keys()].filter(
    (address) => !results.get(address)?.error,
  ).length;

  return {
    results,
    dependencies,
    formulaCount,
    validFormulaCount,
    errorCells,
    parseErrors,
  };
}

function displayResult(result) {
  if (!result) return "";

  if (result.error) return result.error;

  if (Number.isInteger(result.value)) {
    return String(result.value);
  }

  return String(Number(result.value.toFixed(6)));
}

export function App() {
  const [cells, setCells] = useState(INITIAL_CELLS);
  const [selectedCell, setSelectedCell] = useState("C1");

  const analysis = useMemo(() => analyzeWorkbook(cells), [cells]);

  const selectedRaw = cells[selectedCell] ?? "";
  const selectedDependencies = analysis.dependencies.get(selectedCell) ?? [];
  const selectedResult = analysis.results.get(selectedCell);

  const handleCellChange = (address, value) => {
    setCells((current) => ({
      ...current,
      [address]: value,
    }));
  };

  const handleFormulaBarChange = (event) => {
    handleCellChange(selectedCell, event.target.value);
  };

  const formulaErrors = analysis.errorCells.map((address) => ({
    address,
    ...analysis.results.get(address),
  }));

  return (
    <main
      style={{
        maxWidth: 1180,
        margin: "0 auto",
        padding: 24,
        fontFamily: "Arial, sans-serif",
        color: "#172033",
      }}
    >
      <header style={{ marginBottom: 22 }}>
        <h1 style={{ margin: "0 0 8px" }}>Spreadsheet Formula Auditor</h1>
        <p style={{ margin: 0, color: "#64748b" }}>
          Inspect formulas, trace dependencies, and diagnose calculation errors.
        </p>
      </header>

      <section
        style={{
          display: "grid",
          gridTemplateColumns: "minmax(0, 1.6fr) minmax(280px, 1fr)",
          gap: 22,
          alignItems: "start",
        }}
      >
        <div>
          <section
            style={{
              padding: 14,
              border: "1px solid #dbe3ee",
              borderRadius: 10,
              marginBottom: 14,
            }}
          >
            <div
              style={{
                display: "flex",
                gap: 12,
                alignItems: "center",
                marginBottom: 10,
              }}
            >
              <strong data-testid="selected-cell">{selectedCell}</strong>
              <label htmlFor="formula-bar" style={{ color: "#64748b" }}>
                Formula / value
              </label>
            </div>

            <input
              id="formula-bar"
              data-testid="formula-bar"
              aria-label="Selected cell formula"
              value={selectedRaw}
              onChange={handleFormulaBarChange}
              style={{
                width: "100%",
                boxSizing: "border-box",
                padding: 10,
                border: "1px solid #cbd5e1",
                borderRadius: 6,
                fontFamily: "monospace",
              }}
            />
          </section>

          <section
            data-testid="spreadsheet-grid"
            aria-label="Spreadsheet grid"
            style={{
              overflowX: "auto",
              border: "1px solid #dbe3ee",
              borderRadius: 10,
            }}
          >
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                tableLayout: "fixed",
              }}
            >
              <thead>
                <tr>
                  <th style={headerCellStyle}> </th>
                  {COLUMNS.map((column) => (
                    <th key={column} style={headerCellStyle}>
                      {column}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {ROWS.map((row) => (
                  <tr key={row}>
                    <th style={headerCellStyle}>{row}</th>

                    {COLUMNS.map((column) => {
                      const address = `${column}${row}`;
                      const result = analysis.results.get(address);
                      const isSelected = selectedCell === address;

                      return (
                        <td
                          key={address}
                          style={{
                            ...gridCellStyle,
                            background: isSelected ? "#eff6ff" : "#ffffff",
                            border: isSelected
                              ? "2px solid #2563eb"
                              : "1px solid #dbe3ee",
                          }}
                        >
                          <input
                            data-testid={`cell-${address}`}
                            aria-label={address}
                            value={cells[address] ?? ""}
                            onFocus={() => setSelectedCell(address)}
                            onChange={(event) =>
                              handleCellChange(address, event.target.value)
                            }
                            style={{
                              width: "100%",
                              minWidth: 0,
                              boxSizing: "border-box",
                              padding: "9px 6px",
                              border: 0,
                              outline: 0,
                              background: "transparent",
                              fontFamily: "monospace",
                              fontSize: 13,
                              color: result?.error ? "#b91c1c" : "#172033",
                            }}
                          />

                          {result?.error && (
                            <span
                              data-testid="cell-error"
                              title={result.explanation}
                              style={{
                                display: "block",
                                padding: "0 6px 5px",
                                color: "#b91c1c",
                                fontSize: 11,
                                fontWeight: 700,
                              }}
                            >
                              {result.error}
                            </span>
                          )}

                          {!result?.error &&
                            String(cells[address] ?? "")
                              .trim()
                              .startsWith("=") && (
                              <span
                                style={{
                                  display: "block",
                                  padding: "0 6px 5px",
                                  color: "#166534",
                                  fontSize: 11,
                                }}
                              >
                                = {displayResult(result)}
                              </span>
                            )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <p style={{ color: "#64748b", fontSize: 12, marginTop: 10 }}>
            Edit any cell. Formulas start with =. Supported functions:
            SUM(range).
          </p>
        </div>

        <aside
          data-testid="formula-auditor"
          style={{
            display: "grid",
            gap: 14,
          }}
        >
          <section style={panelStyle}>
            <h2 style={panelHeadingStyle}>Audit summary</h2>

            <div data-testid="audit-summary">
              <SummaryRow label="Formulas" value={analysis.formulaCount} />
              <SummaryRow
                label="Valid formulas"
                value={analysis.validFormulaCount}
              />
              <SummaryRow
                label="Cells with errors"
                value={analysis.errorCells.length}
              />
            </div>

            <div
              style={{
                marginTop: 12,
                padding: 10,
                borderRadius: 7,
                background:
                  analysis.errorCells.length > 0 ? "#fef2f2" : "#f0fdf4",
                color: analysis.errorCells.length > 0 ? "#991b1b" : "#166534",
                fontSize: 13,
                fontWeight: 700,
              }}
            >
              {analysis.errorCells.length > 0
                ? `${analysis.errorCells.length} cell(s) need attention`
                : "No calculation errors detected"}
            </div>
          </section>

          <section style={panelStyle}>
            <h2 style={panelHeadingStyle}>Selected cell analysis</h2>

            <p style={{ margin: "0 0 8px", fontSize: 13 }}>
              <strong>{selectedCell}</strong>
              {" · "}
              {selectedResult?.error
                ? selectedResult.error
                : `Value: ${displayResult(selectedResult)}`}
            </p>

            <strong style={{ fontSize: 13 }}>Direct dependencies</strong>

            <div
              data-testid="dependency-list"
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: 6,
                marginTop: 8,
              }}
            >
              {selectedDependencies.length > 0 ? (
                selectedDependencies.map((dependency) => (
                  <button
                    key={dependency}
                    type="button"
                    onClick={() => {
                      if (isValidAddress(dependency)) {
                        setSelectedCell(dependency);
                      }
                    }}
                    style={{
                      padding: "5px 9px",
                      border: "1px solid #cbd5e1",
                      borderRadius: 6,
                      background: "#f8fafc",
                      cursor: isValidAddress(dependency)
                        ? "pointer"
                        : "default",
                      color: isValidAddress(dependency) ? "#245b82" : "#b91c1c",
                    }}
                  >
                    {dependency}
                  </button>
                ))
              ) : (
                <span style={{ color: "#64748b", fontSize: 13 }}>
                  No direct dependencies
                </span>
              )}
            </div>
          </section>

          <section style={panelStyle}>
            <h2 style={panelHeadingStyle}>Error report</h2>

            <div data-testid="error-report" aria-live="polite">
              {formulaErrors.length === 0 ? (
                <p style={{ margin: 0, color: "#166534", fontSize: 13 }}>
                  No errors found in this workbook.
                </p>
              ) : (
                <div style={{ display: "grid", gap: 12 }}>
                  {formulaErrors.map((item) => (
                    <button
                      key={item.address}
                      type="button"
                      onClick={() => setSelectedCell(item.address)}
                      style={{
                        textAlign: "left",
                        padding: 10,
                        border: "1px solid #fecaca",
                        borderRadius: 7,
                        background: "#fff7f7",
                        cursor: "pointer",
                      }}
                    >
                      <strong style={{ color: "#991b1b" }}>
                        {item.address} · {item.error}
                      </strong>
                      <span
                        style={{
                          display: "block",
                          marginTop: 5,
                          color: "#7f1d1d",
                          fontSize: 12,
                          lineHeight: 1.45,
                        }}
                      >
                        {item.explanation}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </section>
        </aside>
      </section>
    </main>
  );
}

function SummaryRow({ label, value }) {
  return (
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        padding: "6px 0",
        borderBottom: "1px solid #edf1f5",
        fontSize: 13,
      }}
    >
      <span style={{ color: "#64748b" }}>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

const panelStyle = {
  padding: 14,
  border: "1px solid #dbe3ee",
  borderRadius: 10,
  background: "#ffffff",
};

const panelHeadingStyle = {
  margin: "0 0 12px",
  fontSize: 16,
};

const headerCellStyle = {
  padding: 9,
  background: "#f1f5f9",
  border: "1px solid #dbe3ee",
  color: "#475569",
  fontSize: 12,
};

const gridCellStyle = {
  padding: 0,
  verticalAlign: "top",
};
