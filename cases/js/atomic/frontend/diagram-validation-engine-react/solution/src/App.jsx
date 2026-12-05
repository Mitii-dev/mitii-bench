import { useMemo, useState } from "react";

const NODE_TYPES = ["Start", "Service", "Database", "Worker"];

const INITIAL_NODES = [
  { id: "start", label: "Start", type: "Start" },
  { id: "api", label: "API", type: "Service" },
  { id: "database", label: "Database", type: "Database" },
  { id: "worker", label: "Worker", type: "Worker" },
];

const INITIAL_EDGES = [
  { id: "edge-1", source: "start", target: "api" },
  { id: "edge-2", source: "api", target: "database" },
];

const INITIAL_RULES = {
  requireStartApi: true,
  requireApiDatabase: true,
  allowedTypes: ["Start", "Service", "Database"],
  detectCycles: true,
};

function hasConnection(edges, source, target) {
  return edges.some((edge) => edge.source === source && edge.target === target);
}

function findCycle(nodes, edges) {
  const adjacency = new Map(nodes.map((node) => [node.id, []]));

  edges.forEach((edge) => {
    if (adjacency.has(edge.source) && adjacency.has(edge.target)) {
      adjacency.get(edge.source).push(edge.target);
    }
  });

  const visited = new Set();
  const active = new Set();

  function visit(nodeId) {
    if (active.has(nodeId)) return true;
    if (visited.has(nodeId)) return false;

    visited.add(nodeId);
    active.add(nodeId);

    for (const neighbor of adjacency.get(nodeId) || []) {
      if (visit(neighbor)) return true;
    }

    active.delete(nodeId);
    return false;
  }

  return nodes.some((node) => visit(node.id));
}

function validateGraph(nodes, edges, rules) {
  const findings = [];

  if (rules.requireStartApi) {
    if (
      !nodes.some((node) => node.id === "start") ||
      !nodes.some((node) => node.id === "api") ||
      !hasConnection(edges, "start", "api")
    ) {
      findings.push({
        id: "required-start-api",
        rule: "Required connection",
        message: "Required connection Start → API is missing.",
      });
    }
  }

  if (rules.requireApiDatabase) {
    if (
      !nodes.some((node) => node.id === "api") ||
      !nodes.some((node) => node.id === "database") ||
      !hasConnection(edges, "api", "database")
    ) {
      findings.push({
        id: "required-api-database",
        rule: "Required connection",
        message: "Required connection API → Database is missing.",
      });
    }
  }

  nodes.forEach((node) => {
    if (!rules.allowedTypes.includes(node.type)) {
      findings.push({
        id: `invalid-type-${node.id}`,
        rule: "Allowed node types",
        message: `${node.label} uses disallowed node type "${node.type}".`,
      });
    }
  });

  if (rules.detectCycles && findCycle(nodes, edges)) {
    findings.push({
      id: "cycle-detected",
      rule: "Cycle detection",
      message: "The diagram contains a directed cycle.",
    });
  }

  return findings;
}

