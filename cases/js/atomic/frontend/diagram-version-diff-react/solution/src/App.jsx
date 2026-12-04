import React, { useMemo, useState } from "react";

const OLDER_REVISION = {
  name: "Revision 1.0",
  nodes: [
    { id: "start", label: "Start", x: 50, y: 220, width: 120, height: 64 },
    { id: "api", label: "API Gateway", x: 250, y: 80, width: 140, height: 64 },
    {
      id: "auth",
      label: "Authentication",
      x: 250,
      y: 360,
      width: 140,
      height: 64,
    },
    {
      id: "database",
      label: "Database",
      x: 510,
      y: 80,
      width: 140,
      height: 64,
    },
    { id: "cache", label: "Cache", x: 510, y: 360, width: 140, height: 64 },
    { id: "report", label: "Reports", x: 790, y: 220, width: 140, height: 64 },
  ],
  edges: [
    { id: "e1", source: "start", target: "api" },
    { id: "e2", source: "start", target: "auth" },
    { id: "e3", source: "api", target: "database" },
    { id: "e4", source: "auth", target: "cache" },
    { id: "e5", source: "database", target: "report" },
    { id: "e6", source: "cache", target: "report" },
    { id: "e7", source: "api", target: "auth" },
  ],
};

const NEWER_REVISION = {
  name: "Revision 2.0",
  nodes: [
    { id: "start", label: "Start", x: 50, y: 220, width: 120, height: 64 },
    { id: "api", label: "API Gateway", x: 300, y: 80, width: 140, height: 64 },
    {
      id: "auth",
      label: "Identity Service",
      x: 250,
      y: 360,
      width: 160,
      height: 64,
    },
    {
      id: "database",
      label: "Database",
      x: 510,
      y: 80,
      width: 140,
      height: 64,
    },
    {
      id: "report",
      label: "Analytics",
      x: 790,
      y: 220,
      width: 160,
      height: 64,
    },
    {
      id: "queue",
      label: "Message Queue",
      x: 510,
      y: 480,
      width: 150,
      height: 64,
    },
  ],
  edges: [
    { id: "e1", source: "start", target: "api" },
    { id: "e2", source: "start", target: "auth" },
    { id: "e3", source: "api", target: "database" },
    { id: "e5", source: "database", target: "report" },
    { id: "e7", source: "api", target: "database" },
    { id: "e8", source: "auth", target: "queue" },
    { id: "e9", source: "queue", target: "report" },
  ],
};

const FILTERS = ["All changes", "Added", "Removed", "Moved", "Modified"];

const CHANGE_STYLES = {
  Added: {
    stroke: "#16a34a",
    fill: "#dcfce7",
    text: "#166534",
    dash: "",
    symbol: "+",
  },
  Removed: {
    stroke: "#dc2626",
    fill: "#fee2e2",
    text: "#991b1b",
    dash: "7 4",
    symbol: "−",
  },
  Moved: {
    stroke: "#d97706",
    fill: "#fef3c7",
    text: "#92400e",
    dash: "5 3",
    symbol: "↗",
  },
  Modified: {
    stroke: "#7c3aed",
    fill: "#ede9fe",
    text: "#5b21b6",
    dash: "3 3",
    symbol: "✎",
  },
  Unchanged: {
    stroke: "#94a3b8",
    fill: "#f8fafc",
    text: "#475569",
    dash: "",
    symbol: "",
  },
};

function indexById(items) {
  return new Map(items.map((item) => [item.id, item]));
}

export function getChangeTypes(before, after) {
  const changes = [];

  if (!before && after) {
    changes.push("Added");
    return changes;
  }

  if (before && !after) {
    changes.push("Removed");
    return changes;
  }

  if (!before || !after) return changes;

  if (before.x !== after.x || before.y !== after.y) {
    changes.push("Moved");
  }

  if (
    before.label !== after.label ||
    before.width !== after.width ||
    before.height !== after.height
  ) {
    changes.push("Modified");
  }

  return changes;
}

export function getNodeChanges(beforeNodes, afterNodes) {
  const beforeMap = indexById(beforeNodes);
  const afterMap = indexById(afterNodes);
  const ids = new Set([...beforeMap.keys(), ...afterMap.keys()]);

  return [...ids].map((id) => {
    const before = beforeMap.get(id) ?? null;
    const after = afterMap.get(id) ?? null;
    const changes = getChangeTypes(before, after);

    return {
      id,
      type: "Node",
      before,
      after,
      changes,
      status: changes[0] ?? "Unchanged",
    };
  });
}

