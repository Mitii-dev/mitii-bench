import React, { useMemo, useState } from "react";

const FLOORS = [
  { id: "F1", name: "Floor 1" },
  { id: "F2", name: "Floor 2" },
];

const NODES = [
  { id: "F1-L", floorId: "F1", label: "Lobby", x: 15, y: 25 },
  { id: "F1-A", floorId: "F1", label: "Main Corridor", x: 50, y: 25 },
  { id: "F1-C", floorId: "F1", label: "Cafe", x: 85, y: 25 },
  { id: "F1-S", floorId: "F1", label: "Stairwell", x: 15, y: 75 },
  { id: "F1-E", floorId: "F1", label: "Elevator", x: 50, y: 75 },
  { id: "F1-R", floorId: "F1", label: "Restroom", x: 85, y: 75 },
  { id: "F2-M", floorId: "F2", label: "Meeting Room", x: 15, y: 25 },
  { id: "F2-B", floorId: "F2", label: "Upper Corridor", x: 50, y: 25 },
  { id: "F2-O", floorId: "F2", label: "Office", x: 85, y: 25 },
  { id: "F2-S", floorId: "F2", label: "Stairwell", x: 15, y: 75 },
  { id: "F2-E", floorId: "F2", label: "Elevator", x: 50, y: 75 },
  { id: "F2-R", floorId: "F2", label: "Restroom", x: 85, y: 75 },
];

const VERTICAL_CONNECTIONS = [
  { from: "F1-E", to: "F2-E", type: "Elevator", accessible: true },
  { from: "F1-S", to: "F2-S", type: "Stairs", accessible: false },
];

const INITIAL_POIS = [
  { id: "poi-1", name: "Main Entrance", category: "Entrance", nodeId: "F1-L" },
  { id: "poi-2", name: "Cafe", category: "Food", nodeId: "F1-C" },
  {
    id: "poi-3",
    name: "First Floor Restroom",
    category: "Restroom",
    nodeId: "F1-R",
  },
  {
    id: "poi-4",
    name: "Meeting Room",
    category: "Meeting Room",
    nodeId: "F2-M",
  },
  { id: "poi-5", name: "Office", category: "Office", nodeId: "F2-O" },
  {
    id: "poi-6",
    name: "Second Floor Restroom",
    category: "Restroom",
    nodeId: "F2-R",
  },
];

const CATEGORIES = [
  "Entrance",
  "Restroom",
  "Food",
  "Office",
  "Meeting Room",
  "Other",
];

function buildGraph() {
  const graph = Object.fromEntries(NODES.map((node) => [node.id, []]));

  for (const node of NODES) {
    for (const other of NODES) {
      if (node.floorId !== other.floorId) continue;

      const distance = Math.abs(node.x - other.x) + Math.abs(node.y - other.y);

      if (distance === 35 || distance === 50) {
        graph[node.id].push({
          nodeId: other.id,
          connector: null,
          accessible: true,
        });
      }
    }
  }

  for (const connector of VERTICAL_CONNECTIONS) {
    graph[connector.from].push({
      nodeId: connector.to,
      connector: connector.type,
      accessible: connector.accessible,
    });

    graph[connector.to].push({
      nodeId: connector.from,
      connector: connector.type,
      accessible: connector.accessible,
    });
  }

  return graph;
}

const GRAPH = buildGraph();

function findRoute(startNodeId, destinationNodeId, accessible) {
  if (!startNodeId || !destinationNodeId) return null;
  if (startNodeId === destinationNodeId) return [startNodeId];

  const queue = [[startNodeId]];
  const visited = new Set([startNodeId]);

  while (queue.length > 0) {
    const path = queue.shift();
    const currentNodeId = path[path.length - 1];

    for (const edge of GRAPH[currentNodeId] || []) {
      if (accessible && !edge.accessible) continue;
      if (visited.has(edge.nodeId)) continue;

      const nextPath = [...path, edge.nodeId];

      if (edge.nodeId === destinationNodeId) {
        return nextPath;
      }

      visited.add(edge.nodeId);
      queue.push(nextPath);
    }
  }

  return null;
}