export function App() {
  const [nodes, setNodes] = useState(INITIAL_NODES);
  const [edges, setEdges] = useState(INITIAL_EDGES);
  const [rules, setRules] = useState(INITIAL_RULES);
  const [nodeLabel, setNodeLabel] = useState("");
  const [nodeType, setNodeType] = useState("Service");
  const [source, setSource] = useState("start");
  const [target, setTarget] = useState("api");
  const [formError, setFormError] = useState("");
  const [validation, setValidation] = useState(null);
  const [nextNodeId, setNextNodeId] = useState(1);
  const [nextEdgeId, setNextEdgeId] = useState(3);

  const nodeNames = useMemo(
    () => new Map(nodes.map((node) => [node.id, node.label])),
    [nodes],
  );

  function updateRules(update) {
    setRules((current) => ({ ...current, ...update }));
    setValidation(null);
  }

  function addNode(event) {
    event.preventDefault();
    const label = nodeLabel.trim();

    if (!label) {
      setFormError("Enter a node label.");
      return;
    }

    if (
      nodes.some((node) => node.label.toLowerCase() === label.toLowerCase())
    ) {
      setFormError("A node with this label already exists.");
      return;
    }

    const id = `node-${nextNodeId}`;
    setNodes((current) => [...current, { id, label, type: nodeType }]);
    setNextNodeId((current) => current + 1);
    setNodeLabel("");
    setFormError("");
    setValidation(null);
  }

  function addConnection(event) {
    event.preventDefault();

    if (
      !nodes.some((node) => node.id === source) ||
      !nodes.some((node) => node.id === target)
    ) {
      setFormError("Select valid source and target nodes.");
      return;
    }

    if (hasConnection(edges, source, target)) {
      setFormError("This connection already exists.");
      return;
    }

    setEdges((current) => [
      ...current,
      { id: `edge-${nextEdgeId}`, source, target },
    ]);
    setNextEdgeId((current) => current + 1);
    setFormError("");
    setValidation(null);
  }

  function removeConnection(edgeId) {
    setEdges((current) => current.filter((edge) => edge.id !== edgeId));
    setValidation(null);
  }

  function runValidation() {
    setValidation(validateGraph(nodes, edges, rules));
    setFormError("");
  }

  return (
    <main
      data-testid="diagram-validator"
      style={{
        maxWidth: 1100,
        margin: "0 auto",
        padding: 24,
        color: "#182230",
        fontFamily: "Arial, sans-serif",
      }}
    >
      <header style={{ marginBottom: 24 }}>
        <p style={{ color: "#667085", margin: "0 0 6px" }}>
          GRAPH QUALITY CONTROL
        </p>
        <h1 style={{ margin: 0 }}>Diagram Rule Validator</h1>
        <p style={{ color: "#667085" }}>
          Check diagram structure against connection, type, and cycle rules.
        </p>
      </header>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
          gap: 18,
        }}
      >
        <section style={panelStyle}>
          <h2>Nodes ({nodes.length})</h2>
          <div data-testid="node-list" style={{ display: "grid", gap: 8 }}>
            {nodes.map((node) => (
              <div key={node.id} style={itemStyle}>
                <strong>{node.label}</strong>
                <span style={mutedStyle}>{node.type}</span>
              </div>
            ))}
          </div>

          <form
            data-testid="add-node-form"
            onSubmit={addNode}
            style={{ display: "grid", gap: 8, marginTop: 16 }}
          >
            <label>
              Node label
              <input
                data-testid="node-label-input"
                value={nodeLabel}
                onChange={(event) => setNodeLabel(event.target.value)}
                placeholder="Enter node label"
                style={inputStyle}
              />
            </label>
            <label>
              Node type
              <select
                data-testid="node-type-select"
                value={nodeType}
                onChange={(event) => setNodeType(event.target.value)}
                style={inputStyle}
              >
                {NODE_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </label>
            <button type="submit" style={primaryButtonStyle}>
              Add node
            </button>
          </form>
        </section>

        <section style={panelStyle}>
          <h2>Connections ({edges.length})</h2>
          <div
            data-testid="connection-list"
            style={{ display: "grid", gap: 8 }}
          >
            {edges.length === 0 && (
              <p style={mutedStyle}>No connections yet.</p>
            )}
            {edges.map((edge) => (
              <div key={edge.id} style={itemStyle}>
                <span>
                  {nodeNames.get(edge.source) || "Unknown"} →{" "}
                  {nodeNames.get(edge.target) || "Unknown"}
                </span>
                <button
                  type="button"
                  aria-label={`Remove connection ${nodeNames.get(edge.source)} to ${nodeNames.get(edge.target)}`}
                  onClick={() => removeConnection(edge.id)}
                  style={smallButtonStyle}
                >
                  Remove
                </button>
              </div>
            ))}
          </div>

          <form
            data-testid="add-connection-form"
            onSubmit={addConnection}
            style={{ display: "grid", gap: 8, marginTop: 16 }}
          >
            <label>
              Source
              <select
                data-testid="connection-source-select"
                value={source}
                onChange={(event) => setSource(event.target.value)}
                style={inputStyle}
              >
                {nodes.map((node) => (
                  <option key={node.id} value={node.id}>
                    {node.label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Target
              <select
                data-testid="connection-target-select"
                value={target}
                onChange={(event) => setTarget(event.target.value)}
                style={inputStyle}
              >
                {nodes.map((node) => (
                  <option key={node.id} value={node.id}>
                    {node.label}
                  </option>
                ))}
              </select>
            </label>
            <button type="submit" style={primaryButtonStyle}>
              Add connection
            </button>
          </form>
        </section>
      </div>

      <section style={{ ...panelStyle, marginTop: 18 }}>
        <h2>Validation rules</h2>
        <div style={{ display: "grid", gap: 10 }}>
          <label>
            <input
              type="checkbox"
              data-testid="required-start-api-rule"
              checked={rules.requireStartApi}
              onChange={(event) =>
                updateRules({ requireStartApi: event.target.checked })
              }
            />{" "}
            Require Start → API connection
          </label>
          <label>
            <input
              type="checkbox"
              data-testid="required-api-database-rule"
              checked={rules.requireApiDatabase}
              onChange={(event) =>
                updateRules({ requireApiDatabase: event.target.checked })
              }
            />{" "}
            Require API → Database connection
          </label>

          <fieldset style={{ border: "1px solid #d0d5dd", borderRadius: 8 }}>
            <legend>Allowed node types</legend>
            {NODE_TYPES.map((type) => (
              <label key={type} style={{ marginRight: 14 }}>
                <input
                  type="checkbox"
                  data-testid={`allowed-type-${type.toLowerCase()}`}
                  checked={rules.allowedTypes.includes(type)}
                  onChange={(event) => {
                    const allowedTypes = event.target.checked
                      ? [...rules.allowedTypes, type]
                      : rules.allowedTypes.filter((item) => item !== type);
                    updateRules({ allowedTypes });
                  }}
                />{" "}
                {type}
              </label>
            ))}
          </fieldset>

          <label>
            <input
              type="checkbox"
              data-testid="cycle-detection-rule"
              checked={rules.detectCycles}
              onChange={(event) =>
                updateRules({ detectCycles: event.target.checked })
              }
            />{" "}
            Detect directed cycles
          </label>
        </div>
      </section>

      <section style={{ ...panelStyle, marginTop: 18 }}>
        <button
          type="button"
          data-testid="validate-diagram"
          onClick={runValidation}
          style={primaryButtonStyle}
        >
          Validate diagram
        </button>

        {formError && (
          <p role="alert" data-testid="form-error" style={{ color: "#b42318" }}>
            {formError}
          </p>
        )}

        {validation && (
          <div
            data-testid="validation-summary"
            aria-live="polite"
            style={{ marginTop: 16 }}
          >
            <h2>
              {validation.length === 0
                ? "Validation passed"
                : "Validation failed"}
            </h2>
            <p>
              {validation.length} {validation.length === 1 ? "error" : "errors"}{" "}
              found
            </p>
            <div
              data-testid="validation-findings"
              style={{ display: "grid", gap: 8 }}
            >
              {validation.length === 0 ? (
                <p style={{ color: "#067647" }}>
                  No rule violations found. The diagram is valid.
                </p>
              ) : (
                validation.map((finding) => (
                  <div key={finding.id} style={findingStyle}>
                    <strong>{finding.rule}</strong>
                    <p style={{ margin: "4px 0 0" }}>{finding.message}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </section>
    </main>
  );
}

const panelStyle = {
  border: "1px solid #d0d5dd",
  borderRadius: 12,
  padding: 16,
  background: "#fff",
};

const itemStyle = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  gap: 12,
  padding: 10,
  border: "1px solid #eaecf0",
  borderRadius: 8,
};

const inputStyle = {
  display: "block",
  width: "100%",
  boxSizing: "border-box",
  padding: 9,
  marginTop: 5,
  border: "1px solid #d0d5dd",
  borderRadius: 6,
};

const mutedStyle = { color: "#667085" };

const primaryButtonStyle = {
  padding: "10px 14px",
  border: 0,
  borderRadius: 7,
  background: "#175cd3",
  color: "#fff",
  cursor: "pointer",
};

const smallButtonStyle = {
  padding: "6px 9px",
  border: "1px solid #d0d5dd",
  borderRadius: 6,
  background: "#fff",
  cursor: "pointer",
};

const findingStyle = {
  padding: 12,
  border: "1px solid #fecdca",
  borderRadius: 8,
  background: "#fffbfa",
};
