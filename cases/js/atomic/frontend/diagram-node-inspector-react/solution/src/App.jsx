import { useMemo, useState } from "react";

const propertySchemas = {
  service: [
    { key: "name", label: "Name", type: "text", required: true },
    { key: "endpoint", label: "Endpoint", type: "text", required: true },
    {
      key: "port",
      label: "Port",
      type: "number",
      min: 1,
      max: 65535,
    },
    {
      key: "replicas",
      label: "Replicas",
      type: "number",
      min: 1,
      max: 10,
    },
    { key: "enabled", label: "Enabled", type: "checkbox" },
  ],
  database: [
    { key: "name", label: "Name", type: "text", required: true },
    {
      key: "engine",
      label: "Engine",
      type: "select",
      options: ["PostgreSQL", "MySQL"],
    },
    { key: "host", label: "Host", type: "text", required: true },
    {
      key: "port",
      label: "Port",
      type: "number",
      min: 1,
      max: 65535,
    },
    { key: "readOnly", label: "Read only", type: "checkbox" },
  ],
  queue: [
    { key: "name", label: "Name", type: "text", required: true },
    {
      key: "provider",
      label: "Provider",
      type: "select",
      options: ["RabbitMQ", "Kafka"],
    },
    { key: "topic", label: "Topic", type: "text", required: true },
    {
      key: "partitions",
      label: "Partitions",
      type: "number",
      min: 1,
      max: 32,
    },
    { key: "durable", label: "Durable", type: "checkbox" },
  ],
};

const initialNodes = [
  {
    id: "api",
    type: "service",
    properties: {
      name: "API Gateway",
      endpoint: "/api/v1",
      port: 8080,
      replicas: 2,
      enabled: true,
    },
  },
  {
    id: "database",
    type: "database",
    properties: {
      name: "User Database",
      engine: "PostgreSQL",
      host: "db.internal",
      port: 5432,
      readOnly: false,
    },
  },
  {
    id: "queue",
    type: "queue",
    properties: {
      name: "Event Queue",
      provider: "RabbitMQ",
      topic: "user-events",
      partitions: 4,
      durable: true,
    },
  },
];

function validateField(field, value) {
  if (
    field.required &&
    (value === null || value === undefined || String(value).trim() === "")
  ) {
    return `${field.label} is required.`;
  }

  if (field.type === "number") {
    if (value === "" || value === null || value === undefined) {
      return `${field.label} must be a number.`;
    }

    const number = Number(value);

    if (!Number.isFinite(number)) {
      return `${field.label} must be a valid number.`;
    }

    if (field.min !== undefined && number < field.min) {
      return `${field.label} must be at least ${field.min}.`;
    }

    if (field.max !== undefined && number > field.max) {
      return `${field.label} must be no more than ${field.max}.`;
    }
  }

  if (field.type === "select" && !field.options.includes(value)) {
    return `Select a valid ${field.label.toLowerCase()}.`;
  }

  return "";
}

function getNodeSummary(node) {
  if (node.type === "service") {
    return `Port ${node.properties.port}`;
  }

  if (node.type === "database") {
    return node.properties.engine;
  }

  return node.properties.provider;
}

