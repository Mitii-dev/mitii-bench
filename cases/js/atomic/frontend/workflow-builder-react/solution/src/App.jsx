import React, { useMemo, useState } from "react";

const INITIAL_NODES = [
  { id: "start", type: "Start", label: "Start workflow", next: "task-1" },
  { id: "task-1", type: "Task", label: "Review request", next: "condition-1" },
  {
    id: "condition-1",
    type: "Condition",
    label: "Check amount",
    field: "amount",
    operator: "greater-than",
    value: "100",
    true: "task-2",
    false: "end",
  },
  { id: "task-2", type: "Task", label: "Request approval", next: "end" },
  { id: "end", type: "End", label: "End workflow" },
];

const OPERATORS = [
  "equals",
  "not-equals",
  "greater-than",
  "less-than",
  "contains",
];

const cardStyle = {
  background: "#ffffff",
  border: "1px solid #e2e8f0",
  borderRadius: 10,
  padding: 16,
};

const inputStyle = {
  width: "100%",
  boxSizing: "border-box",
  padding: "9px 10px",
  border: "1px solid #cbd5e1",
  borderRadius: 7,
  background: "#fff",
  fontSize: 13,
};

const buttonStyle = {
  border: 0,
  borderRadius: 7,
  padding: "9px 13px",
  fontWeight: 600,
  fontSize: 13,
  cursor: "pointer",
};

function cloneNodes(nodes) {
  return nodes.map((node) => ({ ...node }));
}

function getTargets(node) {
  if (node.type === "Condition") {
    return [
      ["true", node.true],
      ["false", node.false],
    ];
  }

  if (node.type === "Start" || node.type === "Task") {
    return [["next", node.next]];
  }

  return [];
}

function validateWorkflow(nodes) {
  const errors = [];
  const ids = new Set(nodes.map((node) => node.id));
  const starts = nodes.filter((node) => node.type === "Start");
  const ends = nodes.filter((node) => node.type === "End");

  if (starts.length !== 1) {
    errors.push("A workflow must contain exactly one Start node.");
  }

  if (ends.length !== 1) {
    errors.push("A workflow must contain exactly one End node.");
  }

  nodes.forEach((node) => {
    if (node.type === "Start" || node.type === "Task") {
      if (!node.next) {
        errors.push(`${node.label}: a next connection is required.`);
      } else if (!ids.has(node.next)) {
        errors.push(
          `${node.label}: connection target "${node.next}" does not exist.`,
        );
      }
    }

    if (node.type === "Condition") {
      if (!node.field?.trim() || !node.value?.trim()) {
        errors.push(`${node.label}: complete the condition field and value.`);
      }

      if (!OPERATORS.includes(node.operator)) {
        errors.push(`${node.label}: select a supported condition operator.`);
      }

      ["true", "false"].forEach((branch) => {
        if (!node[branch]) {
          errors.push(
            `${node.label}: the ${branch} branch needs a connection.`,
          );
        } else if (!ids.has(node[branch])) {
          errors.push(
            `${node.label}: ${branch} target "${node[branch]}" does not exist.`,
          );
        }
      });
    }

    if (node.type === "End" && getTargets(node).length > 0) {
      errors.push(`${node.label}: End nodes cannot have outgoing connections.`);
    }
  });

  // Detect cycles across the entire graph, including disconnected components.
  const adjacency = new Map(
    nodes.map((node) => [
      node.id,
      getTargets(node)
        .map(([, target]) => target)
        .filter((target) => ids.has(target)),
    ]),
  );

  const visiting = new Set();
  const visited = new Set();
  let hasCycle = false;

  function visit(id) {
    if (visiting.has(id)) {
      hasCycle = true;
      return;
    }

    if (visited.has(id)) return;

    visiting.add(id);

    (adjacency.get(id) || []).forEach(visit);

    visiting.delete(id);
    visited.add(id);
  }

  nodes.forEach((node) => visit(node.id));

  if (hasCycle) {
    errors.push("A cycle was detected. Workflows must be acyclic.");
  }

  return errors;
}

