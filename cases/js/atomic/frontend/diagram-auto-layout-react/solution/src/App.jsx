import React, { useMemo, useState } from "react";

const WIDTH = 900;
const HEIGHT = 540;

const INITIAL_NODES = [
  { id: "start", label: "Start" },
  { id: "input", label: "Input Data" },
  { id: "validate", label: "Validate" },
  { id: "auth", label: "Authenticate" },
  { id: "cache", label: "Cache" },
  { id: "database", label: "Database" },
  { id: "queue", label: "Queue" },
  { id: "worker", label: "Worker" },
  { id: "report", label: "Report" },
];

const INITIAL_EDGES = [
  { source: "start", target: "input" },
  { source: "input", target: "validate" },
  { source: "input", target: "auth" },
  { source: "validate", target: "cache" },
  { source: "validate", target: "database" },
  { source: "auth", target: "database" },
  { source: "cache", target: "queue" },
  { source: "database", target: "queue" },
  { source: "queue", target: "worker" },
  { source: "worker", target: "report" },
  { source: "cache", target: "report" },
];

const NODE_RADIUS = 27;
const MARGIN = 65;

function createAdjacency(nodes, edges) {
  const outgoing = new Map(nodes.map((node) => [node.id, []]));
  const incoming = new Map(nodes.map((node) => [node.id, []]));

  edges.forEach(({ source, target }) => {
    if (!outgoing.has(source) || !incoming.has(target)) return;
    outgoing.get(source).push(target);
    incoming.get(target).push(source);
  });

  return { outgoing, incoming };
}

function evenlySpaced(count, start, end) {
  if (count <= 1) return [(start + end) / 2];

  return Array.from(
    { length: count },
    (_, index) => start + (index * (end - start)) / (count - 1),
  );
}

function getLayerRanks(nodes, edges) {
  const { outgoing, incoming } = createAdjacency(nodes, edges);
  const ranks = new Map(nodes.map((node) => [node.id, 0]));
  const indegree = new Map(
    nodes.map((node) => [node.id, incoming.get(node.id).length]),
  );

  const queue = nodes
    .filter((node) => indegree.get(node.id) === 0)
    .map((node) => node.id);

  let processed = 0;

  while (queue.length > 0) {
    const current = queue.shift();
    processed += 1;

    outgoing.get(current).forEach((target) => {
      ranks.set(target, Math.max(ranks.get(target), ranks.get(current) + 1));

      indegree.set(target, indegree.get(target) - 1);

      if (indegree.get(target) === 0) {
        queue.push(target);
      }
    });
  }

  // Keep cyclic or otherwise unprocessed nodes visible.
  if (processed !== nodes.length) {
    nodes.forEach((node) => {
      if (indegree.get(node.id) > 0) {
        ranks.set(node.id, 0);
      }
    });
  }

  return ranks;
}

export function getLayeredLayout(nodes, edges) {
  const { outgoing, incoming } = createAdjacency(nodes, edges);
  const ranks = getLayerRanks(nodes, edges);
  const layers = new Map();

  nodes.forEach((node) => {
    const rank = ranks.get(node.id);
    if (!layers.has(rank)) layers.set(rank, []);
    layers.get(rank).push(node.id);
  });

  const rankKeys = [...layers.keys()].sort((a, b) => a - b);

  // Barycentric sweeps reorder nodes to reduce edge crossings.
  for (let sweep = 0; sweep < 4; sweep += 1) {
    const orderedRanks =
      sweep % 2 === 0 ? rankKeys.slice(1) : rankKeys.slice(0, -1).reverse();

    orderedRanks.forEach((rank) => {
      const adjacent = sweep % 2 === 0 ? incoming : outgoing;
      const neighborRank = sweep % 2 === 0 ? rank - 1 : rank + 1;
      const current = layers.get(rank);

      current.sort((a, b) => {
        const average = (id) => {
          const neighbors = adjacent
            .get(id)
            .filter((neighbor) => ranks.get(neighbor) === neighborRank);

          if (neighbors.length === 0) return current.indexOf(id);

          const positions = layers.get(neighborRank);
          return (
            neighbors.reduce(
              (sum, neighbor) => sum + positions.indexOf(neighbor),
              0,
            ) / neighbors.length
          );
        };

        return average(a) - average(b);
      });
    });
  }

  const maxRank = Math.max(0, ...rankKeys);
  const xPositions = evenlySpaced(
    maxRank + 1,
    MARGIN + NODE_RADIUS,
    WIDTH - MARGIN - NODE_RADIUS,
  );

  const positions = {};

  rankKeys.forEach((rank) => {
    const ids = layers.get(rank);
    const yPositions = evenlySpaced(
      ids.length,
      MARGIN + NODE_RADIUS,
      HEIGHT - MARGIN - NODE_RADIUS,
    );

    ids.forEach((id, index) => {
      positions[id] = { x: xPositions[rank], y: yPositions[index] };
    });
  });

  return positions;
}

