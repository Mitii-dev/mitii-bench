import { useMemo, useState } from "react";

const graphVersions = {
  v1: {
    label: "Version 1",
    nodes: [
      {
        id: "client",
        label: "Web Client",
        type: "client",
        x: 90,
        y: 150,
        properties: { framework: "React", port: 3000 },
      },
      {
        id: "api",
        label: "API Gateway",
        type: "service",
        x: 330,
        y: 150,
        properties: { endpoint: "/api", port: 8080 },
      },
      {
        id: "auth",
        label: "Auth Service",
        type: "service",
        x: 570,
        y: 75,
        properties: { provider: "JWT", enabled: true },
      },
      {
        id: "database",
        label: "User Database",
        type: "database",
        x: 570,
        y: 245,
        properties: { engine: "PostgreSQL", replicas: 1 },
      },
      {
        id: "legacy",
        label: "Legacy Service",
        type: "service",
        x: 810,
        y: 245,
        properties: { endpoint: "/legacy", enabled: true },
      },
    ],
    edges: [
      { id: "e1", source: "client", target: "api", label: "HTTPS" },
      { id: "e2", source: "api", target: "auth", label: "Verify token" },
      { id: "e3", source: "api", target: "database", label: "Read / Write" },
      { id: "e4", source: "database", target: "legacy", label: "Sync" },
    ],
  },
  v2: {
    label: "Version 2",
    nodes: [
      {
        id: "client",
        label: "Web Client",
        type: "client",
        x: 90,
        y: 150,
        properties: { framework: "React", port: 3000 },
      },
      {
        id: "api",
        label: "API Gateway",
        type: "service",
        x: 330,
        y: 150,
        properties: { endpoint: "/v2/api", port: 9090 },
      },
      {
        id: "auth",
        label: "Auth Service",
        type: "service",
        x: 570,
        y: 75,
        properties: { provider: "OAuth2", enabled: true },
      },
      {
        id: "database",
        label: "User Database",
        type: "database",
        x: 570,
        y: 245,
        properties: { engine: "PostgreSQL", replicas: 3 },
      },
      {
        id: "notification",
        label: "Notification Service",
        type: "service",
        x: 810,
        y: 75,
        properties: { channel: "Email", enabled: true },
      },
    ],
    edges: [
      { id: "e1", source: "client", target: "api", label: "HTTPS" },
      { id: "e2", source: "api", target: "auth", label: "OAuth validation" },
      { id: "e3", source: "api", target: "database", label: "Read / Write" },
      {
        id: "e5",
        source: "api",
        target: "notification",
        label: "Publish event",
      },
      { id: "e4", source: "database", target: "api", label: "Sync" },
    ],
  },
  v3: {
    label: "Version 3",
    nodes: [
      {
        id: "client",
        label: "Web Client",
        type: "client",
        x: 90,
        y: 150,
        properties: { framework: "Vue", port: 3000 },
      },
      {
        id: "api",
        label: "API Gateway",
        type: "service",
        x: 330,
        y: 150,
        properties: { endpoint: "/v3/api", port: 9090 },
      },
      {
        id: "auth",
        label: "Auth Service",
        type: "service",
        x: 570,
        y: 75,
        properties: { provider: "OAuth2", enabled: false },
      },
      {
        id: "database",
        label: "User Database",
        type: "database",
        x: 570,
        y: 245,
        properties: { engine: "PostgreSQL", replicas: 3 },
      },
      {
        id: "notification",
        label: "Notification Service",
        type: "service",
        x: 810,
        y: 75,
        properties: { channel: "Email", enabled: true },
      },
      {
        id: "cache",
        label: "Redis Cache",
        type: "database",
        x: 810,
        y: 245,
        properties: { engine: "Redis", ttl: 300 },
      },
    ],
    edges: [
      { id: "e1", source: "client", target: "api", label: "HTTPS" },
      { id: "e2", source: "api", target: "auth", label: "OAuth validation" },
      { id: "e3", source: "api", target: "database", label: "Read / Write" },
      {
        id: "e5",
        source: "api",
        target: "notification",
        label: "Publish event",
      },
      { id: "e6", source: "api", target: "cache", label: "Cache lookup" },
    ],
  },
};

const statusColors = {
  Added: "#36c98f",
  Removed: "#f16b72",
  Modified: "#eab65d",
  Unchanged: "#8290a5",
};

function compareObjects(before, after) {
  const keys = new Set([
    ...Object.keys(before || {}),
    ...Object.keys(after || {}),
  ]);

  return [...keys]
    .filter(
      (key) => JSON.stringify(before?.[key]) !== JSON.stringify(after?.[key]),
    )
    .map((key) => ({
      field: key,
      before: before?.[key],
      after: after?.[key],
    }));
}

