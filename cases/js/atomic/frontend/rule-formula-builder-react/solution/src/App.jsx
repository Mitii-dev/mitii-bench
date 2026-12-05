import { useMemo, useRef, useState } from "react";

const FIELD_TYPES = {
  amount: "number",
  customerType: "string",
  active: "boolean",
};

const OPERATORS = {
  number: [
    "equals",
    "not-equals",
    "greater-than",
    "less-than",
    "greater-than-or-equal",
    "less-than-or-equal",
  ],
  string: ["equals", "not-equals", "contains"],
  boolean: ["equals", "not-equals"],
};

const initialConfig = {
  name: "Discount eligibility",
  formula: "amount * 0.1",
  root: {
    id: "group-1",
    type: "group",
    operator: "AND",
    children: [
      {
        id: "condition-1",
        type: "condition",
        field: "amount",
        operator: "greater-than",
        value: "100",
      },
      {
        id: "condition-2",
        type: "condition",
        field: "customerType",
        operator: "equals",
        value: "business",
      },
    ],
  },
};

const initialSample = {
  amount: "150",
  customerType: "business",
  active: true,
};

const styles = {
  page: {
    minHeight: "100vh",
    padding: 24,
    background: "#f1f5f9",
    color: "#172033",
    fontFamily: "Arial, sans-serif",
  },
  panel: {
    background: "#fff",
    border: "1px solid #e2e8f0",
    borderRadius: 10,
    padding: 16,
    display: "grid",
    gap: 12,
  },
  input: {
    padding: "9px 10px",
    border: "1px solid #cbd5e1",
    borderRadius: 7,
    background: "#fff",
    color: "#172033",
    fontSize: 13,
    minWidth: 0,
  },
  button: {
    border: 0,
    borderRadius: 7,
    padding: "9px 12px",
    cursor: "pointer",
    fontSize: 12,
    fontWeight: 700,
  },
};

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function createCondition(id) {
  return {
    id,
    type: "condition",
    field: "amount",
    operator: "greater-than",
    value: "0",
  };
}

function createGroup(id) {
  return {
    id,
    type: "group",
    operator: "AND",
    children: [createCondition(`${id}-condition-1`)],
  };
}

function tokenizeFormula(source) {
  const tokens = [];
  let position = 0;

  while (position < source.length) {
    if (/\s/.test(source[position])) {
      position += 1;
      continue;
    }

    const remaining = source.slice(position);
    const match = remaining.match(
      /^(?:\d+(?:\.\d*)?|\.\d+)|^[A-Za-z_][A-Za-z0-9_]*|^[()+*/-]/,
    );

    if (!match) {
      throw new Error(`Unexpected character "${source[position]}".`);
    }

    tokens.push(match[0]);
    position += match[0].length;
  }

  return tokens;
}

function evaluateFormula(source, data) {
  if (!source.trim()) throw new Error("Formula is required.");

  const tokens = tokenizeFormula(source);
  let position = 0;

  function peek() {
    return tokens[position];
  }

  function consume(expected) {
    const token = tokens[position];

    if (expected && token !== expected) {
      throw new Error(`Expected "${expected}".`);
    }

    if (token === undefined) {
      throw new Error("Unexpected end of formula.");
    }

    position += 1;
    return token;
  }

  function expression() {
    let result = term();

    while (peek() === "+" || peek() === "-") {
      const operator = consume();
      const right = term();
      result = operator === "+" ? result + right : result - right;
    }

    return result;
  }

  function term() {
    let result = factor();

    while (peek() === "*" || peek() === "/") {
      const operator = consume();
      const right = factor();

      if (operator === "/" && right === 0) {
        throw new Error("Division by zero is not allowed.");
      }

      result = operator === "*" ? result * right : result / right;
    }

    return result;
  }

  function factor() {
    if (peek() === "+") {
      consume("+");
      return factor();
    }

    if (peek() === "-") {
      consume("-");
      return -factor();
    }

    if (peek() === "(") {
      consume("(");
      const result = expression();
      consume(")");
      return result;
    }

    const token = consume();

    if (/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(token)) {
      return Number(token);
    }

    if (/^[A-Za-z_][A-Za-z0-9_]*$/.test(token)) {
      if (!(token in data)) {
        throw new Error(`Unknown formula field "${token}".`);
      }

      const value = Number(data[token]);

      if (!Number.isFinite(value)) {
        throw new Error(`Field "${token}" must contain a valid number.`);
      }

      return value;
    }

    throw new Error(`Unexpected token "${token}".`);
  }

  const result = expression();

  if (position !== tokens.length) {
    throw new Error(`Unexpected token "${peek()}".`);
  }

  if (!Number.isFinite(result)) {
    throw new Error("Formula result must be a finite number.");
  }

  return result;
}

