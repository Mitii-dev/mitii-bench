import React, { useMemo, useState } from "react";

const CANVAS = { width: 1100, height: 640 };
const NODE_WIDTH = 120;
const NODE_HEIGHT = 80;
const GRID_SIZE = 10;
const CLEARANCE = 14;
const STUB_LENGTH = 20;

const NODES = [
  { id: "start", label: "Start", x: 40, y: 270 },
  { id: "parse", label: "Parse input", x: 260, y: 80 },
  { id: "validate", label: "Validate", x: 260, y: 460 },
  { id: "cache", label: "Cache", x: 500, y: 80 },
  { id: "database", label: "Database", x: 500, y: 460 },
  { id: "queue", label: "Queue", x: 740, y: 270 },
  { id: "worker", label: "Worker", x: 740, y: 470 },
  { id: "output", label: "Output", x: 930, y: 270 },
];

const EDGES = [
  { id: "e1", source: "start", target: "parse" },
  { id: "e2", source: "start", target: "validate" },
  { id: "e3", source: "parse", target: "cache" },
  { id: "e4", source: "validate", target: "database" },
  { id: "e5", source: "cache", target: "queue" },
  { id: "e6", source: "database", target: "queue" },
  { id: "e7", source: "queue", target: "worker" },
  { id: "e8", source: "queue", target: "output" },
  { id: "e9", source: "parse", target: "database" },
  { id: "e10", source: "validate", target: "cache" },
  { id: "e11", source: "cache", target: "output" },
];

const SIDES = ["Top", "Right", "Bottom", "Left"];

function getNode(nodeId, nodes = NODES) {
  return nodes.find((node) => node.id === nodeId);
}

function getPort(node, side, stubLength = STUB_LENGTH) {
  const centerX = node.x + NODE_WIDTH / 2;
  const centerY = node.y + NODE_HEIGHT / 2;

  const ports = {
    Top: {
      boundary: { x: centerX, y: node.y },
      stub: { x: centerX, y: node.y - stubLength },
    },
    Right: {
      boundary: { x: node.x + NODE_WIDTH, y: centerY },
      stub: { x: node.x + NODE_WIDTH + stubLength, y: centerY },
    },
    Bottom: {
      boundary: { x: centerX, y: node.y + NODE_HEIGHT },
      stub: { x: centerX, y: node.y + NODE_HEIGHT + stubLength },
    },
    Left: {
      boundary: { x: node.x, y: centerY },
      stub: { x: node.x - stubLength, y: centerY },
    },
  };

  return ports[side];
}

export function isPointBlocked(point, obstacles, clearance = CLEARANCE) {
  return obstacles.some((node) => {
    const left = node.x - clearance;
    const right = node.x + NODE_WIDTH + clearance;
    const top = node.y - clearance;
    const bottom = node.y + NODE_HEIGHT + clearance;

    return (
      point.x >= left && point.x <= right && point.y >= top && point.y <= bottom
    );
  });
}

class MinHeap {
  constructor() {
    this.items = [];
  }

  push(item) {
    this.items.push(item);
    let index = this.items.length - 1;

    while (index > 0) {
      const parent = Math.floor((index - 1) / 2);
      if (this.items[parent].f <= this.items[index].f) break;

      [this.items[parent], this.items[index]] = [
        this.items[index],
        this.items[parent],
      ];
      index = parent;
    }
  }

  pop() {
    if (this.items.length === 0) return null;

    const first = this.items[0];
    const last = this.items.pop();

    if (this.items.length > 0) {
      this.items[0] = last;
      let index = 0;

      while (true) {
        const left = index * 2 + 1;
        const right = left + 1;
        let smallest = index;

        if (
          left < this.items.length &&
          this.items[left].f < this.items[smallest].f
        ) {
          smallest = left;
        }

        if (
          right < this.items.length &&
          this.items[right].f < this.items[smallest].f
        ) {
          smallest = right;
        }

        if (smallest === index) break;

        [this.items[index], this.items[smallest]] = [
          this.items[smallest],
          this.items[index],
        ];
        index = smallest;
      }
    }

    return first;
  }

  get size() {
    return this.items.length;
  }
}

function gridKey(x, y, direction) {
  return `${x},${y},${direction}`;
}

function manhattan(a, b) {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}