export function getForceLayout(nodes, edges) {
  const positions = {};
  const count = nodes.length;
  const centerX = WIDTH / 2;
  const centerY = HEIGHT / 2;
  const initialRadius = Math.min(WIDTH, HEIGHT) * 0.32;

  // Deterministic circular starting positions.
  nodes.forEach((node, index) => {
    const angle = (2 * Math.PI * index) / Math.max(count, 1);
    positions[node.id] = {
      x: centerX + Math.cos(angle) * initialRadius,
      y: centerY + Math.sin(angle) * initialRadius,
    };
  });

  const area = WIDTH * HEIGHT;
  const idealDistance = Math.sqrt(area / Math.max(count, 1));
  const edgePairs = edges.filter(
    (edge) => positions[edge.source] && positions[edge.target],
  );

  let temperature = Math.min(WIDTH, HEIGHT) * 0.12;

  for (let iteration = 0; iteration < 160; iteration += 1) {
    const displacement = Object.fromEntries(
      nodes.map((node) => [node.id, { x: 0, y: 0 }]),
    );

    // Repulsive force between every pair of nodes.
    for (let i = 0; i < count; i += 1) {
      for (let j = i + 1; j < count; j += 1) {
        const a = positions[nodes[i].id];
        const b = positions[nodes[j].id];
        let dx = a.x - b.x;
        let dy = a.y - b.y;
        let distance = Math.hypot(dx, dy) || 0.01;

        const force = (idealDistance * idealDistance) / distance;
        dx = (dx / distance) * force;
        dy = (dy / distance) * force;

        displacement[nodes[i].id].x += dx;
        displacement[nodes[i].id].y += dy;
        displacement[nodes[j].id].x -= dx;
        displacement[nodes[j].id].y -= dy;
      }
    }

    // Attractive force along graph edges.
    edgePairs.forEach(({ source, target }) => {
      const a = positions[source];
      const b = positions[target];
      let dx = a.x - b.x;
      let dy = a.y - b.y;
      const distance = Math.hypot(dx, dy) || 0.01;

      const force = (distance * distance) / idealDistance;
      dx = (dx / distance) * force;
      dy = (dy / distance) * force;

      displacement[source].x -= dx;
      displacement[source].y -= dy;
      displacement[target].x += dx;
      displacement[target].y += dy;
    });

    nodes.forEach((node) => {
      const position = positions[node.id];
      const delta = displacement[node.id];
      const distance = Math.hypot(delta.x, delta.y) || 0.01;
      const movement = Math.min(distance, temperature);

      position.x += (delta.x / distance) * movement;
      position.y += (delta.y / distance) * movement;

      position.x = Math.max(
        MARGIN + NODE_RADIUS,
        Math.min(WIDTH - MARGIN - NODE_RADIUS, position.x),
      );
      position.y = Math.max(
        MARGIN + NODE_RADIUS,
        Math.min(HEIGHT - MARGIN - NODE_RADIUS, position.y),
      );
    });

    temperature *= 0.96;
  }

  return positions;
}