function evaluateCondition(node, input) {
  const actual = input[node.field];
  const expected = node.value;

  if (actual === undefined || actual === null) return false;

  switch (node.operator) {
    case "equals":
      return String(actual).toLowerCase() === expected.toLowerCase();

    case "not-equals":
      return String(actual).toLowerCase() !== expected.toLowerCase();

    case "greater-than":
      return Number(actual) > Number(expected);

    case "less-than":
      return Number(actual) < Number(expected);

    case "contains":
      return String(actual).toLowerCase().includes(expected.toLowerCase());

    default:
      return false;
  }
}

function makeVersion(id, nodes, label) {
  return {
    id,
    label,
    savedAt: new Date().toISOString(),
    nodes: cloneNodes(nodes),
  };
}

function App() {
  const [nodes, setNodes] = useState(() => cloneNodes(INITIAL_NODES));
  const [nextNodeNumber, setNextNodeNumber] = useState(3);
  const [versions, setVersions] = useState(() => [
    makeVersion(1, INITIAL_NODES, "Initial version"),
  ]);
  const [nextVersionNumber, setNextVersionNumber] = useState(2);
  const [previewAmount, setPreviewAmount] = useState("150");
  const [previewResult, setPreviewResult] = useState(null);
  const [validationVisible, setValidationVisible] = useState(false);
  const [notice, setNotice] = useState("");

  const validationErrors = useMemo(() => validateWorkflow(nodes), [nodes]);

  const nodeMap = useMemo(
    () => new Map(nodes.map((node) => [node.id, node])),
    [nodes],
  );

  function updateNode(id, updates) {
    setNodes((current) =>
      current.map((node) => (node.id === id ? { ...node, ...updates } : node)),
    );
    setPreviewResult(null);
    setNotice("");
  }

  function addNode(type) {
    const id = `${type.toLowerCase()}-${nextNodeNumber}`;

    const newNode =
      type === "Condition"
        ? {
            id,
            type,
            label: `Condition ${nextNodeNumber - 1}`,
            field: "amount",
            operator: "greater-than",
            value: "100",
            true: "end",
            false: "end",
          }
        : {
            id,
            type: "Task",
            label: `New task ${nextNodeNumber - 1}`,
            next: "end",
          };

    setNodes((current) => [
      ...current.filter((node) => node.id !== "end"),
      newNode,
      ...current.filter((node) => node.id === "end"),
    ]);

    setNextNodeNumber((current) => current + 1);
    setPreviewResult(null);
    setNotice(`${type} node added.`);
  }

  function removeNode(id) {
    const target = nodes.find((node) => node.id === id);

    if (!target || target.type === "Start" || target.type === "End") {
      return;
    }

    setNodes((current) =>
      current
        .map((node) => {
          const updated = { ...node };

          ["next", "true", "false"].forEach((key) => {
            if (updated[key] === id) updated[key] = "";
          });

          return updated;
        })
        .filter((node) => node.id !== id),
    );

    setPreviewResult(null);
    setNotice(`${target.label} removed. Update any disconnected references.`);
  }

  function runValidation() {
    setValidationVisible(true);
    setPreviewResult(null);

    if (validationErrors.length === 0) {
      setNotice("Workflow validation passed.");
    } else {
      setNotice("Workflow validation failed. Fix the errors before execution.");
    }
  }

  function runPreview() {
    const errors = validateWorkflow(nodes);
    setValidationVisible(true);

    if (errors.length > 0) {
      setPreviewResult({
        success: false,
        errors,
        path: [],
        decisions: [],
      });
      return;
    }

    const input = { amount: previewAmount };
    const path = [];
    const decisions = [];
    const visited = new Set();
    let currentId = nodes.find((node) => node.type === "Start")?.id;
    let finished = false;

    for (let count = 0; count < nodes.length + 1; count += 1) {
      const node = nodeMap.get(currentId);

      if (!node || visited.has(currentId)) break;

      visited.add(currentId);
      path.push(node);

      if (node.type === "End") {
        finished = true;
        break;
      }

      if (node.type === "Condition") {
        const passed = evaluateCondition(node, input);
        const branch = passed ? "true" : "false";

        decisions.push({
          node: node.label,
          branch,
          result: passed,
        });

        currentId = node[branch];
      } else {
        currentId = node.next;
      }
    }

    setPreviewResult({
      success: finished,
      path,
      decisions,
      errors: finished ? [] : ["Execution did not reach an End node."],
    });
  }

  function saveVersion() {
    const version = makeVersion(
      nextVersionNumber,
      nodes,
      `Version ${nextVersionNumber}`,
    );

    setVersions((current) => [version, ...current]);
    setNextVersionNumber((current) => current + 1);
    setNotice(`${version.label} saved.`);
  }

  function restoreVersion(version) {
    setNodes(cloneNodes(version.nodes));
    setPreviewResult(null);
    setValidationVisible(false);
    setNotice(`${version.label} restored.`);
  }

  function renderConnection(node, key, label) {
    return (
      <label
        style={{ display: "grid", gap: 5, fontSize: 12, color: "#475569" }}
      >
        {label}
        <input
          data-testid={`node-${key}-${node.id}`}
          value={node[key] || ""}
          onChange={(event) =>
            updateNode(node.id, { [key]: event.target.value })
          }
          placeholder="Target node ID"
          style={inputStyle}
        />
      </label>
    );
  }

  return (
    <main
      data-testid="workflow-builder"
      style={{
        minHeight: "100vh",
        padding: 24,
        background: "#f1f5f9",
        color: "#172033",
        fontFamily: "Arial, sans-serif",
      }}
    >
      <div
        style={{ maxWidth: 1280, margin: "0 auto", display: "grid", gap: 20 }}
      >
        <header
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 16,
            flexWrap: "wrap",
          }}
        >
          <div>
            <div style={{ color: "#64748b", fontSize: 12, fontWeight: 700 }}>
              AUTOMATION / WORKFLOWS
            </div>
            <h1 style={{ margin: "7px 0", fontSize: 28 }}>Workflow Builder</h1>
            <p style={{ margin: 0, color: "#64748b" }}>
              Design, validate, preview, and version your workflow.
            </p>
          </div>

          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button
              data-testid="add-task-node"
              onClick={() => addNode("Task")}
              style={{
                ...buttonStyle,
                background: "#e0e7ff",
                color: "#3730a3",
              }}
            >
              + Add task
            </button>
            <button
              data-testid="add-condition-node"
              onClick={() => addNode("Condition")}
              style={{
                ...buttonStyle,
                background: "#fef3c7",
                color: "#92400e",
              }}
            >
              + Add condition
            </button>
            <button
              data-testid="save-version"
              onClick={saveVersion}
              style={{ ...buttonStyle, background: "#172554", color: "#fff" }}
            >
              Save version
            </button>
          </div>
        </header>

        {notice && (
          <div
            role="status"
            style={{
              padding: 11,
              borderRadius: 8,
              background: "#eff6ff",
              color: "#1d4ed8",
              fontSize: 13,
            }}
          >
            {notice}
          </div>
        )}

        <section
          data-testid="workflow-validation"
          style={{ ...cardStyle, display: "grid", gap: 12 }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 12,
              flexWrap: "wrap",
            }}
          >
            <div>
              <h2 style={{ margin: 0, fontSize: 18 }}>Workflow validation</h2>
              <p style={{ margin: "5px 0 0", color: "#64748b", fontSize: 13 }}>
                Check connections, rules, required nodes, and cycles.
              </p>
            </div>
            <button
              onClick={runValidation}
              style={{ ...buttonStyle, background: "#1d4ed8", color: "#fff" }}
            >
              Validate workflow
            </button>
          </div>

          <div
            style={{
              color: validationErrors.length ? "#b91c1c" : "#047857",
              fontSize: 13,
              fontWeight: 700,
            }}
          >
            {validationErrors.length
              ? `${validationErrors.length} validation issue(s)`
              : "Workflow is valid"}
          </div>

          {validationVisible && (
            <div data-testid="validation-errors" aria-live="polite">
              {validationErrors.length ? (
                <ul style={{ margin: 0, paddingLeft: 20, color: "#b91c1c" }}>
                  {validationErrors.map((error, index) => (
                    <li key={`${index}-${error}`}>{error}</li>
                  ))}
                </ul>
              ) : (
                <p style={{ margin: 0, color: "#047857" }}>
                  All workflow checks passed.
                </p>
              )}
            </div>
          )}
        </section>

        <section style={{ ...cardStyle, display: "grid", gap: 14 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 18 }}>Workflow nodes</h2>
            <p style={{ color: "#64748b", fontSize: 13, margin: "5px 0 0" }}>
              Edit each node and connect it to another node using its ID.
            </p>
          </div>

          <div
            data-testid="workflow-nodes"
            style={{ display: "grid", gap: 12 }}
          >
            {nodes.map((node) => (
              <article
                key={node.id}
                style={{
                  border: "1px solid #cbd5e1",
                  borderLeft: `4px solid ${
                    node.type === "Start"
                      ? "#16a34a"
                      : node.type === "End"
                        ? "#64748b"
                        : node.type === "Condition"
                          ? "#d97706"
                          : "#4f46e5"
                  }`,
                  borderRadius: 9,
                  padding: 14,
                  display: "grid",
                  gap: 12,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 12,
                  }}
                >
                  <div>
                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 700,
                        color: "#64748b",
                        textTransform: "uppercase",
                      }}
                    >
                      {node.type}
                    </span>
                    <div
                      style={{ fontSize: 12, color: "#64748b", marginTop: 3 }}
                    >
                      {node.id}
                    </div>
                  </div>

                  {node.type !== "Start" && node.type !== "End" && (
                    <button
                      aria-label={`Remove ${node.label}`}
                      onClick={() => removeNode(node.id)}
                      style={{
                        ...buttonStyle,
                        background: "#fee2e2",
                        color: "#991b1b",
                      }}
                    >
                      Remove
                    </button>
                  )}
                </div>

                <label style={{ display: "grid", gap: 5, fontSize: 12 }}>
                  Node label
                  <input
                    data-testid={`node-label-${node.id}`}
                    value={node.label}
                    onChange={(event) =>
                      updateNode(node.id, { label: event.target.value })
                    }
                    style={inputStyle}
                  />
                </label>

                {(node.type === "Start" || node.type === "Task") &&
                  renderConnection(node, "next", "Next node ID")}

                {node.type === "Condition" && (
                  <>
                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns:
                          "repeat(auto-fit, minmax(140px, 1fr))",
                        gap: 10,
                      }}
                    >
                      <label style={{ display: "grid", gap: 5, fontSize: 12 }}>
                        Field
                        <input
                          data-testid={`node-field-${node.id}`}
                          value={node.field}
                          onChange={(event) =>
                            updateNode(node.id, { field: event.target.value })
                          }
                          style={inputStyle}
                        />
                      </label>

                      <label style={{ display: "grid", gap: 5, fontSize: 12 }}>
                        Operator
                        <select
                          data-testid={`node-operator-${node.id}`}
                          value={node.operator}
                          onChange={(event) =>
                            updateNode(node.id, {
                              operator: event.target.value,
                            })
                          }
                          style={inputStyle}
                        >
                          {OPERATORS.map((operator) => (
                            <option key={operator} value={operator}>
                              {operator}
                            </option>
                          ))}
                        </select>
                      </label>

                      <label style={{ display: "grid", gap: 5, fontSize: 12 }}>
                        Comparison value
                        <input
                          data-testid={`node-value-${node.id}`}
                          value={node.value}
                          onChange={(event) =>
                            updateNode(node.id, { value: event.target.value })
                          }
                          style={inputStyle}
                        />
                      </label>
                    </div>

                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns:
                          "repeat(auto-fit, minmax(180px, 1fr))",
                        gap: 10,
                      }}
                    >
                      {renderConnection(node, "true", "True branch target ID")}
                      {renderConnection(
                        node,
                        "false",
                        "False branch target ID",
                      )}
                    </div>
                  </>
                )}

                {node.type === "End" && (
                  <span style={{ fontSize: 12, color: "#64748b" }}>
                    This node completes the workflow.
                  </span>
                )}
              </article>
            ))}
          </div>
        </section>

        <section data-testid="dependency-graph" style={cardStyle}>
          <h2 style={{ margin: "0 0 12px", fontSize: 18 }}>Dependency graph</h2>
          <div style={{ display: "grid", gap: 9 }}>
            {nodes.map((node) => (
              <div
                key={node.id}
                style={{
                  padding: 11,
                  borderRadius: 7,
                  background: "#f8fafc",
                  border: "1px solid #e2e8f0",
                  fontSize: 13,
                }}
              >
                <strong>{node.label}</strong>
                <span style={{ color: "#64748b" }}> ({node.id})</span>
                <div style={{ marginTop: 5, color: "#475569" }}>
                  {getTargets(node).length === 0
                    ? "No outgoing dependencies"
                    : getTargets(node).map(([branch, target]) => (
                        <div key={branch}>
                          {branch === "next" ? "Next" : `${branch} branch`} →{" "}
                          <strong>{target || "Not connected"}</strong>
                          {!nodeMap.has(target) && target && (
                            <span style={{ color: "#b91c1c" }}>
                              {" "}
                              (missing target)
                            </span>
                          )}
                        </div>
                      ))}
                </div>
              </div>
            ))}
          </div>
        </section>

        <section
          data-testid="execution-preview"
          style={{ ...cardStyle, display: "grid", gap: 12 }}
        >
          <div>
            <h2 style={{ margin: 0, fontSize: 18 }}>Execution preview</h2>
            <p style={{ color: "#64748b", fontSize: 13, margin: "5px 0 0" }}>
              Preview the workflow using an amount value.
            </p>
          </div>

          <label
            style={{ display: "grid", gap: 5, maxWidth: 280, fontSize: 13 }}
          >
            Preview amount
            <input
              data-testid="preview-input"
              type="number"
              value={previewAmount}
              onChange={(event) => setPreviewAmount(event.target.value)}
              style={inputStyle}
            />
          </label>

          <div>
            <button
              data-testid="run-preview"
              onClick={runPreview}
              style={{ ...buttonStyle, background: "#047857", color: "#fff" }}
            >
              Run preview
            </button>
          </div>

          {previewResult && (
            <div
              data-testid="preview-result"
              aria-live="polite"
              style={{
                padding: 14,
                borderRadius: 8,
                background: previewResult.success ? "#ecfdf5" : "#fef2f2",
                color: previewResult.success ? "#065f46" : "#991b1b",
                display: "grid",
                gap: 8,
              }}
            >
              <strong>
                {previewResult.success
                  ? "Execution completed"
                  : "Execution blocked"}
              </strong>

              {previewResult.errors.map((error) => (
                <div key={error}>{error}</div>
              ))}

              {previewResult.path.length > 0 && (
                <div>
                  <strong>Execution path:</strong>
                  <ol style={{ margin: "6px 0 0", paddingLeft: 22 }}>
                    {previewResult.path.map((node, index) => (
                      <li key={`${node.id}-${index}`}>
                        {node.label} ({node.type})
                      </li>
                    ))}
                  </ol>
                </div>
              )}

              {previewResult.decisions.map((decision, index) => (
                <div key={`${decision.node}-${index}`}>
                  {decision.node}: {decision.result ? "True" : "False"} branch
                  selected.
                </div>
              ))}
            </div>
          )}
        </section>

        <section
          data-testid="version-history"
          style={{ ...cardStyle, display: "grid", gap: 12 }}
        >
          <div>
            <h2 style={{ margin: 0, fontSize: 18 }}>Version history</h2>
            <p style={{ color: "#64748b", fontSize: 13, margin: "5px 0 0" }}>
              Save snapshots and restore an earlier workflow configuration.
            </p>
          </div>

          {versions.map((version) => (
            <div
              key={version.id}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
                flexWrap: "wrap",
                padding: 11,
                background: "#f8fafc",
                borderRadius: 8,
              }}
            >
              <div>
                <strong>{version.label}</strong>
                <div style={{ color: "#64748b", fontSize: 12, marginTop: 4 }}>
                  {version.nodes.length} nodes ·{" "}
                  {new Date(version.savedAt).toLocaleString()}
                </div>
              </div>

              <button
                data-testid={`restore-version-${version.id}`}
                onClick={() => restoreVersion(version)}
                style={{
                  ...buttonStyle,
                  background: "#e0e7ff",
                  color: "#3730a3",
                }}
              >
                Restore
              </button>
            </div>
          ))}
        </section>
      </div>
    </main>
  );
}

export { App };
