import React, { useMemo, useState } from "react";

const INITIAL_CELLS = [
  { id: "A2", label: "Quantity", value: "12" },
  { id: "B2", label: "Unit Price", value: "25" },
  { id: "C2", label: "Revenue", value: "=A2*B2" },
  { id: "D2", label: "Tax Rate", value: "0.08" },
  { id: "E2", label: "Tax", value: "=C2*D2" },
  { id: "F2", label: "Total", value: "=C2+E2" },
];

const NODE_POSITIONS = {
  A2: { x: 100, y: 100 },
  B2: { x: 100, y: 270 },
  C2: { x: 350, y: 185 },
  D2: { x: 350, y: 365 },
  E2: { x: 600, y: 275 },
  F2: { x: 850, y: 185 },
};

const COLORS = {
  ink: "#172033",
  muted: "#667085",
  border: "#dce2eb",
  panel: "#f8fafc",
  blue: "#2563eb",
  blueLight: "#dbeafe",
  green: "#15803d",
  greenLight: "#dcfce7",
  orange: "#c2410c",
  orangeLight: "#ffedd5",
};

export function getCellReferences(formula) {
  if (typeof formula !== "string" || !formula.startsWith("=")) {
    return [];
  }

  const matches = formula.match(/\$?[A-Z]{1,3}\$?\d+/g) || [];
  return [
    ...new Set(matches.map((reference) => reference.replaceAll("$", ""))),
  ];
}

export function buildDependencyGraph(cells) {
  const cellIds = new Set(cells.map((cell) => cell.id));
  const upstream = {};
  const downstream = {};

  cells.forEach((cell) => {
    upstream[cell.id] = getCellReferences(cell.value).filter((id) =>
      cellIds.has(id),
    );
    downstream[cell.id] = [];
  });

  Object.entries(upstream).forEach(([formulaCell, references]) => {
    references.forEach((reference) => {
      downstream[reference].push(formulaCell);
    });
  });

  return { upstream, downstream };
}

function traverse(start, adjacency) {
  const visited = new Set();
  const queue = [...(adjacency[start] || [])];

  while (queue.length) {
    const current = queue.shift();

    if (visited.has(current)) continue;
    visited.add(current);
    queue.push(...(adjacency[current] || []));
  }

  return [...visited];
}