export function getEdgeChanges(beforeEdges, afterEdges) {
  const beforeMap = indexById(beforeEdges);
  const afterMap = indexById(afterEdges);
  const ids = new Set([...beforeMap.keys(), ...afterMap.keys()]);

  return [...ids].map((id) => {
    const before = beforeMap.get(id) ?? null;
    const after = afterMap.get(id) ?? null;
    const changes = [];

    if (!before && after) {
      changes.push("Added");
    } else if (before && !after) {
      changes.push("Removed");
    } else if (
      before &&
      after &&
      (before.source !== after.source || before.target !== after.target)
    ) {
      changes.push("Modified");
    }

    return {
      id,
      type: "Edge",
      before,
      after,
      changes,
      status: changes[0] ?? "Unchanged",
    };
  });
}

export function compareDiagrams(before, after) {
  const nodes = getNodeChanges(before.nodes, after.nodes);
  const edges = getEdgeChanges(before.edges, after.edges);

  const counts = {
    addedNodes: nodes.filter((item) => item.changes.includes("Added")).length,
    removedNodes: nodes.filter((item) => item.changes.includes("Removed"))
      .length,
    movedNodes: nodes.filter((item) => item.changes.includes("Moved")).length,
    modifiedNodes: nodes.filter((item) => item.changes.includes("Modified"))
      .length,
    addedEdges: edges.filter((item) => item.changes.includes("Added")).length,
    removedEdges: edges.filter((item) => item.changes.includes("Removed"))
      .length,
    modifiedEdges: edges.filter((item) => item.changes.includes("Modified"))
      .length,
  };

  return { nodes, edges, counts };
}

function getEntityStatus(changes) {
  return changes.length ? changes.join(" + ") : "Unchanged";
}

function getNodeCenter(node) {
  return {
    x: node.x + node.width / 2,
    y: node.y + node.height / 2,
  };
}

function getNodeStatus(id, comparison) {
  return comparison.nodes.find((item) => item.id === id)?.changes ?? [];
}

function getEdgeStatus(id, comparison) {
  return comparison.edges.find((item) => item.id === id)?.changes ?? [];
}

function getVisibleEntity(entity, filter) {
  return filter === "All changes" || entity.changes.includes(filter);
}

function getEdgePath(edge, nodes) {
  const source = nodes.find((node) => node.id === edge.source);
  const target = nodes.find((node) => node.id === edge.target);

  if (!source || !target) return null;

  const start = getNodeCenter(source);
  const end = getNodeCenter(target);
  const middleX = (start.x + end.x) / 2;

  return `M ${start.x} ${start.y} L ${middleX} ${start.y} L ${middleX} ${end.y} L ${end.x} ${end.y}`;
}

function getNodeById(nodes, id) {
  return nodes.find((node) => node.id === id);
}

function getEntityLabel(entity) {
  if (entity.type === "Node") {
    return entity.after?.label ?? entity.before?.label ?? entity.id;
  }

  return `${entity.before?.source ?? entity.after?.source} → ${
    entity.before?.target ?? entity.after?.target
  }`;
}