function validateTree(root) {
  const errors = [];

  function visit(node, location) {
    if (!node || typeof node !== "object") {
      errors.push(`${location}: invalid rule node.`);
      return;
    }

    if (node.type === "group") {
      if (!["AND", "OR"].includes(node.operator)) {
        errors.push(`${location}: select AND or OR.`);
      }

      if (!Array.isArray(node.children) || node.children.length === 0) {
        errors.push(
          `${location}: group must contain at least one condition or group.`,
        );
        return;
      }

      node.children.forEach((child, index) =>
        visit(child, `${location}, item ${index + 1}`),
      );

      return;
    }

    if (node.type !== "condition") {
      errors.push(`${location}: unsupported rule node type.`);
      return;
    }

    const type = FIELD_TYPES[node.field];

    if (!type) {
      errors.push(`${location}: select a valid field.`);
      return;
    }

    if (!OPERATORS[type].includes(node.operator)) {
      errors.push(`${location}: operator is incompatible with ${node.field}.`);
    }

    if (node.value === "" || node.value === undefined || node.value === null) {
      errors.push(`${location}: condition value is required.`);
    }

    if (type === "number" && !Number.isFinite(Number(node.value))) {
      errors.push(`${location}: enter a valid numeric value.`);
    }

    if (type === "boolean" && !["true", "false"].includes(String(node.value))) {
      errors.push(`${location}: enter true or false.`);
    }
  }

  if (!root || root.type !== "group") {
    errors.push("The rule must have a root condition group.");
  } else {
    visit(root, "Root group");
  }

  return errors;
}

function compareCondition(condition, data) {
  const type = FIELD_TYPES[condition.field];
  const left = data[condition.field];
  let right = condition.value;

  if (type === "number") {
    right = Number(right);
  } else if (type === "boolean") {
    right = String(right) === "true";
  }

  switch (condition.operator) {
    case "equals":
      return left === right;
    case "not-equals":
      return left !== right;
    case "greater-than":
      return left > right;
    case "less-than":
      return left < right;
    case "greater-than-or-equal":
      return left >= right;
    case "less-than-or-equal":
      return left <= right;
    case "contains":
      return String(left).toLowerCase().includes(String(right).toLowerCase());
    default:
      throw new Error("Unsupported condition operator.");
  }
}

function evaluateTree(node, data) {
  if (node.type === "condition") {
    return compareCondition(node, data);
  }

  const results = node.children.map((child) => evaluateTree(child, data));

  return node.operator === "AND"
    ? results.every(Boolean)
    : results.some(Boolean);
}

function updateNode(node, id, updater) {
  if (node.id === id) return updater(node);

  if (node.type !== "group") return node;

  return {
    ...node,
    children: node.children.map((child) => updateNode(child, id, updater)),
  };
}

function removeNode(node, id) {
  if (node.type !== "group") return node;

  return {
    ...node,
    children: node.children
      .filter((child) => child.id !== id)
      .map((child) => removeNode(child, id)),
  };
}