function App() {
  const [nodes, setNodes] = useState(initialNodes);
  const [selectedNodeId, setSelectedNodeId] = useState("api");
  const [drafts, setDrafts] = useState({});
  const [errors, setErrors] = useState({});

  const selectedNode = useMemo(
    () => nodes.find((node) => node.id === selectedNodeId),
    [nodes, selectedNodeId],
  );

  const fields = propertySchemas[selectedNode.type];

  function getDraftKey(nodeId, fieldKey) {
    return `${nodeId}.${fieldKey}`;
  }

  function getFieldValue(node, field) {
    const draftKey = getDraftKey(node.id, field.key);

    return Object.prototype.hasOwnProperty.call(drafts, draftKey)
      ? drafts[draftKey]
      : node.properties[field.key];
  }

  function updateNodeProperty(node, field, rawValue) {
    const draftKey = getDraftKey(node.id, field.key);
    const value =
      field.type === "checkbox"
        ? rawValue
        : field.type === "number" && rawValue !== ""
          ? Number(rawValue)
          : rawValue;

    setDrafts((current) => ({
      ...current,
      [draftKey]: rawValue,
    }));

    const error = validateField(field, rawValue);

    setErrors((current) => ({
      ...current,
      [draftKey]: error,
    }));

    if (error) {
      return;
    }

    setNodes((current) =>
      current.map((item) =>
        item.id === node.id
          ? {
              ...item,
              properties: {
                ...item.properties,
                [field.key]: value,
              },
            }
          : item,
      ),
    );
  }

  function renderField(field) {
    const value = getFieldValue(selectedNode, field);
    const draftKey = getDraftKey(selectedNode.id, field.key);
    const error = errors[draftKey];

    const commonStyle = {
      width: "100%",
      boxSizing: "border-box",
      padding: "10px 12px",
      borderRadius: 7,
      border: `1px solid ${error ? "#dc6464" : "#3c4658"}`,
      background: "#151b26",
      color: "#f1f5f9",
      fontSize: 14,
    };

    if (field.type === "checkbox") {
      return (
        <label
          key={field.key}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            padding: "8px 0",
            color: "#dce3ee",
            fontSize: 14,
          }}
        >
          <input
            type="checkbox"
            aria-label={field.label}
            checked={Boolean(value)}
            onChange={(event) =>
              updateNodeProperty(selectedNode, field, event.target.checked)
            }
          />
          {field.label}
        </label>
      );
    }

    return (
      <div key={field.key} style={{ marginBottom: 16 }}>
        <label
          htmlFor={`property-${field.key}`}
          style={{
            display: "block",
            marginBottom: 7,
            color: "#cbd5e1",
            fontSize: 13,
            fontWeight: 600,
          }}
        >
          {field.label}
        </label>

        {field.type === "select" ? (
          <select
            id={`property-${field.key}`}
            aria-label={field.label}
            value={value}
            style={commonStyle}
            onChange={(event) =>
              updateNodeProperty(selectedNode, field, event.target.value)
            }
          >
            {field.options.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        ) : (
          <input
            id={`property-${field.key}`}
            aria-label={field.label}
            type={field.type === "number" ? "number" : "text"}
            min={field.min}
            max={field.max}
            value={value}
            style={commonStyle}
            onChange={(event) =>
              updateNodeProperty(selectedNode, field, event.target.value)
            }
          />
        )}

        {error && (
          <p
            role="alert"
            style={{
              margin: "6px 0 0",
              color: "#f28b8b",
              fontSize: 12,
            }}
          >
            {error}
          </p>
        )}
      </div>
    );
  }

  return (
    <main
      style={{
        minHeight: "100vh",
        padding: 28,
        boxSizing: "border-box",
        background: "#0d121b",
        color: "#f1f5f9",
        fontFamily: "Inter, system-ui, sans-serif",
      }}
    >
      <header style={{ marginBottom: 24 }}>
        <p
          style={{
            margin: "0 0 6px",
            color: "#91a0b5",
            fontSize: 12,
            letterSpacing: 1.5,
            textTransform: "uppercase",
          }}
        >
          Diagram workspace
        </p>
        <h1 style={{ margin: 0, fontSize: 25 }}>Node Property Inspector</h1>
        <p style={{ color: "#91a0b5", fontSize: 14 }}>
          Select a node to inspect and edit its properties.
        </p>
      </header>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "minmax(0, 1.6fr) minmax(280px, 1fr)",
          gap: 20,
          alignItems: "start",
        }}
      >
        <section
          aria-label="Diagram graph"
          style={{
            minHeight: 440,
            padding: 22,
            border: "1px solid #293344",
            borderRadius: 12,
            background:
              "linear-gradient(rgba(255,255,255,.025) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.025) 1px, transparent 1px), #111925",
            backgroundSize: "24px 24px",
          }}
        >
          <h2 style={{ margin: "0 0 24px", fontSize: 16 }}>Architecture</h2>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 18,
            }}
          >
            {nodes.map((node, index) => (
              <div
                key={node.id}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  width: "100%",
                }}
              >
                <button
                  type="button"
                  aria-pressed={selectedNodeId === node.id}
                  onClick={() => setSelectedNodeId(node.id)}
                  style={{
                    width: "min(100%, 340px)",
                    padding: "16px 18px",
                    textAlign: "left",
                    borderRadius: 10,
                    border:
                      selectedNodeId === node.id
                        ? "1px solid #79a9f8"
                        : "1px solid #39475b",
                    background:
                      selectedNodeId === node.id ? "#1d304b" : "#192332",
                    color: "#f1f5f9",
                    cursor: "pointer",
                  }}
                >
                  <span
                    style={{
                      display: "block",
                      fontSize: 15,
                      fontWeight: 700,
                    }}
                  >
                    {node.properties.name}
                  </span>
                  <span
                    style={{
                      display: "block",
                      marginTop: 5,
                      color: "#9aabc1",
                      fontSize: 12,
                    }}
                  >
                    {node.type} · {getNodeSummary(node)}
                  </span>
                </button>

                {index < nodes.length - 1 && (
                  <div
                    aria-hidden="true"
                    style={{
                      height: 18,
                      width: 1,
                      background: "#52627a",
                    }}
                  />
                )}
              </div>
            ))}
          </div>
        </section>

        <section
          aria-label="Node property inspector"
          style={{
            padding: 22,
            border: "1px solid #293344",
            borderRadius: 12,
            background: "#111925",
          }}
        >
          <div style={{ marginBottom: 22 }}>
            <p
              style={{
                margin: "0 0 5px",
                color: "#91a0b5",
                fontSize: 11,
                letterSpacing: 1.2,
                textTransform: "uppercase",
              }}
            >
              Selected node
            </p>
            <h2 style={{ margin: 0, fontSize: 19 }}>
              {selectedNode.properties.name}
            </h2>
            <p style={{ margin: "5px 0 0", color: "#91a0b5", fontSize: 12 }}>
              {selectedNode.type}
            </p>
          </div>

          <div>{fields.map(renderField)}</div>

          <p
            style={{
              margin: "16px 0 0",
              paddingTop: 14,
              borderTop: "1px solid #293344",
              color: "#91a0b5",
              fontSize: 12,
            }}
          >
            Valid changes are reflected in the diagram immediately.
          </p>
        </section>
      </div>
    </main>
  );
}

export { App };
