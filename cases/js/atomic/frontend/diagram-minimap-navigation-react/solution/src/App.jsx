import React, { useMemo, useRef, useState } from "react";

const WORLD = { width: 1800, height: 1200 };
const VIEW = { width: 900, height: 600 };
const MIN_ZOOM = 0.6;
const MAX_ZOOM = 2.5;
const ZOOM_STEP = 0.2;
const MINIMAP = { width: 270, height: 180 };

const NODES = [
  { id: "start", label: "Start", x: 100, y: 180, width: 130, height: 70 },
  { id: "input", label: "Input", x: 390, y: 100, width: 130, height: 70 },
  { id: "validate", label: "Validate", x: 390, y: 360, width: 130, height: 70 },
  { id: "cache", label: "Cache", x: 700, y: 100, width: 130, height: 70 },
  { id: "database", label: "Database", x: 700, y: 360, width: 130, height: 70 },
  { id: "queue", label: "Queue", x: 1000, y: 230, width: 130, height: 70 },
  { id: "worker", label: "Worker", x: 1280, y: 100, width: 130, height: 70 },
  { id: "report", label: "Report", x: 1280, y: 430, width: 130, height: 70 },
  { id: "archive", label: "Archive", x: 1580, y: 260, width: 130, height: 70 },
];

const EDGES = [
  ["start", "input"],
  ["start", "validate"],
  ["input", "cache"],
  ["validate", "database"],
  ["cache", "queue"],
  ["database", "queue"],
  ["queue", "worker"],
  ["queue", "report"],
  ["worker", "archive"],
  ["report", "archive"],
];

export function getViewportSize(zoom) {
  return {
    width: VIEW.width / zoom,
    height: VIEW.height / zoom,
  };
}

export function clampViewport(x, y, zoom) {
  const size = getViewportSize(zoom);

  return {
    x: Math.max(0, Math.min(WORLD.width - size.width, x)),
    y: Math.max(0, Math.min(WORLD.height - size.height, y)),
  };
}

export function getMinimapPoint(event, svgElement) {
  const rect = svgElement.getBoundingClientRect();

  const clientX = event.clientX ?? event.nativeEvent?.clientX ?? 0;
  const clientY = event.clientY ?? event.nativeEvent?.clientY ?? 0;

  const relativeX =
    rect.width > 0
      ? (clientX - rect.left) / rect.width
      : (event.nativeEvent?.offsetX ?? event.offsetX ?? 0) / MINIMAP.width;

  const relativeY =
    rect.height > 0
      ? (clientY - rect.top) / rect.height
      : (event.nativeEvent?.offsetY ?? event.offsetY ?? 0) / MINIMAP.height;

  return {
    x: Math.max(0, Math.min(1, relativeX)) * WORLD.width,
    y: Math.max(0, Math.min(1, relativeY)) * WORLD.height,
  };
}

function getNodeCenter(node) {
  return {
    x: node.x + node.width / 2,
    y: node.y + node.height / 2,
  };
}

function getNode(id) {
  return NODES.find((node) => node.id === id);
}

function getEdgePoints(edge) {
  const source = getNode(edge[0]);
  const target = getNode(edge[1]);

  if (!source || !target) return null;

  const a = getNodeCenter(source);
  const b = getNodeCenter(target);
  const middleX = (a.x + b.x) / 2;

  return `M ${a.x} ${a.y} L ${middleX} ${a.y} L ${middleX} ${b.y} L ${b.x} ${b.y}`;
}