function compareGraphs(baseline, comparison) {
  const baselineNodes = new Map(baseline.nodes.map((node) => [node.id, node]));
  const comparisonNodes = new Map(
    comparison.nodes.map((node) => [node.id, node]),
  );

  const baselineEdges = new Map(baseline.edges.map((edge) => [edge.id, edge]));
  const comparisonEdges = new Map(
    comparison.edges.map((edge) => [edge.id, edge]),
  );

  const nodeChanges = [];
  const edgeChanges = [];

  for (const node of baseline.nodes) {
    const next = comparisonNodes.get(node.id);

    if (!next) {
      nodeChanges.push({ id: node.id, status: "Removed", before: node });
      continue;
    }

    const changes = compareObjects(
      { label: node.label, type: node.type, ...node.properties },
      { label: next.label, type: next.type, ...next.properties },
    );

    nodeChanges.push({
      id: node.id,
      status: changes.length ? "Modified" : "Unchanged",
      before: node,
      after: next,
      changes,
    });
  }

  for (const node of comparison.nodes) {
    if (!baselineNodes.has(node.id)) {
      nodeChanges.push({ id: node.id, status: "Added", after: node });
    }
  }

  for (const edge of baseline.edges) {
    const next = comparisonEdges.get(edge.id);

    if (!next) {
      edgeChanges.push({ id: edge.id, status: "Removed", before: edge });
      continue;
    }

    const changes = compareObjects(
      {
        source: edge.source,
        target: edge.target,
        label: edge.label,
      },
      {
        source: next.source,
        target: next.target,
        label: next.label,
      },
    );

    edgeChanges.push({
      id: edge.id,
      status: changes.length ? "Modified" : "Unchanged",
      before: edge,
      after: next,
      changes,
    });
  }

  for (const edge of comparison.edges) {
    if (!baselineEdges.has(edge.id)) {
      edgeChanges.push({ id: edge.id, status: "Added", after: edge });
    }
  }

  return { nodeChanges, edgeChanges };
}

function formatValue(value) {
  if (value === undefined) return "—";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (value === null) return "null";
  return String(value);
}

function ChangeDetails({ changes }) {
  return (
    <ul style={{ margin: "7px 0 0", paddingLeft: 18, color: "#aab7c9" }}>
      {changes.map((change) => (
        <li key={change.field} style={{ marginBottom: 3 }}>
          <strong>{change.field}</strong>: {formatValue(change.before)} →{" "}
          {formatValue(change.after)}
        </li>
      ))}
    </ul>
  );
}