function getNode(nodeId) {
  return NODES.find((node) => node.id === nodeId);
}

function getConnectorBetween(fromId, toId) {
  return VERTICAL_CONNECTIONS.find(
    (connector) =>
      (connector.from === fromId && connector.to === toId) ||
      (connector.from === toId && connector.to === fromId),
  );
}

function App() {
  const [activeFloor, setActiveFloor] = useState("F1");
  const [pois, setPois] = useState(INITIAL_POIS);
  const [poiName, setPoiName] = useState("");
  const [poiCategory, setPoiCategory] = useState("Other");
  const [poiNode, setPoiNode] = useState("F1-A");
  const [formError, setFormError] = useState("");

  const [routeStart, setRouteStart] = useState("poi-1");
  const [routeDestination, setRouteDestination] = useState("poi-5");
  const [accessible, setAccessible] = useState(true);
  const [route, setRoute] = useState(null);
  const [routeError, setRouteError] = useState("");

  const occupiedNodeIds = useMemo(
    () => new Set(pois.map((poi) => poi.nodeId)),
    [pois],
  );

  const availableNodes = NODES.filter((node) => !occupiedNodeIds.has(node.id));

  const activeFloorNodes = NODES.filter((node) => node.floorId === activeFloor);

  const routeNodeIds = new Set(route?.path || []);

  function addPoi(event) {
    event.preventDefault();

    const name = poiName.trim();

    if (!name) {
      setFormError("Enter a name for this point of interest.");
      return;
    }

    if (pois.some((poi) => poi.name.toLowerCase() === name.toLowerCase())) {
      setFormError("A point of interest with this name already exists.");
      return;
    }

    if (occupiedNodeIds.has(poiNode)) {
      setFormError("This map node already has a point of interest.");
      return;
    }

    const newPoi = {
      id: `poi-${Date.now()}`,
      name,
      category: poiCategory,
      nodeId: poiNode,
    };

    setPois((current) => [...current, newPoi]);
    setPoiName("");
    setFormError("");
  }

  function calculateRoute() {
    const startPoi = pois.find((poi) => poi.id === routeStart);
    const destinationPoi = pois.find((poi) => poi.id === routeDestination);

    if (!startPoi || !destinationPoi) {
      setRoute(null);
      setRouteError("Select a valid starting point and destination.");
      return;
    }

    if (startPoi.id === destinationPoi.id) {
      setRoute(null);
      setRouteError("Choose different starting and destination points.");
      return;
    }

    const path = findRoute(startPoi.nodeId, destinationPoi.nodeId, accessible);

    if (!path) {
      setRoute(null);
      setRouteError(
        accessible
          ? "No accessible route connects these locations."
          : "No route connects these locations.",
      );
      return;
    }

    setRoute({
      path,
      startName: startPoi.name,
      destinationName: destinationPoi.name,
      accessible,
    });
    setRouteError("");
  }

  function selectPoi(poi) {
    setActiveFloor(getNode(poi.nodeId).floorId);
  }

  function renderFloorMap() {
    const floorEdges = activeFloorNodes.flatMap((node) =>
      GRAPH[node.id]
        .filter((edge) => getNode(edge.nodeId)?.floorId === activeFloor)
        .filter((edge) => node.id < edge.nodeId)
        .map((edge) => ({
          from: node,
          to: getNode(edge.nodeId),
        })),
    );

    return (
      <div
        data-testid="floor-map"
        style={{
          position: "relative",
          height: 300,
          border: "1px solid #cbd5e1",
          borderRadius: 12,
          background: "#f8fafc",
          overflow: "hidden",
        }}
      >
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            pointerEvents: "none",
          }}
          aria-hidden="true"
        >
          {floorEdges.map(({ from, to }) => (
            <line
              key={`${from.id}-${to.id}`}
              x1={from.x}
              y1={from.y}
              x2={to.x}
              y2={to.y}
              stroke="#94a3b8"
              strokeWidth="1.5"
            />
          ))}
        </svg>

        {activeFloorNodes.map((node) => {
          const poi = pois.find((item) => item.nodeId === node.id);
          const isOnRoute = routeNodeIds.has(node.id);

          return (
            <button
              key={node.id}
              type="button"
              data-testid="map-node"
              aria-label={`${node.label}${poi ? `, ${poi.name}` : ""}`}
              title={`${node.label}${poi ? ` — ${poi.name}` : ""}`}
              style={{
                position: "absolute",
                left: `${node.x}%`,
                top: `${node.y}%`,
                transform: "translate(-50%, -50%)",
                width: 112,
                minHeight: 58,
                padding: 7,
                borderRadius: 9,
                border: isOnRoute ? "2px solid #2563eb" : "1px solid #94a3b8",
                background: isOnRoute ? "#dbeafe" : poi ? "#ecfdf5" : "#fff",
                color: "#0f172a",
                cursor: "default",
                zIndex: 1,
              }}
            >
              <span style={{ display: "block", fontSize: 12, fontWeight: 700 }}>
                {node.label}
              </span>
              <span style={{ display: "block", fontSize: 10 }}>
                {poi ? poi.name : "Available"}
              </span>
              {isOnRoute && (
                <span
                  style={{ display: "block", fontSize: 10, color: "#1d4ed8" }}
                >
                  Route
                </span>
              )}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <main
      data-testid="indoor-wayfinding-editor"
      style={{
        maxWidth: 1100,
        margin: "0 auto",
        padding: 24,
        color: "#172033",
        fontFamily: "Arial, sans-serif",
      }}
    >
      <header style={{ marginBottom: 24 }}>
        <h1 style={{ margin: 0 }}>Indoor Wayfinding Map Editor</h1>
        <p style={{ color: "#64748b" }}>
          Manage building locations and plan routes between floors.
        </p>
      </header>

      <section style={{ marginBottom: 28 }}>
        <h2>Floor plan</h2>

        <label htmlFor="floor-selector">Active floor</label>
        <select
          id="floor-selector"
          data-testid="floor-selector"
          value={activeFloor}
          onChange={(event) => setActiveFloor(event.target.value)}
          style={{ display: "block", margin: "8px 0 14px", padding: 8 }}
        >
          {FLOORS.map((floor) => (
            <option key={floor.id} value={floor.id}>
              {floor.name}
            </option>
          ))}
        </select>

        {renderFloorMap()}

        <p style={{ fontSize: 12, color: "#64748b" }}>
          Green nodes contain POIs. Blue nodes belong to the current route.
          Elevators connect floors accessibly; stairs are not accessible.
        </p>
      </section>

      <section style={{ marginBottom: 28 }}>
        <h2>Points of interest</h2>

        <form
          data-testid="poi-form"
          onSubmit={addPoi}
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
            gap: 12,
            alignItems: "end",
            padding: 16,
            border: "1px solid #e2e8f0",
            borderRadius: 12,
          }}
        >
          <div>
            <label htmlFor="poi-name">Name</label>
            <input
              id="poi-name"
              data-testid="poi-name"
              value={poiName}
              onChange={(event) => setPoiName(event.target.value)}
              placeholder="e.g. Reception"
              style={{ display: "block", width: "100%", padding: 8 }}
            />
          </div>

          <div>
            <label htmlFor="poi-category">Category</label>
            <select
              id="poi-category"
              data-testid="poi-category"
              value={poiCategory}
              onChange={(event) => setPoiCategory(event.target.value)}
              style={{ display: "block", width: "100%", padding: 8 }}
            >
              {CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="poi-node">Map node</label>
            <select
              id="poi-node"
              data-testid="poi-node"
              value={poiNode}
              onChange={(event) => setPoiNode(event.target.value)}
              style={{ display: "block", width: "100%", padding: 8 }}
            >
              {availableNodes.map((node) => (
                <option key={node.id} value={node.id}>
                  {FLOORS.find((floor) => floor.id === node.floorId).name}
                  {" — "}
                  {node.label}
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            data-testid="add-poi"
            disabled={availableNodes.length === 0}
            style={{ padding: 10, cursor: "pointer" }}
          >
            Add point
          </button>

          {formError && (
            <p role="alert" style={{ color: "#b91c1c", gridColumn: "1 / -1" }}>
              {formError}
            </p>
          )}
        </form>

        <ul
          data-testid="poi-list"
          style={{
            listStyle: "none",
            padding: 0,
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: 10,
          }}
        >
          {pois.map((poi) => {
            const node = getNode(poi.nodeId);
            const floor = FLOORS.find((item) => item.id === node.floorId);

            return (
              <li
                key={poi.id}
                data-testid="poi-item"
                style={{
                  padding: 12,
                  border: "1px solid #e2e8f0",
                  borderRadius: 10,
                }}
              >
                <strong>{poi.name}</strong>
                <div style={{ fontSize: 13, color: "#64748b" }}>
                  {poi.category} · {floor.name} · {node.label}
                </div>
                <button
                  type="button"
                  onClick={() => selectPoi(poi)}
                  style={{ marginTop: 8 }}
                >
                  Show on floor
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      <section>
        <h2>Route planner</h2>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
            gap: 12,
            alignItems: "end",
          }}
        >
          <div>
            <label htmlFor="route-start">Starting point</label>
            <select
              id="route-start"
              data-testid="route-start"
              value={routeStart}
              onChange={(event) => {
                setRouteStart(event.target.value);
                setRoute(null);
                setRouteError("");
              }}
              style={{ display: "block", width: "100%", padding: 8 }}
            >
              {pois.map((poi) => (
                <option key={poi.id} value={poi.id}>
                  {poi.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="route-destination">Destination</label>
            <select
              id="route-destination"
              data-testid="route-destination"
              value={routeDestination}
              onChange={(event) => {
                setRouteDestination(event.target.value);
                setRoute(null);
                setRouteError("");
              }}
              style={{ display: "block", width: "100%", padding: 8 }}
            >
              {pois.map((poi) => (
                <option key={poi.id} value={poi.id}>
                  {poi.name}
                </option>
              ))}
            </select>
          </div>

          <label style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <input
              type="checkbox"
              data-testid="accessible-route"
              checked={accessible}
              onChange={(event) => {
                setAccessible(event.target.checked);
                setRoute(null);
                setRouteError("");
              }}
            />
            Accessible route
          </label>

          <button
            type="button"
            data-testid="find-route"
            onClick={calculateRoute}
            style={{ padding: 10, cursor: "pointer" }}
          >
            Find route
          </button>
        </div>

        {routeError && (
          <p
            data-testid="route-error"
            role="alert"
            style={{ color: "#b91c1c" }}
          >
            {routeError}
          </p>
        )}

        {route && (
          <div
            data-testid="route-result"
            style={{
              marginTop: 18,
              padding: 16,
              border: "1px solid #bfdbfe",
              borderRadius: 12,
              background: "#eff6ff",
            }}
          >
            <h3>
              {route.startName} to {route.destinationName}
            </h3>

            <p data-testid="route-summary">
              {route.path.length - 1} navigation steps ·{" "}
              {route.accessible ? "Accessible route" : "Standard route"}
            </p>

            <ol style={{ paddingLeft: 22 }}>
              {route.path.slice(1).map((nodeId, index) => {
                const node = getNode(nodeId);
                const previousNodeId = route.path[index];
                const connector = getConnectorBetween(previousNodeId, nodeId);
                const floor = FLOORS.find((item) => item.id === node.floorId);

                return (
                  <li
                    key={`${nodeId}-${index}`}
                    data-testid="route-step"
                    style={{ marginBottom: 8 }}
                  >
                    <strong>{node.label}</strong> — {floor.name}
                    {connector && <span> · via {connector.type}</span>}
                  </li>
                );
              })}
            </ol>
          </div>
        )}
      </section>
    </main>
  );
}

export { App };