export function App() {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 180, y: 120 });
  const dragRef = useRef(null);

  const viewportSize = useMemo(() => getViewportSize(zoom), [zoom]);

  const viewport = useMemo(
    () => clampViewport(pan.x, pan.y, zoom),
    [pan, zoom],
  );

  const zoomLabel = `${Math.round(zoom * 100)}%`;

  const updatePan = (x, y) => {
    setPan(clampViewport(x, y, zoom));
  };

  const zoomTo = (nextZoom) => {
    const boundedZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, nextZoom));

    const centerX = pan.x + viewportSize.width / 2;
    const centerY = pan.y + viewportSize.height / 2;
    const nextSize = getViewportSize(boundedZoom);

    setZoom(boundedZoom);
    setPan(
      clampViewport(
        centerX - nextSize.width / 2,
        centerY - nextSize.height / 2,
        boundedZoom,
      ),
    );
  };

  const resetView = () => {
    setZoom(1);
    setPan({ x: 180, y: 120 });
  };

  const getMinimapPointFromEvent = (event) =>
    getMinimapPoint(event, event.currentTarget);

  const moveViewportToPoint = (point, offset) => {
    updatePan(point.x - offset.x, point.y - offset.y);
  };

  const handleMinimapPointerDown = (event) => {
    const point = getMinimapPointFromEvent(event);
    const insideViewport =
      point.x >= viewport.x &&
      point.x <= viewport.x + viewportSize.width &&
      point.y >= viewport.y &&
      point.y <= viewport.y + viewportSize.height;

    const offset = insideViewport
      ? { x: point.x - viewport.x, y: point.y - viewport.y }
      : {
          x: viewportSize.width / 2,
          y: viewportSize.height / 2,
        };

    dragRef.current = offset;
    moveViewportToPoint(point, offset);

    event.currentTarget.setPointerCapture?.(event.pointerId);
  };

  const handleMinimapPointerMove = (event) => {
    if (!dragRef.current) return;

    const point = getMinimapPointFromEvent(event);
    moveViewportToPoint(point, dragRef.current);
  };

  const handleMinimapPointerUp = (event) => {
    dragRef.current = null;
    event.currentTarget.releasePointerCapture?.(event.pointerId);
  };

  const handleViewportKeyDown = (event) => {
    const step = 40;

    const movement = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    };

    const direction = movement[event.key];
    if (!direction) return;

    event.preventDefault();
    updatePan(viewport.x + direction[0], viewport.y + direction[1]);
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
      <header style={{ marginBottom: 20 }}>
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
          Canvas navigation
        </p>
        <h1 style={{ fontSize: 28, margin: "0 0 8px" }}>
          Diagram Minimap Navigation
        </h1>
        <p style={{ color: "#667085", margin: 0 }}>
          Navigate a large diagram using its minimap and zoom controls.
        </p>
      </header>

      <section
        aria-label="Zoom controls"
        style={{
          display: "flex",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 10,
          marginBottom: 16,
        }}
      >
        <button
          type="button"
          onClick={() => zoomTo(zoom + ZOOM_STEP)}
          disabled={zoom >= MAX_ZOOM}
          style={buttonStyle}
        >
          Zoom in
        </button>

        <button
          type="button"
          onClick={() => zoomTo(zoom - ZOOM_STEP)}
          disabled={zoom <= MIN_ZOOM}
          style={buttonStyle}
        >
          Zoom out
        </button>

        <button type="button" onClick={resetView} style={buttonStyle}>
          Reset view
        </button>

        <span
          aria-live="polite"
          style={{
            padding: "8px 12px",
            background: "#eff6ff",
            color: "#1d4ed8",
            borderRadius: 8,
            fontSize: 13,
            fontWeight: 700,
          }}
        >
          Zoom: {zoomLabel}
        </span>
      </section>

      <section
        style={{
          display: "grid",
          gridTemplateColumns: "minmax(0, 1fr) 290px",
          gap: 16,
          alignItems: "start",
        }}
      >
        <div
          style={{
            border: "1px solid #dce2eb",
            borderRadius: 14,
            padding: 14,
            minWidth: 0,
          }}
        >
          <div style={{ marginBottom: 10 }}>
            <h2 style={{ fontSize: 17, margin: 0 }}>Main canvas</h2>
            <p style={{ color: "#667085", fontSize: 12, margin: "5px 0 0" }}>
              Drag the minimap viewport to navigate this canvas.
            </p>
          </div>

          <svg
            role="img"
            aria-label="Main diagram canvas"
            viewBox={`${viewport.x} ${viewport.y} ${viewportSize.width} ${viewportSize.height}`}
            style={{
              display: "block",
              width: "100%",
              aspectRatio: "3 / 2",
              background: "#f8fafc",
              borderRadius: 10,
              border: "1px solid #e2e8f0",
            }}
          >
            <defs>
              <pattern
                id="main-canvas-grid"
                width="40"
                height="40"
                patternUnits="userSpaceOnUse"
              >
                <path
                  d="M 40 0 L 0 0 0 40"
                  fill="none"
                  stroke="#e8edf4"
                  strokeWidth="1"
                />
              </pattern>
              <marker
                id="main-canvas-arrow"
                markerWidth="8"
                markerHeight="8"
                refX="6"
                refY="3"
                orient="auto"
              >
                <path d="M0,0 L0,6 L7,3 z" fill="#94a3b8" />
              </marker>
            </defs>

            <rect
              x="0"
              y="0"
              width={WORLD.width}
              height={WORLD.height}
              fill="url(#main-canvas-grid)"
            />

            {EDGES.map((edge) => (
              <path
                key={edge.join("-")}
                d={getEdgePoints(edge)}
                fill="none"
                stroke="#94a3b8"
                strokeWidth="4"
                markerEnd="url(#main-canvas-arrow)"
              />
            ))}

            {NODES.map((node) => (
              <g key={node.id}>
                <rect
                  x={node.x}
                  y={node.y}
                  width={node.width}
                  height={node.height}
                  rx="10"
                  fill="#fff"
                  stroke="#64748b"
                  strokeWidth="2"
                />
                <text
                  x={node.x + node.width / 2}
                  y={node.y + node.height / 2 + 5}
                  textAnchor="middle"
                  fontSize="16"
                  fontWeight="700"
                  fill="#334155"
                >
                  {node.label}
                </text>
              </g>
            ))}
          </svg>
        </div>

        <aside
          style={{
            border: "1px solid #dce2eb",
            borderRadius: 14,
            padding: 14,
          }}
        >
          <h2 style={{ fontSize: 17, margin: "0 0 5px" }}>Diagram minimap</h2>
          <p style={{ color: "#667085", fontSize: 12, margin: "0 0 12px" }}>
            Drag the highlighted viewport or click anywhere to navigate.
          </p>

          <svg
            role="application"
            aria-label="Diagram minimap"
            viewBox={`0 0 ${WORLD.width} ${WORLD.height}`}
            onPointerDown={handleMinimapPointerDown}
            onPointerMove={handleMinimapPointerMove}
            onPointerUp={handleMinimapPointerUp}
            onPointerCancel={handleMinimapPointerUp}
            style={{
              display: "block",
              width: "100%",
              height: "auto",
              background: "#f1f5f9",
              border: "1px solid #cbd5e1",
              borderRadius: 8,
              touchAction: "none",
              cursor: "crosshair",
            }}
          >
            {EDGES.map((edge) => {
              const source = getNode(edge[0]);
              const target = getNode(edge[1]);
              const a = getNodeCenter(source);
              const b = getNodeCenter(target);

              return (
                <line
                  key={`mini-${edge.join("-")}`}
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  stroke="#94a3b8"
                  strokeWidth="9"
                />
              );
            })}

            {NODES.map((node) => (
              <rect
                key={`mini-${node.id}`}
                x={node.x}
                y={node.y}
                width={node.width}
                height={node.height}
                rx="12"
                fill="#64748b"
              />
            ))}

            <rect
              x={viewport.x}
              y={viewport.y}
              width={viewportSize.width}
              height={viewportSize.height}
              fill="#3b82f6"
              fillOpacity="0.13"
              stroke="#2563eb"
              strokeWidth="10"
              role="slider"
              aria-label="Current viewport"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(
                (viewport.x / (WORLD.width - viewportSize.width || 1)) * 100,
              )}
              aria-valuetext={`Viewport at ${Math.round(
                viewport.x,
              )}, ${Math.round(viewport.y)}; zoom ${zoomLabel}`}
              tabIndex={0}
              onKeyDown={handleViewportKeyDown}
              style={{ cursor: "grab", outline: "none" }}
            />
          </svg>

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              marginTop: 10,
              color: "#667085",
              fontSize: 11,
            }}
          >
            <span>Full diagram</span>
            <span>{NODES.length} nodes</span>
          </div>
        </aside>
      </section>

      <p
        role="status"
        aria-live="polite"
        style={{ color: "#475467", fontSize: 13, marginTop: 14 }}
      >
        Viewport position: {Math.round(viewport.x)}, {Math.round(viewport.y)}.
        Visible area: {Math.round(viewportSize.width)} ×{" "}
        {Math.round(viewportSize.height)}. Zoom: {zoomLabel}.
      </p>
    </main>
  );
}

const buttonStyle = {
  padding: "9px 14px",
  border: "1px solid #cbd5e1",
  borderRadius: 8,
  background: "#fff",
  color: "#344054",
  fontWeight: 600,
  cursor: "pointer",
};