function DiagramView({
  revision,
  comparison,
  filter,
  selectedId,
  onSelect,
  label,
}) {
  const visibleEdges = revision.edges.filter((edge) => {
    const changes = getEdgeStatus(edge.id, comparison);
    return getVisibleEntity({ changes }, filter);
  });

  const connectedNodeIds = new Set(
    visibleEdges.flatMap((edge) => [edge.source, edge.target]),
  );

  const visibleNodes = revision.nodes.filter((node) => {
    const changes = getNodeStatus(node.id, comparison);

    return (
      getVisibleEntity({ changes }, filter) || connectedNodeIds.has(node.id)
    );
  });

  const visibleNodeIds = new Set(visibleNodes.map((node) => node.id));

  return (
    <section style={panelStyle}>
      <h2 style={{ fontSize: 17, margin: "0 0 4px" }}>{revision.name}</h2>
      <p style={mutedStyle}>
        {label} · {visibleNodes.length} nodes · {visibleEdges.length} edges
      </p>

      <svg
        role="img"
        aria-label={`${revision.name} diagram`}
        viewBox="0 0 1000 600"
        style={{
          display: "block",
          width: "100%",
          minWidth: 360,
          background: "#f8fafc",
          borderRadius: 10,
          border: "1px solid #e2e8f0",
        }}
      >
        <defs>
          <marker
            id={`arrow-${label}`}
            markerWidth="8"
            markerHeight="8"
            refX="6"
            refY="3"
            orient="auto"
          >
            <path d="M0,0 L0,6 L7,3 z" fill="#64748b" />
          </marker>
        </defs>

        {visibleEdges.map((edge) => {
          if (
            !visibleNodeIds.has(edge.source) ||
            !visibleNodeIds.has(edge.target)
          ) {
            return null;
          }

          const changes = getEdgeStatus(edge.id, comparison);
          const status = changes[0] ?? "Unchanged";
          const style = CHANGE_STYLES[status];
          const selected = selectedId === `Edge:${edge.id}`;

          return (
            <g
              key={edge.id}
              role="button"
              tabIndex={0}
              aria-label={`${status} edge ${edge.id}`}
              aria-pressed={selected}
              onClick={() => onSelect(`Edge:${edge.id}`)}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  onSelect(`Edge:${edge.id}`);
                }
              }}
              style={{ cursor: "pointer" }}
            >
              <path
                d={getEdgePath(edge, revision.nodes)}
                fill="none"
                stroke={style.stroke}
                strokeWidth={selected ? 5 : 3}
                strokeDasharray={style.dash}
                markerEnd={`url(#arrow-${label})`}
              />
              <path
                d={getEdgePath(edge, revision.nodes)}
                fill="none"
                stroke="transparent"
                strokeWidth="18"
              />
            </g>
          );
        })}

        {visibleNodes.map((node) => {
          const changes = getNodeStatus(node.id, comparison);
          const status = changes[0] ?? "Unchanged";
          const style = CHANGE_STYLES[status];
          const selected = selectedId === `Node:${node.id}`;

          return (
            <g
              key={node.id}
              role="button"
              tabIndex={0}
              aria-label={`${getEntityStatus(changes)} node ${node.label}`}
              aria-pressed={selected}
              onClick={() => onSelect(`Node:${node.id}`)}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  onSelect(`Node:${node.id}`);
                }
              }}
              style={{ cursor: "pointer" }}
            >
              <rect
                x={node.x}
                y={node.y}
                width={node.width}
                height={node.height}
                rx="10"
                fill={style.fill}
                stroke={style.stroke}
                strokeWidth={selected ? 4 : 2.5}
                strokeDasharray={style.dash}
              />
              <text
                x={node.x + node.width / 2}
                y={node.y + node.height / 2 + 5}
                textAnchor="middle"
                fontSize="14"
                fontWeight="700"
                fill={style.text}
                pointerEvents="none"
              >
                {node.label}
              </text>
              {changes.length > 0 && (
                <text
                  x={node.x + node.width - 9}
                  y={node.y + 14}
                  textAnchor="middle"
                  fontSize="12"
                  fontWeight="800"
                  fill={style.text}
                  pointerEvents="none"
                >
                  {style.symbol}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </section>
  );
}

function ChangeSummary({ counts }) {
  const items = [
    ["Added nodes", counts.addedNodes, "Added"],
    ["Removed nodes", counts.removedNodes, "Removed"],
    ["Moved nodes", counts.movedNodes, "Moved"],
    ["Modified nodes", counts.modifiedNodes, "Modified"],
    ["Added edges", counts.addedEdges, "Added"],
    ["Removed edges", counts.removedEdges, "Removed"],
    ["Modified edges", counts.modifiedEdges, "Modified"],
  ];

  return (
    <section aria-label="Change summary" style={summaryGridStyle}>
      {items.map(([label, count, status]) => (
        <div key={label} style={summaryCardStyle}>
          <span
            style={{
              color: CHANGE_STYLES[status].text,
              fontSize: 12,
              fontWeight: 700,
            }}
          >
            {label}
          </span>
          <strong style={{ fontSize: 24, marginTop: 5 }}>{count}</strong>
        </div>
      ))}
    </section>
  );
}

function ChangeDetails({ entity }) {
  if (!entity) {
    return (
      <section aria-label="Change details" style={detailStyle}>
        <h2 style={detailHeadingStyle}>Change details</h2>
        <p style={mutedStyle}>Select a changed node or edge to inspect it.</p>
      </section>
    );
  }

  const before = entity.before;
  const after = entity.after;

  return (
    <section aria-label="Change details" style={detailStyle}>
      <h2 style={detailHeadingStyle}>Change details</h2>
      <p style={mutedStyle}>
        {entity.type} · {entity.id}
      </p>
      <p style={{ fontWeight: 700, margin: "8px 0" }}>
        {getEntityLabel(entity)}
      </p>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
        {entity.changes.map((change) => (
          <span
            key={change}
            style={{
              ...statusPillStyle,
              color: CHANGE_STYLES[change].text,
              background: CHANGE_STYLES[change].fill,
            }}
          >
            {change}
          </span>
        ))}
      </div>

      <div style={beforeAfterGridStyle}>
        <div>
          <h3 style={smallHeadingStyle}>Before</h3>
          {before ? (
            entity.type === "Node" ? (
              <>
                <p>Label: {before.label}</p>
                <p>
                  Position: {before.x}, {before.y}
                </p>
                <p>
                  Size: {before.width} × {before.height}
                </p>
              </>
            ) : (
              <>
                <p>Source: {before.source}</p>
                <p>Target: {before.target}</p>
              </>
            )
          ) : (
            <p>Does not exist</p>
          )}
        </div>

        <div>
          <h3 style={smallHeadingStyle}>After</h3>
          {after ? (
            entity.type === "Node" ? (
              <>
                <p>Label: {after.label}</p>
                <p>
                  Position: {after.x}, {after.y}
                </p>
                <p>
                  Size: {after.width} × {after.height}
                </p>
              </>
            ) : (
              <>
                <p>Source: {after.source}</p>
                <p>Target: {after.target}</p>
              </>
            )
          ) : (
            <p>Does not exist</p>
          )}
        </div>
      </div>
    </section>
  );
}

export function App() {
  const comparison = useMemo(
    () => compareDiagrams(OLDER_REVISION, NEWER_REVISION),
    [],
  );

  const [filter, setFilter] = useState("All changes");
  const [selectedKey, setSelectedKey] = useState("Node:api");

  const allChanges = useMemo(
    () =>
      [...comparison.nodes, ...comparison.edges].filter(
        (entity) => entity.changes.length > 0,
      ),
    [comparison],
  );

  const filteredChanges = allChanges.filter((entity) =>
    getVisibleEntity(entity, filter),
  );

  const selectedEntity = allChanges.find(
    (entity) => `${entity.type}:${entity.id}` === selectedKey,
  );

  const selectFilter = (nextFilter) => {
    setFilter(nextFilter);

    const nextChanges = allChanges.filter((entity) =>
      getVisibleEntity(entity, nextFilter),
    );

    if (
      !nextChanges.some(
        (entity) => `${entity.type}:${entity.id}` === selectedKey,
      )
    ) {
      setSelectedKey(null);
    }
  };

  return (
    <main style={mainStyle}>
      <header style={{ marginBottom: 20 }}>
        <p style={eyebrowStyle}>Revision analysis</p>
        <h1 style={{ fontSize: 28, margin: "0 0 8px" }}>
          Diagram Version Comparison
        </h1>
        <p style={mutedStyle}>
          Compare two diagram revisions and inspect structural changes.
        </p>
      </header>

      <div style={revisionHeaderStyle}>
        <span>{OLDER_REVISION.name}</span>
        <span aria-hidden="true">→</span>
        <span>{NEWER_REVISION.name}</span>
      </div>

      <ChangeSummary counts={comparison.counts} />

      <section aria-label="Change legend" style={legendStyle}>
        <strong style={{ fontSize: 13 }}>Change legend</strong>
        {["Added", "Removed", "Moved", "Modified", "Unchanged"].map(
          (status) => (
            <span key={status} style={legendItemStyle}>
              <span
                aria-hidden="true"
                style={{
                  width: 12,
                  height: 12,
                  borderRadius: 3,
                  background: CHANGE_STYLES[status].fill,
                  border: `2px solid ${CHANGE_STYLES[status].stroke}`,
                }}
              />
              {status}
            </span>
          ),
        )}
      </section>

      <section aria-label="Change filters" style={filterStyle}>
        {FILTERS.map((item) => (
          <button
            key={item}
            type="button"
            aria-pressed={filter === item}
            onClick={() => selectFilter(item)}
            style={{
              ...filterButtonStyle,
              ...(filter === item ? activeFilterStyle : {}),
            }}
          >
            {item}
          </button>
        ))}
      </section>

      <section
        aria-label="Diagram revision comparison"
        style={diagramGridStyle}
      >
        <DiagramView
          revision={OLDER_REVISION}
          comparison={comparison}
          filter={filter}
          selectedId={selectedKey}
          onSelect={setSelectedKey}
          label="before"
        />
        <DiagramView
          revision={NEWER_REVISION}
          comparison={comparison}
          filter={filter}
          selectedId={selectedKey}
          onSelect={setSelectedKey}
          label="after"
        />
      </section>

      <section aria-label="Change list" style={detailStyle}>
        <div style={listHeaderStyle}>
          <h2 style={detailHeadingStyle}>Detected changes</h2>
          <span style={mutedStyle}>{filteredChanges.length} result(s)</span>
        </div>

        {filteredChanges.length === 0 ? (
          <p role="status" style={mutedStyle}>
            No changes found for this filter.
          </p>
        ) : (
          <div style={{ display: "grid", gap: 8 }}>
            {filteredChanges.map((entity) => {
              const key = `${entity.type}:${entity.id}`;
              const selected = selectedKey === key;

              return (
                <button
                  key={key}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setSelectedKey(key)}
                  style={{
                    ...changeEntryStyle,
                    borderColor: selected ? "#2563eb" : "#e2e8f0",
                    background: selected ? "#eff6ff" : "#fff",
                  }}
                >
                  <span style={{ fontWeight: 700 }}>
                    {entity.id} · {getEntityLabel(entity)}
                  </span>
                  <span style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
                    {entity.changes.map((change) => (
                      <span
                        key={change}
                        style={{
                          ...statusPillStyle,
                          color: CHANGE_STYLES[change].text,
                          background: CHANGE_STYLES[change].fill,
                        }}
                      >
                        {change}
                      </span>
                    ))}
                  </span>
                  <span style={{ color: "#667085", fontSize: 12 }}>
                    {entity.type}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </section>

      <ChangeDetails entity={selectedEntity} />

      <p role="status" aria-live="polite" style={statusStyle}>
        Showing {filteredChanges.length} of {allChanges.length} detected
        changes. Current filter: {filter}.
        {selectedEntity
          ? ` Selected ${selectedEntity.type.toLowerCase()} ${selectedEntity.id}.`
          : ""}
      </p>
    </main>
  );
}

const mainStyle = {
  maxWidth: 1440,
  margin: "0 auto",
  padding: 24,
  color: "#172033",
  fontFamily: "Inter, system-ui, sans-serif",
};

const eyebrowStyle = {
  color: "#2563eb",
  fontSize: 12,
  fontWeight: 700,
  letterSpacing: 1.2,
  textTransform: "uppercase",
  marginBottom: 8,
};

const mutedStyle = {
  color: "#667085",
  fontSize: 13,
  margin: "5px 0",
};

const revisionHeaderStyle = {
  display: "flex",
  alignItems: "center",
  gap: 12,
  marginBottom: 14,
  color: "#475467",
  fontSize: 13,
  fontWeight: 700,
};

const summaryGridStyle = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(135px, 1fr))",
  gap: 10,
  marginBottom: 16,
};

const summaryCardStyle = {
  display: "flex",
  flexDirection: "column",
  padding: 13,
  border: "1px solid #e2e8f0",
  borderRadius: 10,
  background: "#fff",
};

const legendStyle = {
  display: "flex",
  alignItems: "center",
  flexWrap: "wrap",
  gap: 14,
  padding: "12px 14px",
  border: "1px solid #e2e8f0",
  borderRadius: 10,
  marginBottom: 14,
};

const legendItemStyle = {
  display: "inline-flex",
  alignItems: "center",
  gap: 6,
  fontSize: 12,
};

const filterStyle = {
  display: "flex",
  flexWrap: "wrap",
  gap: 8,
  marginBottom: 14,
};

const filterButtonStyle = {
  padding: "8px 13px",
  border: "1px solid #d0d5dd",
  borderRadius: 8,
  background: "#fff",
  color: "#344054",
  fontSize: 13,
  fontWeight: 600,
  cursor: "pointer",
};

const activeFilterStyle = {
  borderColor: "#2563eb",
  background: "#dbeafe",
  color: "#1d4ed8",
};

const diagramGridStyle = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))",
  gap: 14,
  marginBottom: 16,
};

const panelStyle = {
  minWidth: 0,
  overflow: "hidden",
  border: "1px solid #dce2eb",
  borderRadius: 12,
  padding: 12,
};

const detailStyle = {
  border: "1px solid #dce2eb",
  borderRadius: 12,
  padding: 16,
  marginBottom: 14,
};

const detailHeadingStyle = {
  fontSize: 17,
  margin: 0,
};

const smallHeadingStyle = {
  fontSize: 13,
  margin: "0 0 8px",
};

const beforeAfterGridStyle = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
  gap: 14,
  marginTop: 16,
  fontSize: 13,
};

const statusPillStyle = {
  display: "inline-block",
  padding: "4px 8px",
  borderRadius: 20,
  fontSize: 11,
  fontWeight: 700,
};

const listHeaderStyle = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  gap: 10,
  marginBottom: 12,
};

const changeEntryStyle = {
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  flexWrap: "wrap",
  gap: 10,
  width: "100%",
  padding: 12,
  border: "1px solid #e2e8f0",
  borderRadius: 9,
  color: "#344054",
  textAlign: "left",
  cursor: "pointer",
};

const statusStyle = {
  color: "#475467",
  fontSize: 12,
  marginTop: 12,
};