function App() {
  const [baselineId, setBaselineId] = useState("v1");
  const [comparisonId, setComparisonId] = useState("v2");

  const baseline = graphVersions[baselineId];
  const comparison = graphVersions[comparisonId];

  const { nodeChanges, edgeChanges } = useMemo(
    () => compareGraphs(baseline, comparison),
    [baseline, comparison],
  );

  const counts = useMemo(() => {
    const count = (items, status) =>
      items.filter((item) => item.status === status).length;

    return {
      addedNodes: count(nodeChanges, "Added"),
      removedNodes: count(nodeChanges, "Removed"),
      modifiedNodes: count(nodeChanges, "Modified"),
      addedEdges: count(edgeChanges, "Added"),
      removedEdges: count(edgeChanges, "Removed"),
      modifiedEdges: count(edgeChanges, "Modified"),
    };
  }, [nodeChanges, edgeChanges]);

  const hasChanges = Object.values(counts).some((value) => value > 0);

  const overlayNodes = useMemo(() => {
    const positions = new Map();

    for (const node of baseline.nodes) positions.set(node.id, node);
    for (const node of comparison.nodes) {
      if (!positions.has(node.id)) positions.set(node.id, node);
    }

    return [...positions.values()].map((node) => {
      const change = nodeChanges.find((item) => item.id === node.id);
      const visibleNode =
        change?.status === "Removed" ? change.before : change?.after || node;

      return {
        ...visibleNode,
        status: change?.status || "Unchanged",
      };
    });
  }, [baseline, comparison, nodeChanges]);

  const overlayEdges = useMemo(
    () =>
      edgeChanges.map((change) => ({
        ...(change.status === "Removed"
          ? change.before
          : change.after || change.before),
        status: change.status,
      })),
    [edgeChanges],
  );

  const nodePositions = new Map(overlayNodes.map((node) => [node.id, node]));

  return (
    <main
      style={{
        minHeight: "100vh",
        padding: 28,
        boxSizing: "border-box",
        background: "#0d121b",
        color: "#edf2f8",
        fontFamily: "Inter, system-ui, sans-serif",
      }}
    >
      <header style={{ marginBottom: 24 }}>
        <p
          style={{
            margin: "0 0 6px",
            color: "#91a0b5",
            fontSize: 11,
            letterSpacing: 1.5,
            textTransform: "uppercase",
          }}
        >
          Diagram analysis
        </p>
        <h1 style={{ margin: 0, fontSize: 26 }}>Graph Structural Diff</h1>
        <p style={{ color: "#91a0b5", fontSize: 14 }}>
          Compare graph topology and properties across versions.
        </p>
      </header>

      <section
        aria-label="Comparison controls"
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: 16,
          padding: 18,
          marginBottom: 20,
          border: "1px solid #293344",
          borderRadius: 12,
          background: "#111925",
        }}
      >
        <label style={{ display: "grid", gap: 7, flex: "1 1 180px" }}>
          <span style={{ color: "#aab7c9", fontSize: 12 }}>
            Baseline version
          </span>
          <select
            aria-label="Baseline version"
            value={baselineId}
            onChange={(event) => {
              const next = event.target.value;
              setBaselineId(next);
              if (next === comparisonId) {
                setComparisonId(
                  Object.keys(graphVersions).find((id) => id !== next),
                );
              }
            }}
            style={selectStyle}
          >
            {Object.entries(graphVersions).map(([id, graph]) => (
              <option key={id} value={id}>
                {graph.label}
              </option>
            ))}
          </select>
        </label>

        <label style={{ display: "grid", gap: 7, flex: "1 1 180px" }}>
          <span style={{ color: "#aab7c9", fontSize: 12 }}>
            Comparison version
          </span>
          <select
            aria-label="Comparison version"
            value={comparisonId}
            onChange={(event) => {
              const next = event.target.value;
              setComparisonId(next);
              if (next === baselineId) {
                setBaselineId(
                  Object.keys(graphVersions).find((id) => id !== next),
                );
              }
            }}
            style={selectStyle}
          >
            {Object.entries(graphVersions).map(([id, graph]) => (
              <option key={id} value={id}>
                {graph.label}
              </option>
            ))}
          </select>
        </label>

        <div
          style={{
            alignSelf: "end",
            paddingBottom: 10,
            color: "#aab7c9",
            fontSize: 13,
          }}
        >
          Comparing <strong>{baseline.label}</strong> →{" "}
          <strong>{comparison.label}</strong>
        </div>
      </section>

      <section
        aria-label="Change summary"
        style={{
          padding: 20,
          marginBottom: 20,
          border: "1px solid #293344",
          borderRadius: 12,
          background: "#111925",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 10,
            marginBottom: 16,
          }}
        >
          <h2 style={{ margin: 0, fontSize: 17 }}>Change summary</h2>
          <span style={{ color: "#91a0b5", fontSize: 12 }}>
            {baseline.label} → {comparison.label}
          </span>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))",
            gap: 10,
          }}
        >
          {[
            ["Added nodes", counts.addedNodes, "Added"],
            ["Removed nodes", counts.removedNodes, "Removed"],
            ["Modified nodes", counts.modifiedNodes, "Modified"],
            ["Added edges", counts.addedEdges, "Added"],
            ["Removed edges", counts.removedEdges, "Removed"],
            ["Modified edges", counts.modifiedEdges, "Modified"],
          ].map(([label, value, status]) => (
            <div
              key={label}
              style={{
                padding: 13,
                border: "1px solid #293344",
                borderRadius: 9,
                background: "#151e2b",
              }}
            >
              <div style={{ color: "#91a0b5", fontSize: 12 }}>{label}</div>
              <div
                style={{
                  marginTop: 5,
                  fontSize: 25,
                  fontWeight: 700,
                  color: statusColors[status],
                }}
              >
                {value}
              </div>
            </div>
          ))}
        </div>

        {!hasChanges && (
          <p style={{ margin: "16px 0 0", color: "#36c98f" }}>
            No differences found between these graph versions.
          </p>
        )}

        {hasChanges && (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
              gap: 20,
              marginTop: 22,
            }}
          >
            <div>
              <h3 style={{ fontSize: 14 }}>Node changes</h3>
              {nodeChanges
                .filter((item) => item.status !== "Unchanged")
                .map((item) => (
                  <div
                    key={item.id}
                    style={{
                      padding: "10px 0",
                      borderTop: "1px solid #293344",
                      fontSize: 13,
                    }}
                  >
                    <span style={{ color: statusColors[item.status] }}>
                      {item.status}
                    </span>{" "}
                    <strong>{item.after?.label || item.before?.label}</strong>
                    {item.status === "Modified" && (
                      <ChangeDetails changes={item.changes} />
                    )}
                  </div>
                ))}
            </div>

            <div>
              <h3 style={{ fontSize: 14 }}>Edge changes</h3>
              {edgeChanges
                .filter((item) => item.status !== "Unchanged")
                .map((item) => (
                  <div
                    key={item.id}
                    style={{
                      padding: "10px 0",
                      borderTop: "1px solid #293344",
                      fontSize: 13,
                    }}
                  >
                    <span style={{ color: statusColors[item.status] }}>
                      {item.status}
                    </span>{" "}
                    <strong>{item.id}</strong>
                    {item.status === "Modified" && (
                      <ChangeDetails changes={item.changes} />
                    )}
                    <div style={{ marginTop: 4, color: "#91a0b5" }}>
                      {item.before
                        ? `${item.before.source} → ${item.before.target}`
                        : "—"}
                      {"  "}
                      {item.after &&
                        `→ ${item.after.source} → ${item.after.target}`}
                    </div>
                  </div>
                ))}
            </div>
          </div>
        )}
      </section>

      <section
        aria-label="Graph diff overlay"
        style={{
          padding: 20,
          border: "1px solid #293344",
          borderRadius: 12,
          background: "#111925",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 12,
            marginBottom: 16,
          }}
        >
          <h2 style={{ margin: 0, fontSize: 17 }}>Visual diff overlay</h2>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
            {Object.entries(statusColors).map(([status, color]) => (
              <span
                key={status}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  color: "#aab7c9",
                  fontSize: 11,
                }}
              >
                <span
                  aria-hidden="true"
                  style={{
                    width: 9,
                    height: 9,
                    borderRadius: 3,
                    background: color,
                  }}
                />
                {status}
              </span>
            ))}
          </div>
        </div>

        <div style={{ overflowX: "auto" }}>
          <svg
            role="img"
            aria-label="Graph comparison overlay"
            viewBox="0 0 960 340"
            style={{
              display: "block",
              width: "100%",
              minWidth: 650,
              background: "#0d1520",
              borderRadius: 9,
            }}
          >
            <defs>
              <marker
                id="diff-arrow"
                markerWidth="8"
                markerHeight="8"
                refX="7"
                refY="3"
                orient="auto"
              >
                <path d="M0,0 L0,6 L7,3 z" fill="#8290a5" />
              </marker>
            </defs>

            {overlayEdges.map((edge) => {
              const source = nodePositions.get(edge.source);
              const target = nodePositions.get(edge.target);

              if (!source || !target) return null;

              const color = statusColors[edge.status];
              const startX = source.x + 65;
              const startY = source.y + 25;
              const endX = target.x + 65;
              const endY = target.y + 25;

              return (
                <g key={edge.id}>
                  <line
                    x1={startX}
                    y1={startY}
                    x2={endX}
                    y2={endY}
                    stroke={color}
                    strokeWidth={edge.status === "Unchanged" ? 2 : 3}
                    strokeDasharray={
                      edge.status === "Removed" ? "7 5" : undefined
                    }
                    markerEnd="url(#diff-arrow)"
                  />
                  <text
                    x={(startX + endX) / 2}
                    y={(startY + endY) / 2 - 8}
                    textAnchor="middle"
                    fill={color}
                    fontSize="10"
                  >
                    {edge.label}
                  </text>
                  <title>
                    {`${edge.id}: ${edge.status} (${edge.source} to ${edge.target})`}
                  </title>
                </g>
              );
            })}

            {overlayNodes.map((node) => {
              const color = statusColors[node.status];

              return (
                <g key={node.id}>
                  <rect
                    x={node.x}
                    y={node.y}
                    width="130"
                    height="50"
                    rx="8"
                    fill="#192638"
                    stroke={color}
                    strokeWidth={node.status === "Unchanged" ? 1.5 : 3}
                    strokeDasharray={
                      node.status === "Removed" ? "6 4" : undefined
                    }
                  />
                  <text
                    x={node.x + 65}
                    y={node.y + 21}
                    textAnchor="middle"
                    fill="#f1f5f9"
                    fontSize="11"
                    fontWeight="600"
                  >
                    {node.label}
                  </text>
                  <text
                    x={node.x + 65}
                    y={node.y + 37}
                    textAnchor="middle"
                    fill={color}
                    fontSize="9"
                  >
                    {node.status}
                  </text>
                  <title>{`${node.label}: ${node.status}`}</title>
                </g>
              );
            })}
          </svg>
        </div>
      </section>
    </main>
  );
}

const selectStyle = {
  width: "100%",
  padding: "10px 12px",
  borderRadius: 7,
  border: "1px solid #3c4658",
  background: "#151e2b",
  color: "#f1f5f9",
  fontSize: 14,
};

export { App };