export function getHierarchicalLayout(nodes, edges) {
  const { outgoing, incoming } = createAdjacency(nodes, edges);
  const roots = nodes.filter((node) => incoming.get(node.id).length === 0);
  const rootIds =
    roots.length > 0 ? roots.map((node) => node.id) : [nodes[0]?.id];

  const depth = new Map();
  const visited = new Set();
  const queue = rootIds.filter(Boolean).map((id) => ({ id, level: 0 }));

  while (queue.length > 0) {
    const current = queue.shift();

    if (visited.has(current.id)) continue;
    visited.add(current.id);
    depth.set(current.id, current.level);

    outgoing.get(current.id).forEach((child) => {
      if (!visited.has(child)) {
        queue.push({ id: child, level: current.level + 1 });
      }
    });
  }

  // Include disconnected nodes and nodes not reached from any root.
  nodes.forEach((node) => {
    if (!depth.has(node.id)) {
      depth.set(node.id, 0);
    }
  });

  const levels = new Map();

  nodes.forEach((node) => {
    const level = depth.get(node.id);
    if (!levels.has(level)) levels.set(level, []);
    levels.get(level).push(node.id);
  });

  // Sort each level using a stable traversal order from its parents.
  const levelKeys = [...levels.keys()].sort((a, b) => a - b);
  const order = new Map();
  let nextOrder = 0;

  const visit = (id) => {
    if (order.has(id)) return;
    order.set(id, nextOrder++);

    outgoing.get(id).forEach((child) => visit(child));
  };

  rootIds.forEach(visit);
  nodes.forEach((node) => visit(node.id));

  const positions = {};
  const xPositions = evenlySpaced(
    levelKeys.length,
    MARGIN + NODE_RADIUS,
    WIDTH - MARGIN - NODE_RADIUS,
  );

  levelKeys.forEach((level, levelIndex) => {
    const ids = levels.get(level).sort((a, b) => order.get(a) - order.get(b));

    const yPositions = evenlySpaced(
      ids.length,
      MARGIN + NODE_RADIUS,
      HEIGHT - MARGIN - NODE_RADIUS,
    );

    ids.forEach((id, index) => {
      positions[id] = {
        x: xPositions[levelIndex],
        y: yPositions[index],
      };
    });
  });

  return positions;
}

function orientation(a, b, c) {
  return (b.y - a.y) * (c.x - b.x) - (b.x - a.x) * (c.y - b.y);
}

function segmentsIntersect(a, b, c, d) {
  const epsilon = 0.000001;
  const o1 = orientation(a, b, c);
  const o2 = orientation(a, b, d);
  const o3 = orientation(c, d, a);
  const o4 = orientation(c, d, b);

  return (
    ((o1 > epsilon && o2 < -epsilon) || (o1 < -epsilon && o2 > epsilon)) &&
    ((o3 > epsilon && o4 < -epsilon) || (o3 < -epsilon && o4 > epsilon))
  );
}

export function countEdgeCrossings(edges, positions) {
  let crossings = 0;

  for (let i = 0; i < edges.length; i += 1) {
    for (let j = i + 1; j < edges.length; j += 1) {
      const first = edges[i];
      const second = edges[j];

      const sharedNode = [first.source, first.target].some(
        (id) => id === second.source || id === second.target,
      );

      if (sharedNode) continue;

      const a = positions[first.source];
      const b = positions[first.target];
      const c = positions[second.source];
      const d = positions[second.target];

      if (!a || !b || !c || !d) continue;

      if (segmentsIntersect(a, b, c, d)) {
        crossings += 1;
      }
    }
  }

  return crossings;
}

const LAYOUTS = {
  Layered: getLayeredLayout,
  "Force-directed": getForceLayout,
  Hierarchical: getHierarchicalLayout,
};