function validateImportedConfig(config) {
  if (!config || typeof config !== "object" || Array.isArray(config)) {
    throw new Error("Configuration must be a JSON object.");
  }

  if (typeof config.name !== "string" || !config.name.trim()) {
    throw new Error("Configuration name is required.");
  }

  if (typeof config.formula !== "string") {
    throw new Error("Formula must be a string.");
  }

  evaluateFormula(config.formula, {
    amount: 0,
    customerType: "",
    active: false,
  });

  const errors = validateTree(config.root);

  if (errors.length) {
    throw new Error(errors.join(" "));
  }

  return {
    name: config.name,
    formula: config.formula,
    root: clone(config.root),
  };
}

function App() {
  const [config, setConfig] = useState(() => clone(initialConfig));
  const [sample, setSample] = useState(initialSample);
  const [validationErrors, setValidationErrors] = useState([]);
  const [formulaError, setFormulaError] = useState("");
  const [importError, setImportError] = useState("");
  const [importText, setImportText] = useState("");
  const [exportText, setExportText] = useState("");
  const [preview, setPreview] = useState(null);
  const nextId = useRef(3);

  const formulaResult = useMemo(() => {
    try {
      const numericData = {
        amount: Number(sample.amount),
        customerType: sample.customerType,
        active: sample.active,
      };

      return {
        value: evaluateFormula(config.formula, numericData),
        error: "",
      };
    } catch (error) {
      return { value: null, error: error.message };
    }
  }, [config.formula, sample]);

  function updateConfig(key, value) {
    setConfig((current) => ({ ...current, [key]: value }));
    setPreview(null);
  }

  function addCondition() {
    const id = `condition-${nextId.current++}`;

    setConfig((current) => ({
      ...current,
      root: {
        ...current.root,
        children: [...current.root.children, createCondition(id)],
      },
    }));

    setPreview(null);
  }

  function addGroup() {
    const id = `group-${nextId.current++}`;

    setConfig((current) => ({
      ...current,
      root: {
        ...current.root,
        children: [...current.root.children, createGroup(id)],
      },
    }));

    setPreview(null);
  }

  function addChild(parentId, kind) {
    const id = `${kind}-${nextId.current++}`;
    const child = kind === "group" ? createGroup(id) : createCondition(id);

    setConfig((current) => ({
      ...current,
      root: updateNode(current.root, parentId, (node) => ({
        ...node,
        children: [...node.children, child],
      })),
    }));

    setPreview(null);
  }
  function changeNode(id, updates) {
    setConfig((current) => ({
      ...current,
      root: updateNode(current.root, id, (node) => ({
        ...node,
        ...updates,
      })),
    }));

    setPreview(null);
  }

  function deleteNode(id) {
    setConfig((current) => ({
      ...current,
      root: removeNode(current.root, id),
    }));

    setPreview(null);
  }

  function validateConfiguration() {
    const errors = validateTree(config.root);

    if (!config.name.trim()) errors.push("Configuration name is required.");

    try {
      evaluateFormula(config.formula, {
        amount: Number(sample.amount),
        customerType: sample.customerType,
        active: sample.active,
      });
    } catch (error) {
      errors.push(`Formula: ${error.message}`);
    }

    setValidationErrors(errors);
    setFormulaError(formulaResult.error);
    return errors;
  }

  function runPreview() {
    const errors = validateConfiguration();

    if (errors.length) {
      setPreview(null);
      return;
    }

    try {
      const data = {
        amount: Number(sample.amount),
        customerType: sample.customerType,
        active: sample.active,
      };

      setPreview({
        matched: evaluateTree(config.root, data),
        formulaResult: evaluateFormula(config.formula, data),
        data,
      });
    } catch (error) {
      setValidationErrors([error.message]);
      setPreview(null);
    }
  }

  function exportConfiguration() {
    setExportText(JSON.stringify(config, null, 2));
    setImportError("");
  }

  function importConfiguration() {
    try {
      const parsed = JSON.parse(importText);
      const validated = validateImportedConfig(parsed);

      setConfig(validated);
      setValidationErrors([]);
      setFormulaError("");
      setImportError("");
      setPreview(null);
      setExportText("");
      setNotice("Configuration imported successfully.");
    } catch (error) {
      setImportError(error.message);
    }
  }

  const [notice, setNotice] = useState("");

  function renderNode(node, depth = 0) {
    if (node.type === "group") {
      return (
        <div
          key={node.id}
          data-testid={`condition-group-${node.id}`}
          style={{
            border: "1px solid #cbd5e1",
            borderRadius: 9,
            padding: 12,
            marginLeft: depth ? 18 : 0,
            display: "grid",
            gap: 10,
            background: depth ? "#f8fafc" : "#fff",
          }}
        >
          <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
            <strong style={{ fontSize: 13 }}>
              {depth === 0 ? "Root group" : "Nested group"}
            </strong>

            <select
              aria-label={`${depth === 0 ? "Root" : "Nested"} group operator`}
              data-testid={
                depth === 0 ? "root-operator" : `group-operator-${node.id}`
              }
              value={node.operator}
              onChange={(event) =>
                changeNode(node.id, { operator: event.target.value })
              }
              style={styles.input}
            >
              <option value="AND">AND</option>
              <option value="OR">OR</option>
            </select>

            {depth > 0 && (
              <button
                onClick={() => deleteNode(node.id)}
                style={{
                  ...styles.button,
                  background: "#fee2e2",
                  color: "#991b1b",
                }}
              >
                Remove group
              </button>
            )}
          </div>

          {node.children.map((child) => renderNode(child, depth + 1))}
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button
              onClick={() => addChild(node.id, "condition")}
              style={{
                ...styles.button,
                background: "#dbeafe",
                color: "#1d4ed8",
              }}
            >
              + Add condition to group
            </button>
            <button
              onClick={() => addChild(node.id, "group")}
              style={{
                ...styles.button,
                background: "#ede9fe",
                color: "#5b21b6",
              }}
            >
              + Add nested group
            </button>
          </div>
        </div>
      );
    }

    const type = FIELD_TYPES[node.field];

    return (
      <div
        key={node.id}
        style={{
          display: "grid",
          gridTemplateColumns:
            "minmax(110px, 1fr) minmax(130px, 1fr) minmax(100px, 1fr) auto",
          gap: 8,
          alignItems: "center",
          marginLeft: depth ? 18 : 0,
        }}
      >
        <select
          aria-label="Condition field"
          data-testid={`condition-field-${node.id}`}
          value={node.field}
          onChange={(event) => {
            const field = event.target.value;
            changeNode(node.id, {
              field,
              operator: OPERATORS[FIELD_TYPES[field]][0],
              value:
                field === "amount" ? "0" : field === "active" ? "true" : "",
            });
          }}
          style={styles.input}
        >
          <option value="amount">Amount (number)</option>
          <option value="customerType">Customer type (string)</option>
          <option value="active">Active (boolean)</option>
        </select>

        <select
          aria-label="Condition operator"
          data-testid={`condition-operator-${node.id}`}
          value={node.operator}
          onChange={(event) =>
            changeNode(node.id, { operator: event.target.value })
          }
          style={styles.input}
        >
          {OPERATORS[type].map((operator) => (
            <option key={operator} value={operator}>
              {operator}
            </option>
          ))}
        </select>

        {type === "boolean" ? (
          <select
            aria-label="Condition value"
            data-testid={`condition-value-${node.id}`}
            value={node.value}
            onChange={(event) =>
              changeNode(node.id, { value: event.target.value })
            }
            style={styles.input}
          >
            <option value="true">True</option>
            <option value="false">False</option>
          </select>
        ) : (
          <input
            aria-label="Condition value"
            data-testid={`condition-value-${node.id}`}
            type={type === "number" ? "number" : "text"}
            value={node.value}
            onChange={(event) =>
              changeNode(node.id, { value: event.target.value })
            }
            style={styles.input}
          />
        )}

        <button
          data-testid={`remove-condition-${node.id}`}
          onClick={() => deleteNode(node.id)}
          style={{ ...styles.button, background: "#fee2e2", color: "#991b1b" }}
        >
          Remove
        </button>
      </div>
    );
  }

  return (
    <main data-testid="rule-formula-builder" style={styles.page}>
      <div
        style={{ maxWidth: 1100, margin: "0 auto", display: "grid", gap: 16 }}
      >
        <header>
          <div style={{ color: "#64748b", fontSize: 12, fontWeight: 700 }}>
            BUSINESS LOGIC / CONFIGURATION
          </div>
          <h1 style={{ margin: "7px 0", fontSize: 28 }}>
            Rule and Formula Builder
          </h1>
          <p style={{ margin: 0, color: "#64748b", fontSize: 14 }}>
            Define business conditions, calculate formulas, and test
            configurations.
          </p>
        </header>

        {notice && (
          <div
            role="status"
            style={{
              padding: 11,
              background: "#ecfdf5",
              color: "#047857",
              borderRadius: 8,
            }}
          >
            {notice}
          </div>
        )}

        <section style={styles.panel}>
          <h2 style={{ margin: 0, fontSize: 18 }}>Configuration</h2>
          <label style={{ display: "grid", gap: 6, fontSize: 13 }}>
            Configuration name
            <input
              data-testid="rule-name"
              value={config.name}
              onChange={(event) => updateConfig("name", event.target.value)}
              style={styles.input}
            />
          </label>
        </section>

        <section data-testid="condition-tree" style={styles.panel}>
          <div>
            <h2 style={{ margin: 0, fontSize: 18 }}>Condition builder</h2>
            <p style={{ margin: "5px 0 0", color: "#64748b", fontSize: 12 }}>
              Combine typed conditions using nested AND and OR groups.
            </p>
          </div>

          {renderNode(config.root)}

          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button
              data-testid="add-condition"
              onClick={addCondition}
              style={{
                ...styles.button,
                background: "#dbeafe",
                color: "#1d4ed8",
              }}
            >
              + Add condition
            </button>
            <button
              data-testid="add-group"
              onClick={addGroup}
              style={{
                ...styles.button,
                background: "#ede9fe",
                color: "#5b21b6",
              }}
            >
              + Add nested group
            </button>
          </div>
        </section>

        <section style={styles.panel}>
          <h2 style={{ margin: 0, fontSize: 18 }}>Formula builder</h2>
          <label style={{ display: "grid", gap: 6, fontSize: 13 }}>
            Formula
            <input
              data-testid="formula-input"
              value={config.formula}
              onChange={(event) => {
                updateConfig("formula", event.target.value);
                setFormulaError("");
              }}
              style={styles.input}
              placeholder="amount * 0.1"
            />
          </label>

          <div style={{ fontSize: 12, color: "#64748b" }}>
            Available fields: amount. Use arithmetic operators and parentheses.
          </div>

          {formulaResult.error && (
            <div
              data-testid="formula-error"
              role="alert"
              style={{ color: "#b91c1c", fontSize: 13 }}
            >
              {formulaResult.error}
            </div>
          )}

          {!formulaResult.error && (
            <div style={{ color: "#047857", fontSize: 13 }}>
              Current formula result: {formulaResult.value}
            </div>
          )}
        </section>

        <section style={styles.panel}>
          <h2 style={{ margin: 0, fontSize: 18 }}>Sample data</h2>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
              gap: 12,
            }}
          >
            <label style={{ display: "grid", gap: 6, fontSize: 13 }}>
              Amount
              <input
                data-testid="sample-amount"
                type="number"
                value={sample.amount}
                onChange={(event) =>
                  setSample((current) => ({
                    ...current,
                    amount: event.target.value,
                  }))
                }
                style={styles.input}
              />
            </label>

            <label style={{ display: "grid", gap: 6, fontSize: 13 }}>
              Customer type
              <select
                data-testid="sample-customer-type"
                value={sample.customerType}
                onChange={(event) =>
                  setSample((current) => ({
                    ...current,
                    customerType: event.target.value,
                  }))
                }
                style={styles.input}
              >
                <option value="business">Business</option>
                <option value="individual">Individual</option>
                <option value="enterprise">Enterprise</option>
              </select>
            </label>

            <label
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                fontSize: 13,
              }}
            >
              <input
                data-testid="sample-active"
                type="checkbox"
                checked={sample.active}
                onChange={(event) =>
                  setSample((current) => ({
                    ...current,
                    active: event.target.checked,
                  }))
                }
              />
              Active customer
            </label>
          </div>
        </section>

        <section style={styles.panel}>
          <div
            style={{
              display: "flex",
              gap: 10,
              alignItems: "center",
              flexWrap: "wrap",
            }}
          >
            <button
              data-testid="validate-rule"
              onClick={validateConfiguration}
              style={{ ...styles.button, background: "#172554", color: "#fff" }}
            >
              Validate configuration
            </button>
            <button
              data-testid="preview-rule"
              onClick={runPreview}
              style={{ ...styles.button, background: "#2563eb", color: "#fff" }}
            >
              Preview rule
            </button>
          </div>

          <div data-testid="validation-errors" aria-live="polite">
            {validationErrors.length > 0 ? (
              <ul
                style={{
                  margin: 0,
                  paddingLeft: 20,
                  color: "#b91c1c",
                  fontSize: 13,
                }}
              >
                {validationErrors.map((error, index) => (
                  <li key={`${index}-${error}`}>{error}</li>
                ))}
              </ul>
            ) : (
              <span style={{ color: "#047857", fontSize: 13 }}>
                No validation errors.
              </span>
            )}
          </div>

          {preview && (
            <div
              data-testid="preview-result"
              role="status"
              style={{
                borderRadius: 8,
                padding: 14,
                background: preview.matched ? "#ecfdf5" : "#fff7ed",
                color: preview.matched ? "#047857" : "#9a3412",
                display: "grid",
                gap: 6,
                fontSize: 13,
              }}
            >
              <strong>
                {preview.matched ? "Rule matched" : "Rule did not match"}
              </strong>
              <span>Formula result: {preview.formulaResult}</span>
              <span>Sample amount: {preview.data.amount}</span>
            </div>
          )}
        </section>

        <section style={styles.panel}>
          <h2 style={{ margin: 0, fontSize: 18 }}>
            Configuration import / export
          </h2>

          <button
            data-testid="export-config"
            onClick={exportConfiguration}
            style={{
              ...styles.button,
              background: "#dbeafe",
              color: "#1d4ed8",
              width: "fit-content",
            }}
          >
            Export configuration JSON
          </button>

          <textarea
            data-testid="export-json"
            aria-label="Exported configuration JSON"
            readOnly
            value={exportText}
            rows={8}
            style={{ ...styles.input, width: "100%", fontFamily: "monospace" }}
          />

          <label style={{ display: "grid", gap: 6, fontSize: 13 }}>
            Import configuration JSON
            <textarea
              data-testid="import-json"
              value={importText}
              onChange={(event) => setImportText(event.target.value)}
              rows={7}
              placeholder='{"name":"My rule","formula":"amount * 0.1","root":{...}}'
              style={{
                ...styles.input,
                width: "100%",
                fontFamily: "monospace",
              }}
            />
          </label>

          <button
            data-testid="import-config"
            onClick={importConfiguration}
            style={{
              ...styles.button,
              background: "#ede9fe",
              color: "#5b21b6",
              width: "fit-content",
            }}
          >
            Import configuration
          </button>

          {importError && (
            <div
              data-testid="import-error"
              role="alert"
              style={{ color: "#b91c1c", fontSize: 13 }}
            >
              {importError}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

export { App };