export function App() {
  const [cells] = useState(INITIAL_CELLS);
  const [selectedCell, setSelectedCell] = useState("F2");
  const [view, setView] = useState("all");
  const [search, setSearch] = useState("");

  const graph = useMemo(() => buildDependencyGraph(cells), [cells]);

  const selected = cells.find((cell) => cell.id === selectedCell);

  const upstream = selectedCell ? traverse(selectedCell, graph.upstream) : [];

  const downstream = selectedCell
    ? traverse(selectedCell, graph.downstream)
    : [];

  const visibleCells = cells.filter((cell) => {
    const query = search.trim().toLowerCase();
    return (
      !query ||
      cell.id.toLowerCase().includes(query) ||
      cell.label.toLowerCase().includes(query)
    );
  });

  const highlightedNodes = useMemo(() => {
    if (!selectedCell || view === "all") {
      return new Set(cells.map((cell) => cell.id));
    }

    if (view === "upstream") {
      return new Set([selectedCell, ...upstream]);
    }

    return new Set([selectedCell, ...downstream]);
  }, [cells, selectedCell, view, upstream.join(","), downstream.join(",")]);

  const edges = cells.flatMap((cell) =>
    (graph.upstream[cell.id] || []).map((source) => ({
      from: source,
      to: cell.id,
      id: `${source}-${cell.id}`,
    })),
  );

  const visibleEdges = edges.filter(
    (edge) => highlightedNodes.has(edge.from) && highlightedNodes.has(edge.to),
  );

  const directInputs = selectedCell ? graph.upstream[selectedCell] || [] : [];
  const directDependents = selectedCell
    ? graph.downstream[selectedCell] || []
    : [];

  const selectCell = (id) => {
    setSelectedCell(id);
    setView("all");
  };

  const buttonStyle = (active) => ({
    border: `1px solid ${active ? COLORS.blue : COLORS.border}`,
    background: active ? COLORS.blueLight : "#fff",
    color: active ? COLORS.blue : COLORS.ink,
    borderRadius: 8,
    padding: "9px 13px",
    cursor: "pointer",
    fontWeight: 600,
  });

  const renderCellList = (ids, emptyMessage) =>
    ids.length ? (
      <div style={{ display: "flex", flexWrap: "wrap", gap: 7 }}>
        {ids.map((id) => {
          const cell = cells.find((item) => item.id === id);
          return (
            <button
              key={id}
              type="button"
              onClick={() => selectCell(id)}
              style={buttonStyle(false)}
            >
              {id} · {cell?.label}
            </button>
          );
        })}
      </div>
    ) : (
      <p style={{ color: COLORS.muted, margin: "8px 0 0" }}>{emptyMessage}</p>
    );

  return (
    <main
      style={{
        maxWidth: 1180,
        margin: "0 auto",
        padding: 24,
        color: COLORS.ink,
        fontFamily: "Inter, system-ui, sans-serif",
      }}
    >
      <header style={{ marginBottom: 22 }}>
        <p
          style={{
            color: COLORS.blue,
            fontSize: 12,
            fontWeight: 700,
            letterSpacing: 1.2,
            textTransform: "uppercase",
            marginBottom: 8,
          }}
        >
          Spreadsheet intelligence
        </p>
        <h1 style={{ fontSize: 28, margin: "0 0 8px" }}>
          Formula Dependency Explainer
        </h1>
        <p style={{ color: COLORS.muted, margin: 0 }}>
          Explore how spreadsheet cells connect and affect one another.
        </p>
      </header>

      <section
        style={{
          display: "grid",
          gridTemplateColumns: "minmax(0, 1fr) 280px",
          gap: 18,
          alignItems: "start",
        }}
      >
        <div
          style={{
            border: `1px solid ${COLORS.border}`,
            borderRadius: 14,
            padding: 16,
            minWidth: 0,
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              gap: 12,
              flexWrap: "wrap",
              alignItems: "center",
              marginBottom: 16,
            }}
          >
            <div>
              <h2 style={{ fontSize: 17, margin: 0 }}>Dependency graph</h2>
              <p
                style={{ color: COLORS.muted, fontSize: 12, margin: "5px 0 0" }}
              >
                Arrows point from inputs to dependent formulas.
              </p>
            </div>
            <div style={{ display: "flex", gap: 7, flexWrap: "wrap" }}>
              <button
                type="button"
                style={buttonStyle(view === "all")}
                aria-pressed={view === "all"}
                onClick={() => setView("all")}
              >
                Show all
              </button>
              <button
                type="button"
                style={buttonStyle(view === "upstream")}
                aria-pressed={view === "upstream"}
                onClick={() => setView("upstream")}
                disabled={!selectedCell}
              >
                Show upstream
              </button>
              <button
                type="button"
                style={buttonStyle(view === "downstream")}
                aria-pressed={view === "downstream"}
                onClick={() => setView("downstream")}
                disabled={!selectedCell}
              >
                Show downstream
              </button>
            </div>
          </div>

          <div style={{ overflowX: "auto" }}>
            <svg
              viewBox="0 0 1000 460"
              role="img"
              aria-label="Formula dependency graph"
              style={{
                display: "block",
                width: "100%",
                minWidth: 700,
                background: COLORS.panel,
                borderRadius: 10,
              }}
            >
              <defs>
                <marker
                  id="dependency-arrow"
                  markerWidth="8"
                  markerHeight="8"
                  refX="6"
                  refY="3"
                  orient="auto"
                >
                  <path d="M0,0 L0,6 L7,3 z" fill={COLORS.blue} />
                </marker>
              </defs>

              {visibleEdges.map((edge) => {
                const from = NODE_POSITIONS[edge.from];
                const to = NODE_POSITIONS[edge.to];
                const active = highlightedNodes.has(edge.from);

                return (
                  <line
                    key={edge.id}
                    x1={from.x + 65}
                    y1={from.y}
                    x2={to.x - 65}
                    y2={to.y}
                    stroke={active ? COLORS.blue : COLORS.border}
                    strokeWidth="2.5"
                    markerEnd="url(#dependency-arrow)"
                  />
                );
              })}

              {cells.map((cell) => {
                const position = NODE_POSITIONS[cell.id];
                const isSelected = selectedCell === cell.id;
                const isVisible = highlightedNodes.has(cell.id);
                const isFormula = cell.value.startsWith("=");

                return (
                  <g
                    key={cell.id}
                    opacity={isVisible ? 1 : 0.18}
                    onClick={() => selectCell(cell.id)}
                    style={{ cursor: "pointer" }}
                  >
                    <rect
                      x={position.x - 65}
                      y={position.y - 43}
                      width="130"
                      height="86"
                      rx="12"
                      fill={
                        isSelected
                          ? COLORS.blueLight
                          : isFormula
                            ? "#fff"
                            : "#f0fdf4"
                      }
                      stroke={isSelected ? COLORS.blue : COLORS.border}
                      strokeWidth={isSelected ? 3 : 1.5}
                    />
                    <text
                      x={position.x}
                      y={position.y - 15}
                      textAnchor="middle"
                      fontSize="13"
                      fontWeight="700"
                      fill={COLORS.ink}
                    >
                      {cell.id}
                    </text>
                    <text
                      x={position.x}
                      y={position.y + 5}
                      textAnchor="middle"
                      fontSize="12"
                      fill={COLORS.muted}
                    >
                      {cell.label}
                    </text>
                    <text
                      x={position.x}
                      y={position.y + 25}
                      textAnchor="middle"
                      fontSize="11"
                      fill={isFormula ? COLORS.blue : COLORS.green}
                    >
                      {cell.value}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <div style={{ marginTop: 14 }}>
            <p style={{ fontSize: 12, color: COLORS.muted, margin: "0 0 9px" }}>
              Select a cell
            </p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 7 }}>
              {cells.map((cell) => (
                <button
                  type="button"
                  key={cell.id}
                  onClick={() => selectCell(cell.id)}
                  aria-pressed={selectedCell === cell.id}
                  style={buttonStyle(selectedCell === cell.id)}
                >
                  {cell.id} · {cell.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <aside
          style={{
            border: `1px solid ${COLORS.border}`,
            borderRadius: 14,
            padding: 16,
            background: "#fff",
          }}
        >
          <h2 style={{ fontSize: 17, margin: "0 0 14px" }}>Cell explorer</h2>

          <label
            htmlFor="cell-search"
            style={{
              display: "block",
              fontSize: 12,
              fontWeight: 600,
              marginBottom: 6,
            }}
          >
            Search cells
          </label>
          <input
            id="cell-search"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search cell or label"
            style={{
              boxSizing: "border-box",
              width: "100%",
              border: `1px solid ${COLORS.border}`,
              borderRadius: 8,
              padding: 10,
              marginBottom: 8,
            }}
          />

          {search.trim() && (
            <div
              style={{
                border: `1px solid ${COLORS.border}`,
                borderRadius: 8,
                padding: 8,
                marginBottom: 14,
              }}
            >
              {visibleCells.length ? (
                visibleCells.map((cell) => (
                  <button
                    key={cell.id}
                    type="button"
                    onClick={() => selectCell(cell.id)}
                    style={{
                      display: "block",
                      width: "100%",
                      border: 0,
                      background: "transparent",
                      textAlign: "left",
                      padding: 7,
                      cursor: "pointer",
                      color: COLORS.ink,
                    }}
                  >
                    {cell.id} · {cell.label}
                  </button>
                ))
              ) : (
                <p style={{ margin: 4, color: COLORS.muted }}>
                  No matching cells found.
                </p>
              )}
            </div>
          )}

          {selected ? (
            <>
              <div
                style={{
                  background: COLORS.panel,
                  borderRadius: 10,
                  padding: 12,
                  marginBottom: 16,
                }}
              >
                <p style={{ color: COLORS.muted, fontSize: 12, margin: 0 }}>
                  Selected cell
                </p>
                <h3 style={{ fontSize: 21, margin: "4px 0" }}>{selected.id}</h3>
                <p style={{ margin: 0, fontWeight: 600 }}>{selected.label}</p>
                <p
                  style={{
                    color: selected.value.startsWith("=")
                      ? COLORS.blue
                      : COLORS.green,
                    overflowWrap: "anywhere",
                    marginBottom: 0,
                  }}
                >
                  {selected.value}
                </p>
              </div>

              <section style={{ marginBottom: 17 }}>
                <h3 style={{ fontSize: 13, margin: "0 0 8px" }}>
                  Direct dependencies
                </h3>
                {renderCellList(directInputs, "No direct dependencies.")}
              </section>

              <section style={{ marginBottom: 17 }}>
                <h3 style={{ fontSize: 13, margin: "0 0 8px" }}>
                  Direct dependents
                </h3>
                {renderCellList(directDependents, "No direct dependents.")}
              </section>

              <section style={{ marginBottom: 17 }}>
                <h3 style={{ fontSize: 13, margin: "0 0 8px" }}>
                  All upstream cells
                </h3>
                {renderCellList(upstream, "No upstream dependencies.")}
              </section>

              <section>
                <h3 style={{ fontSize: 13, margin: "0 0 8px" }}>
                  All downstream cells
                </h3>
                {renderCellList(downstream, "No downstream dependents.")}
              </section>
            </>
          ) : (
            <p style={{ color: COLORS.muted }}>
              Select a cell to inspect its dependencies.
            </p>
          )}
        </aside>
      </section>

      <footer
        style={{
          display: "flex",
          gap: 8,
          flexWrap: "wrap",
          color: COLORS.muted,
          fontSize: 12,
          marginTop: 16,
        }}
      >
        <span>{cells.length} cells</span>
        <span>·</span>
        <span>{edges.length} dependency relationships</span>
        <span>·</span>
        <span>
          {cells.filter((cell) => cell.value.startsWith("=")).length} formulas
        </span>
      </footer>
    </main>
  );
}