export function findPath(start, end, obstacles, options = {}) {
  const gridSize = options.gridSize ?? GRID_SIZE;
  const clearance = options.clearance ?? CLEARANCE;

  const alignedStart = {
    x: Math.round(start.x / gridSize) * gridSize,
    y: Math.round(start.y / gridSize) * gridSize,
  };

  const alignedEnd = {
    x: Math.round(end.x / gridSize) * gridSize,
    y: Math.round(end.y / gridSize) * gridSize,
  };

  if (
    isPointBlocked(alignedStart, obstacles, clearance) ||
    isPointBlocked(alignedEnd, obstacles, clearance)
  ) {
    return null;
  }

  const directions = [
    { x: gridSize, y: 0 },
    { x: 0, y: gridSize },
    { x: -gridSize, y: 0 },
    { x: 0, y: -gridSize },
  ];

  const open = new MinHeap();
  const startKey = gridKey(alignedStart.x, alignedStart.y, -1);

  open.push({
    ...alignedStart,
    direction: -1,
    g: 0,
    f: manhattan(alignedStart, alignedEnd),
    key: startKey,
  });

  const bestCost = new Map([[startKey, 0]]);
  const parents = new Map();
  let finalKey = null;

  while (open.size > 0) {
    const current = open.pop();

    if (current.g !== bestCost.get(current.key)) continue;

    if (current.x === alignedEnd.x && current.y === alignedEnd.y) {
      finalKey = current.key;
      break;
    }

    directions.forEach((direction, directionIndex) => {
      const next = {
        x: current.x + direction.x,
        y: current.y + direction.y,
      };

      if (
        next.x < GRID_SIZE ||
        next.x > CANVAS.width - GRID_SIZE ||
        next.y < GRID_SIZE ||
        next.y > CANVAS.height - GRID_SIZE
      ) {
        return;
      }

      if (isPointBlocked(next, obstacles, clearance)) return;

      const bendCost =
        current.direction !== -1 && current.direction !== directionIndex
          ? 25
          : 0;

      const nextCost = current.g + gridSize + bendCost;
      const nextKey = gridKey(next.x, next.y, directionIndex);

      if (nextCost >= (bestCost.get(nextKey) ?? Infinity)) return;

      bestCost.set(nextKey, nextCost);
      parents.set(nextKey, current.key);

      open.push({
        ...next,
        direction: directionIndex,
        g: nextCost,
        f: nextCost + manhattan(next, alignedEnd),
        key: nextKey,
      });
    });
  }

  if (!finalKey) return null;

  const points = [];
  let currentKey = finalKey;

  while (currentKey) {
    const [x, y] = currentKey.split(",").map(Number);
    points.push({ x, y });
    currentKey = parents.get(currentKey);
  }

  return points.reverse();
}

export function simplifyPath(points) {
  if (!points || points.length <= 2) return points ?? [];

  const result = [points[0]];

  for (let index = 1; index < points.length - 1; index += 1) {
    const previous = result[result.length - 1];
    const current = points[index];
    const next = points[index + 1];

    const sameX = previous.x === current.x && current.x === next.x;
    const sameY = previous.y === current.y && current.y === next.y;

    if (!sameX && !sameY) {
      result.push(current);
    }
  }

  result.push(points[points.length - 1]);
  return result;
}

function getPathLength(points) {
  return points.slice(1).reduce((total, point, index) => {
    return total + manhattan(points[index], point);
  }, 0);
}

function getBendCount(points) {
  let bends = 0;

  for (let index = 1; index < points.length - 1; index += 1) {
    const previous = points[index - 1];
    const current = points[index];
    const next = points[index + 1];

    const firstHorizontal = previous.y === current.y;
    const secondHorizontal = current.y === next.y;

    if (firstHorizontal !== secondHorizontal) bends += 1;
  }

  return bends;
}

export function routeOrthogonalEdge(edge, nodes = NODES, options = {}) {
  const source = getNode(edge.source, nodes);
  const target = getNode(edge.target, nodes);

  if (!source || !target || source.id === target.id) {
    return {
      edgeId: edge.id,
      points: [],
      sourceSide: null,
      targetSide: null,
      failed: true,
    };
  }

  const sourceSides = options.sourceSide ? [options.sourceSide] : SIDES;

  const targetSides = options.targetSide ? [options.targetSide] : SIDES;

  let bestRoute = null;
  let bestScore = Infinity;

  for (const sourceSide of sourceSides) {
    for (const targetSide of targetSides) {
      const sourcePort = getPort(source, sourceSide);
      const targetPort = getPort(target, targetSide);

      const middlePath = findPath(sourcePort.stub, targetPort.stub, nodes, {
        gridSize: options.gridSize ?? GRID_SIZE,
        clearance: options.clearance ?? CLEARANCE,
      });

      if (!middlePath) continue;

      const combined = simplifyPath([
        sourcePort.boundary,
        sourcePort.stub,
        ...middlePath.slice(1, -1),
        targetPort.stub,
        targetPort.boundary,
      ]);

      const score = getPathLength(combined) + getBendCount(combined) * 25;

      if (score < bestScore) {
        bestScore = score;
        bestRoute = {
          edgeId: edge.id,
          points: combined,
          sourceSide,
          targetSide,
          failed: false,
        };
      }
    }
  }

  return (
    bestRoute ?? {
      edgeId: edge.id,
      points: [],
      sourceSide: null,
      targetSide: null,
      failed: true,
    }
  );
}