export function App() {
  const [algorithm, setAlgorithm] = useState("Layered");
  const [selectedNode, setSelectedNode] = useState("start");
  const [revision, setRevision] = useState(0);

  const positions = useMemo(
    () => LAYOUTS[algorithm](INITIAL_NODES, INITIAL_EDGES),
    [algorithm, revision],
  );

  const crossings = useMemo(
    () => countEdgeCrossings(INITIAL_EDGES, positions),
    [positions],
  );

  const selected = INITIAL_NODES.find((node) => node.id === selectedNode);

  const incoming = INITIAL_EDGES.filter(
    (edge) => edge.target === selectedNode,
  ).map((edge) => INITIAL_NODES.find((node) => node.id === edge.source));

  const outgoing = INITIAL_EDGES.filter(
    (edge) => edge.source === selectedNode,
  ).map((edge) => INITIAL_NODES.find((node) => node.id === edge.target));

  const handleAlgorithmChange = (event) => {
    setAlgorithm(event.target.value);
  };

  return (
    <main
      style={{
        maxWidth: 1180,
        margin: "0 auto",
        padding: 24,
        fontFamily: "Inter, system-ui, sans-serif",
        color: "#172033",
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
          Graph visualization
        </p>
        <h1 style={{ fontSize: 28, margin: "0 0 8px" }}>
          Automatic Diagram Layout
        </h1>
        <p style={{ color: "#667085", margin: 0 }}>
          Compare graph arrangements and inspect node relationships.
        </p>
      </header>

      <section
        aria-label="Layout controls"
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "end",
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
          Layout algorithm
          <select
            aria-label="Layout algorithm"
            value={algorithm}
            onChange={handleAlgorithmChange}
            style={{
              minWidth: 190,
              padding: "10px 12px",
              border: "1px solid #cbd5e1",
              borderRadius: 8,
              background: "#fff",
              fontSize: 14,
            }}
          >
            <option value="Layered">Layered</option>
            <option value="Force-directed">Force-directed</option>
            <option value="Hierarchical">Hierarchical</option>
          </select>
        </label>

        <button
          type="button"
          onClick={() => setRevision((value) => value + 1)}
          style={{
            padding: "10px 16px",
            border: 0,
            borderRadius: 8,
            background: "#2563eb",
            color: "#fff",
            fontWeight: 700,
            cursor: "pointer",
          }}
        >
          Rearrange
        </button>

        <div
          aria-live="polite"
          style={{
            padding: "9px 13px",
            border: "1px solid #dbe3ef",
            borderRadius: 8,
            background: "#f8fafc",
            fontSize: 13,
          }}
        >
          <strong>Show edge crossings:</strong> <span>{crossings}</span>
        </div>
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
            gap: 12,
            flexWrap: "wrap",
            alignItems: "center",
            marginBottom: 12,
          }}
        >
          <div>
            <h2 style={{ fontSize: 17, margin: 0 }}>Diagram canvas</h2>
            <p style={{ color: "#667085", fontSize: 12, margin: "5px 0 0" }}>
              Select any node to inspect its connections.
            </p>
          </div>
          <span
            style={{
              fontSize: 12,
              color: "#475467",
              background: "#f1f5f9",
              padding: "6px 9px",
              borderRadius: 20,
            }}
          >
            {INITIAL_NODES.length} nodes · {INITIAL_EDGES.length} edges
          </span>
        </div>

        <div style={{ overflowX: "auto" }}>
          <svg
            role="img"
            aria-label={`${algorithm} graph layout`}
            viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
            style={{
              display: "block",
              width: "100%",
              minWidth: 700,
              background: "#f8fafc",
              borderRadius: 10,
            }}
          >
            <defs>
              <marker
                id="diagram-arrow"
                markerWidth="8"
                markerHeight="8"
                refX="6"
                refY="3"
                orient="auto"
              >
                <path d="M0,0 L0,6 L7,3 z" fill="#94a3b8" />
              </marker>
            </defs>

            {INITIAL_EDGES.map((edge, index) => {
              const source = positions[edge.source];
              const target = positions[edge.target];

              if (!source || !target) return null;

              const dx = target.x - source.x;
              const dy = target.y - source.y;
              const distance = Math.hypot(dx, dy) || 1;
              const offsetX = (dx / distance) * NODE_RADIUS;
              const offsetY = (dy / distance) * NODE_RADIUS;

              return (
                <line
                  key={`${edge.source}-${edge.target}-${index}`}
                  x1={source.x + offsetX}
                  y1={source.y + offsetY}
                  x2={target.x - offsetX}
                  y2={target.y - offsetY}
                  stroke="#94a3b8"
                  strokeWidth="2"
                  markerEnd="url(#diagram-arrow)"
                />
              );
            })}

            {INITIAL_NODES.map((node) => {
              const point = positions[node.id];
              const isSelected = selectedNode === node.id;

              return (
                <g
                  key={node.id}
                  role="button"
                  tabIndex={0}
                  aria-label={`${node.label} node`}
                  aria-pressed={isSelected}
                  onClick={() => setSelectedNode(node.id)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      setSelectedNode(node.id);
                    }
                  }}
                  style={{ cursor: "pointer", outline: "none" }}
                >
                  <circle
                    cx={point.x}
                    cy={point.y}
                    r={NODE_RADIUS}
                    fill={isSelected ? "#2563eb" : "#fff"}
                    stroke={isSelected ? "#1d4ed8" : "#64748b"}
                    strokeWidth={isSelected ? 3 : 2}
                  />
                  <text
                    x={point.x}
                    y={point.y + 4}
                    textAnchor="middle"
                    fontSize="10"
                    fontWeight="700"
                    fill={isSelected ? "#fff" : "#334155"}
                    pointerEvents="none"
                  >
                    {node.label.length > 11
                      ? `${node.label.slice(0, 10)}…`
                      : node.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </section>

      <section
        aria-label="Selected node details"
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: 12,
          marginTop: 16,
        }}
      >
        <div
          style={{
            border: "1px solid #dce2eb",
            borderRadius: 12,
            padding: 16,
          }}
        >
          <h2 style={{ fontSize: 16, margin: "0 0 12px" }}>Selected node</h2>
          <p style={{ margin: "0 0 6px", color: "#667085", fontSize: 12 }}>
            Label
          </p>
          <p style={{ margin: "0 0 12px", fontWeight: 700 }}>
            {selected?.label ?? "No node selected"}
          </p>
          <p style={{ margin: "0 0 6px", color: "#667085", fontSize: 12 }}>
            Node ID
          </p>
          <p style={{ margin: 0, fontWeight: 600 }}>{selected?.id ?? "—"}</p>
        </div>

        <div
          style={{
            border: "1px solid #dce2eb",
            borderRadius: 12,
            padding: 16,
          }}
        >
          <h2 style={{ fontSize: 16, margin: "0 0 12px" }}>
            Incoming connections
          </h2>
          {incoming.length ? (
            <ul style={{ margin: 0, paddingLeft: 20 }}>
              {incoming.map((node) => (
                <li key={node.id}>{node.label}</li>
              ))}
            </ul>
          ) : (
            <p style={{ color: "#667085", margin: 0 }}>No incoming edges</p>
          )}
        </div>

        <div
          style={{
            border: "1px solid #dce2eb",
            borderRadius: 12,
            padding: 16,
          }}
        >
          <h2 style={{ fontSize: 16, margin: "0 0 12px" }}>
            Outgoing connections
          </h2>
          {outgoing.length ? (
            <ul style={{ margin: 0, paddingLeft: 20 }}>
              {outgoing.map((node) => (
                <li key={node.id}>{node.label}</li>
              ))}
            </ul>
          ) : (
            <p style={{ color: "#667085", margin: 0 }}>No outgoing edges</p>
          )}
        </div>
      </section>
    </main>
  );
}