function toSvgPath(points) {
  if (!points || points.length === 0) return "";

  return points
    .map((point, index) => {
      return `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`;
    })
    .join(" ");
}

function getHandlePosition(node, side) {
  const port = getPort(node, side, 0);
  return port.boundary;
}

const initialSettings = Object.fromEntries(
  EDGES.map((edge) => [edge.id, { sourceSide: null, targetSide: null }]),
);

export function App() {
  const [selectedEdgeId, setSelectedEdgeId] = useState("e1");
  const [edgeSettings, setEdgeSettings] = useState(initialSettings);
  const [revision, setRevision] = useState(0);
  const [clearance, setClearance] = useState(CLEARANCE);

  const routes = useMemo(() => {
    return EDGES.map((edge) =>
      routeOrthogonalEdge(edge, NODES, {
        ...edgeSettings[edge.id],
        clearance,
      }),
    );
  }, [edgeSettings, clearance, revision]);

  const selectedEdge = EDGES.find((edge) => edge.id === selectedEdgeId);

  const selectedSettings = edgeSettings[selectedEdgeId] ?? {
    sourceSide: null,
    targetSide: null,
  };

  const successfulRoutes = routes.filter((route) => !route.failed).length;
  const failedRoutes = routes.length - successfulRoutes;

  const updateHandle = (field, value) => {
    setEdgeSettings((current) => ({
      ...current,
      [selectedEdgeId]: {
        ...current[selectedEdgeId],
        [field]: value === "Auto" ? null : value,
      },
    }));
  };

  const resetSelectedHandles = () => {
    setEdgeSettings((current) => ({
      ...current,
      [selectedEdgeId]: {
        sourceSide: null,
        targetSide: null,
      },
    }));
  };

  const routeAll = () => {
    setRevision((current) => current + 1);
  };

  return (
    <main
      style={{
        maxWidth: 1240,
        margin: "0 auto",
        padding: 24,
        color: "#172033",
        fontFamily: "Inter, system-ui, sans-serif",
      }}
    >
      <header style={{ marginBottom: 22 }}>
        <p
          style={{
            color: "#2563eb",
            fontSize: 12,
            fontWeight: 700,
            letterSpacing: 1.2,
            textTransform: "uppercase",
            marginBottom: 8,
          }}
        >
          Connector geometry
        </p>
        <h1 style={{ fontSize: 28, margin: "0 0 8px" }}>
          Diagram Edge Routing Engine
        </h1>
        <p style={{ color: "#667085", margin: 0 }}>
          Route orthogonal connectors around diagram nodes with adjustable
          connection handles.
        </p>
      </header>

      <section
        aria-label="Routing controls"
        style={{
          display: "flex",
          alignItems: "end",
          flexWrap: "wrap",
          gap: 14,
          marginBottom: 16,
        }}
      >
        <label
          style={{
            display: "grid",
            gap: 6,
            fontSize: 13,
            fontWeight: 600,
          }}
        >
          Source handle
          <select
            aria-label="Source handle"
            value={selectedSettings.sourceSide ?? "Auto"}
            onChange={(event) => updateHandle("sourceSide", event.target.value)}
            style={selectStyle}
          >
            <option value="Auto">Auto</option>
            {SIDES.map((side) => (
              <option key={side} value={side}>
                {side}
              </option>
            ))}
          </select>
        </label>

        <label
          style={{
            display: "grid",
            gap: 6,
            fontSize: 13,
            fontWeight: 600,
          }}
        >
          Target handle
          <select
            aria-label="Target handle"
            value={selectedSettings.targetSide ?? "Auto"}
            onChange={(event) => updateHandle("targetSide", event.target.value)}
            style={selectStyle}
          >
            <option value="Auto">Auto</option>
            {SIDES.map((side) => (
              <option key={side} value={side}>
                {side}
              </option>
            ))}
          </select>
        </label>

        <label
          style={{
            display: "grid",
            gap: 6,
            fontSize: 13,
            fontWeight: 600,
          }}
        >
          Obstacle clearance
          <select
            aria-label="Obstacle clearance"
            value={clearance}
            onChange={(event) => setClearance(Number(event.target.value))}
            style={selectStyle}
          >
            <option value={8}>8 px</option>
            <option value={14}>14 px</option>
            <option value={22}>22 px</option>
            <option value={30}>30 px</option>
          </select>
        </label>

        <button
          type="button"
          onClick={resetSelectedHandles}
          style={buttonStyle}
        >
          Reset handles
        </button>

        <button type="button" onClick={routeAll} style={primaryButtonStyle}>
          Route all connectors
        </button>
      </section>

      <section
        aria-label="Connector selection"
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: 8,
          marginBottom: 14,
        }}
      >
        <span style={{ alignSelf: "center", fontSize: 13, color: "#667085" }}>
          Select connector:
        </span>
        {EDGES.map((edge) => {
          const active = selectedEdgeId === edge.id;
          const source = getNode(edge.source);
          const target = getNode(edge.target);

          return (
            <button
              key={edge.id}
              type="button"
              aria-pressed={active}
              aria-label={`Select connector ${source.label} to ${target.label}`}
              onClick={() => setSelectedEdgeId(edge.id)}
              style={{
                ...chipStyle,
                borderColor: active ? "#2563eb" : "#dce2eb",
                background: active ? "#dbeafe" : "#fff",
                color: active ? "#1d4ed8" : "#344054",
              }}
            >
              {source.label} → {target.label}
            </button>
          );
        })}
      </section>

      <section
        style={{
          border: "1px solid #dce2eb",
          borderRadius: 14,
          padding: 14,
          background: "#fff",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            flexWrap: "wrap",
            alignItems: "center",
            gap: 12,
            marginBottom: 12,
          }}
        >
          <div>
            <h2 style={{ fontSize: 17, margin: 0 }}>Diagram canvas</h2>
            <p style={{ color: "#667085", fontSize: 12, margin: "5px 0 0" }}>
              Orthogonal paths use horizontal and vertical segments.
            </p>
          </div>

          <div
            aria-live="polite"
            style={{
              display: "flex",
              gap: 12,
              fontSize: 13,
              background: "#f8fafc",
              padding: "9px 12px",
              borderRadius: 8,
            }}
          >
            <span>Routed: {successfulRoutes}</span>
            <span>Failed: {failedRoutes}</span>
          </div>
        </div>

        <div style={{ overflowX: "auto" }}>
          <svg
            role="img"
            aria-label="Orthogonal connector diagram"
            viewBox={`0 0 ${CANVAS.width} ${CANVAS.height}`}
            style={{
              display: "block",
              width: "100%",
              minWidth: 760,
              background: "#f8fafc",
              borderRadius: 10,
            }}
          >
            <defs>
              <marker
                id="routing-arrow"
                markerWidth="8"
                markerHeight="8"
                refX="6"
                refY="3"
                orient="auto"
              >
                <path d="M0,0 L0,6 L7,3 z" fill="#64748b" />
              </marker>
              <pattern
                id="routing-grid"
                width="20"
                height="20"
                patternUnits="userSpaceOnUse"
              >
                <path
                  d="M 20 0 L 0 0 0 20"
                  fill="none"
                  stroke="#e8edf4"
                  strokeWidth="1"
                />
              </pattern>
            </defs>

            <rect
              width={CANVAS.width}
              height={CANVAS.height}
              fill="url(#routing-grid)"
            />

            {routes.map((route) => {
              const active = route.edgeId === selectedEdgeId;
              if (route.failed) return null;

              return (
                <g key={route.edgeId}>
                  <path
                    d={toSvgPath(route.points)}
                    fill="none"
                    stroke={active ? "#2563eb" : "#94a3b8"}
                    strokeWidth={active ? 4 : 2.5}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    markerEnd="url(#routing-arrow)"
                  />
                  <path
                    d={toSvgPath(route.points)}
                    fill="none"
                    stroke="transparent"
                    strokeWidth="16"
                    tabIndex={0}
                    role="button"
                    aria-label={`Connector ${route.edgeId}`}
                    aria-pressed={active}
                    onClick={() => setSelectedEdgeId(route.edgeId)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        setSelectedEdgeId(route.edgeId);
                      }
                    }}
                    style={{ cursor: "pointer" }}
                  />
                </g>
              );
            })}

            {routes
              .filter((route) => route.failed)
              .map((route) => (
                <text
                  key={route.edgeId}
                  x="20"
                  y={
                    24 +
                    EDGES.findIndex((edge) => edge.id === route.edgeId) * 15
                  }
                  fill="#dc2626"
                  fontSize="11"
                >
                  {route.edgeId}: routing failed
                </text>
              ))}

            {NODES.map((node) => (
              <g key={node.id}>
                <rect
                  x={node.x}
                  y={node.y}
                  width={NODE_WIDTH}
                  height={NODE_HEIGHT}
                  rx="10"
                  fill="#fff"
                  stroke="#64748b"
                  strokeWidth="2"
                />
                <text
                  x={node.x + NODE_WIDTH / 2}
                  y={node.y + NODE_HEIGHT / 2 + 4}
                  textAnchor="middle"
                  fontSize="13"
                  fontWeight="700"
                  fill="#334155"
                  pointerEvents="none"
                >
                  {node.label}
                </text>

                {SIDES.map((side) => {
                  const point = getHandlePosition(node, side);

                  return (
                    <circle
                      key={`${node.id}-${side}`}
                      cx={point.x}
                      cy={point.y}
                      r="5"
                      fill="#2563eb"
                      stroke="#fff"
                      strokeWidth="1.5"
                    />
                  );
                })}
              </g>
            ))}
          </svg>
        </div>
      </section>

      <section
        aria-label="Selected connector details"
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: 12,
          marginTop: 16,
        }}
      >
        <div style={detailCardStyle}>
          <h2 style={detailHeadingStyle}>Selected connector</h2>
          <p style={detailLabelStyle}>Connector ID</p>
          <p style={detailValueStyle}>{selectedEdge?.id ?? "—"}</p>
          <p style={detailLabelStyle}>Connection</p>
          <p style={detailValueStyle}>
            {getNode(selectedEdge?.source)?.label ?? "—"} →{" "}
            {getNode(selectedEdge?.target)?.label ?? "—"}
          </p>
        </div>

        <div style={detailCardStyle}>
          <h2 style={detailHeadingStyle}>Source connection</h2>
          <p style={detailLabelStyle}>Node</p>
          <p style={detailValueStyle}>
            {getNode(selectedEdge?.source)?.label ?? "—"}
          </p>
          <p style={detailLabelStyle}>Handle</p>
          <p style={detailValueStyle}>
            {selectedSettings.sourceSide ?? "Auto"}
          </p>
        </div>

        <div style={detailCardStyle}>
          <h2 style={detailHeadingStyle}>Target connection</h2>
          <p style={detailLabelStyle}>Node</p>
          <p style={detailValueStyle}>
            {getNode(selectedEdge?.target)?.label ?? "—"}
          </p>
          <p style={detailLabelStyle}>Handle</p>
          <p style={detailValueStyle}>
            {selectedSettings.targetSide ?? "Auto"}
          </p>
        </div>
      </section>

      <p
        role="status"
        aria-live="polite"
        style={{ color: failedRoutes ? "#b42318" : "#475467", fontSize: 13 }}
      >
        {failedRoutes === 0
          ? `All ${successfulRoutes} connectors have valid routes.`
          : `${failedRoutes} connector(s) could not be routed around obstacles.`}
      </p>
    </main>
  );
}

const selectStyle = {
  minWidth: 145,
  padding: "10px 12px",
  border: "1px solid #cbd5e1",
  borderRadius: 8,
  background: "#fff",
  fontSize: 14,
};

const buttonStyle = {
  padding: "10px 14px",
  border: "1px solid #cbd5e1",
  borderRadius: 8,
  background: "#fff",
  color: "#344054",
  fontWeight: 600,
  cursor: "pointer",
};

const primaryButtonStyle = {
  ...buttonStyle,
  borderColor: "#2563eb",
  background: "#2563eb",
  color: "#fff",
};

const chipStyle = {
  padding: "7px 10px",
  border: "1px solid #dce2eb",
  borderRadius: 20,
  fontSize: 12,
  cursor: "pointer",
};

const detailCardStyle = {
  border: "1px solid #dce2eb",
  borderRadius: 12,
  padding: 16,
};

const detailHeadingStyle = {
  fontSize: 16,
  margin: "0 0 12px",
};

const detailLabelStyle = {
  color: "#667085",
  fontSize: 12,
  margin: "0 0 5px",
};

const detailValueStyle = {
  fontWeight: 600,
  margin: "0 0 12px",
};

