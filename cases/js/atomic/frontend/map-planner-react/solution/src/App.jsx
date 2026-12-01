import { useMemo, useState } from "react";

const BOUNDS = {
  minLat: 37.7,
  maxLat: 37.82,
  minLng: -122.52,
  maxLng: -122.35,
};

const INITIAL_MARKERS = [
  { id: "m1", name: "Golden Gate Park", lat: 37.7694, lng: -122.4862 },
  { id: "m2", name: "Conservatory of Flowers", lat: 37.7691, lng: -122.4661 },
  { id: "m3", name: "California Academy", lat: 37.7699, lng: -122.4662 },
  { id: "m4", name: "Ocean Beach", lat: 37.7594, lng: -122.5107 },
  { id: "m5", name: "Alamo Square", lat: 37.7764, lng: -122.4347 },
  { id: "m6", name: "Civic Center", lat: 37.7793, lng: -122.4193 },
  { id: "m7", name: "Ferry Building", lat: 37.7955, lng: -122.3937 },
  { id: "m8", name: "Coit Tower", lat: 37.8024, lng: -122.4058 },
];

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function isValidCoordinate(lat, lng) {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= BOUNDS.minLat &&
    lat <= BOUNDS.maxLat &&
    lng >= BOUNDS.minLng &&
    lng <= BOUNDS.maxLng
  );
}

function toPoint(lat, lng) {
  return {
    x: ((lng - BOUNDS.minLng) / (BOUNDS.maxLng - BOUNDS.minLng)) * 800,
    y: ((BOUNDS.maxLat - lat) / (BOUNDS.maxLat - BOUNDS.minLat)) * 500,
  };
}

function fromPoint(x, y) {
  return {
    lat: BOUNDS.maxLat - (y / 500) * (BOUNDS.maxLat - BOUNDS.minLat),
    lng: BOUNDS.minLng + (x / 800) * (BOUNDS.maxLng - BOUNDS.minLng),
  };
}

function distanceKm(a, b) {
  const radians = (degrees) => (degrees * Math.PI) / 180;
  const lat1 = radians(a.lat);
  const lat2 = radians(b.lat);
  const dLat = radians(b.lat - a.lat);
  const dLng = radians(b.lng - a.lng);

  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;

  return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

function polygonArea(points) {
  if (points.length < 3) return 0;

  let area = 0;
  for (let i = 0; i < points.length; i += 1) {
    const current = toPoint(points[i].lat, points[i].lng);
    const next = toPoint(
      points[(i + 1) % points.length].lat,
      points[(i + 1) % points.length].lng,
    );
    area += current.x * next.y - next.x * current.y;
  }

  return Math.abs(area / 2);
}

function getClusters(markers, zoom) {
  const threshold = 48 / zoom;
  const clusters = [];

  markers.forEach((marker) => {
    const point = toPoint(marker.lat, marker.lng);
    let cluster = clusters.find((item) => {
      const dx = item.x - point.x;
      const dy = item.y - point.y;
      return Math.sqrt(dx * dx + dy * dy) < threshold;
    });

    if (!cluster) {
      cluster = { x: point.x, y: point.y, markers: [] };
      clusters.push(cluster);
    }

    cluster.markers.push(marker);
    cluster.x =
      cluster.markers.reduce(
        (sum, item) => sum + toPoint(item.lat, item.lng).x,
        0,
      ) / cluster.markers.length;
    cluster.y =
      cluster.markers.reduce(
        (sum, item) => sum + toPoint(item.lat, item.lng).y,
        0,
      ) / cluster.markers.length;
  });

  return clusters;
}

function formatDistance(value) {
  if (value < 1) return `${Math.round(value * 1000)} m`;
  return `${value.toFixed(2)} km`;
}

export function App() {
  const [mode, setMode] = useState("route");
  const [zoom, setZoom] = useState(1);
  const [waypoints, setWaypoints] = useState([]);
  const [geofences, setGeofences] = useState([]);
  const [draftFence, setDraftFence] = useState([]);
  const [draggingVertex, setDraggingVertex] = useState(null);
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");
  const [coordinateError, setCoordinateError] = useState("");
  const [geofenceMessage, setGeofenceMessage] = useState(
    "No geofence is being drawn.",
  );

  const clusters = useMemo(() => getClusters(INITIAL_MARKERS, zoom), [zoom]);

  const totalDistance = useMemo(() => {
    return waypoints.slice(1).reduce((total, point, index) => {
      return total + distanceKm(waypoints[index], point);
    }, 0);
  }, [waypoints]);

  function addWaypoint(coordinate) {
    if (!isValidCoordinate(coordinate.lat, coordinate.lng)) {
      setCoordinateError("Coordinates are outside the supported map bounds.");
      return;
    }

    setCoordinateError("");
    setWaypoints((current) => [
      ...current,
      {
        id: `waypoint-${Date.now()}-${current.length}`,
        name: `Waypoint ${current.length + 1}`,
        lat: coordinate.lat,
        lng: coordinate.lng,
      },
    ]);
  }

  function handleMapClick(event) {
    if (draggingVertex !== null) return;

    const rect = event.currentTarget.getBoundingClientRect();
    const width = rect.width || 800;
    const height = rect.height || 500;
    const x = clamp(((event.clientX - rect.left) / width) * 800, 0, 800);
    const y = clamp(((event.clientY - rect.top) / height) * 500, 0, 500);
    const coordinate = fromPoint(x, y);

    if (mode === "route") {
      addWaypoint(coordinate);
    } else {
      setDraftFence((current) => [...current, coordinate]);
      setGeofenceMessage(`${draftFence.length + 1} geofence point(s) added.`);
    }
  }

  function addCoordinateWaypoint() {
    const lat = Number(latitude);
    const lng = Number(longitude);

    if (
      latitude.trim() === "" ||
      longitude.trim() === "" ||
      !isValidCoordinate(lat, lng)
    ) {
      setCoordinateError(
        "Enter a valid latitude and longitude within the map bounds.",
      );
      return;
    }

    addWaypoint({ lat, lng });
    setLatitude("");
    setLongitude("");
  }

  function moveWaypoint(index, direction) {
    setWaypoints((current) => {
      const target = index + direction;
      if (target < 0 || target >= current.length) return current;

      const updated = [...current];
      [updated[index], updated[target]] = [updated[target], updated[index]];
      return updated;
    });
  }

  function removeWaypoint(id) {
    setWaypoints((current) =>
      current
        .filter((point) => point.id !== id)
        .map((point, index) => ({
          ...point,
          name: `Waypoint ${index + 1}`,
        })),
    );
  }

  function finishGeofence() {
    const distinct = new Set(
      draftFence.map(
        (point) => `${point.lat.toFixed(6)},${point.lng.toFixed(6)}`,
      ),
    );

    if (distinct.size < 3 || polygonArea(draftFence) <= 1) {
      setGeofenceMessage(
        "Invalid geofence: add at least three distinct points that enclose an area.",
      );
      return;
    }

    if (!draftFence.every((point) => isValidCoordinate(point.lat, point.lng))) {
      setGeofenceMessage(
        "Invalid geofence: all points must be within the supported map bounds.",
      );
      return;
    }

    setGeofences((current) => [
      ...current,
      { id: `geofence-${Date.now()}`, points: draftFence },
    ]);
    setDraftFence([]);
    setGeofenceMessage("Geofence saved successfully.");
  }

  function cancelGeofence() {
    setDraftFence([]);
    setGeofenceMessage("Geofence drawing cancelled.");
  }

  function updateFenceVertex(index, event) {
    if (draggingVertex === null) return;

    const rect = event.currentTarget.getBoundingClientRect();
    const width = rect.width || 800;
    const height = rect.height || 500;
    const x = clamp(((event.clientX - rect.left) / width) * 800, 0, 800);
    const y = clamp(((event.clientY - rect.top) / height) * 500, 0, 500);
    const coordinate = fromPoint(x, y);

    setGeofences((current) =>
      current.map((fence) => {
        if (fence.id !== draggingVertex.fenceId) return fence;
        return {
          ...fence,
          points: fence.points.map((point, pointIndex) =>
            pointIndex === index ? coordinate : point,
          ),
        };
      }),
    );
  }

  function updateDraftVertex(index, event) {
    if (draggingVertex !== "draft") return;

    const rect = event.currentTarget.getBoundingClientRect();
    const width = rect.width || 800;
    const height = rect.height || 500;
    const x = clamp(((event.clientX - rect.left) / width) * 800, 0, 800);
    const y = clamp(((event.clientY - rect.top) / height) * 500, 0, 500);
    const coordinate = fromPoint(x, y);

    setDraftFence((current) =>
      current.map((point, pointIndex) =>
        pointIndex === index ? coordinate : point,
      ),
    );
  }

  const routePoints = waypoints
    .map(
      (point) =>
        `${toPoint(point.lat, point.lng).x},${toPoint(point.lat, point.lng).y}`,
    )
    .join(" ");

  const styles = {
    page: {
      minHeight: "100vh",
      padding: 24,
      background: "#f3f6fa",
      color: "#172b4d",
      fontFamily: "Arial, sans-serif",
    },
    panel: {
      background: "#fff",
      border: "1px solid #dce3ed",
      borderRadius: 12,
      padding: 16,
    },
    button: {
      border: "1px solid #cbd5e1",
      borderRadius: 7,
      padding: "8px 12px",
      background: "#fff",
      color: "#172b4d",
      cursor: "pointer",
    },
    activeButton: {
      background: "#1d4ed8",
      color: "#fff",
      borderColor: "#1d4ed8",
    },
    input: {
      width: "100%",
      boxSizing: "border-box",
      padding: 9,
      border: "1px solid #cbd5e1",
      borderRadius: 6,
    },
  };

  return (
    <main data-testid="map-planner" style={styles.page}>
      <header style={{ marginBottom: 18 }}>
        <h1 style={{ margin: 0 }}>Map Planner</h1>
        <p style={{ color: "#64748b" }}>
          Plan routes, manage geographic markers, and define geofences.
        </p>
      </header>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "minmax(0, 2fr) minmax(280px, 1fr)",
          gap: 16,
          alignItems: "start",
        }}
      >
        <section style={styles.panel}>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 8,
              marginBottom: 12,
            }}
          >
            <button
              type="button"
              data-testid="route-mode"
              aria-pressed={mode === "route"}
              style={{
                ...styles.button,
                ...(mode === "route" ? styles.activeButton : {}),
              }}
              onClick={() => setMode("route")}
            >
              Route mode
            </button>
            <button
              type="button"
              data-testid="geofence-mode"
              aria-pressed={mode === "geofence"}
              style={{
                ...styles.button,
                ...(mode === "geofence" ? styles.activeButton : {}),
              }}
              onClick={() => setMode("geofence")}
            >
              Geofence mode
            </button>
            <button
              type="button"
              data-testid="zoom-out"
              aria-label="Zoom out"
              style={styles.button}
              onClick={() => setZoom((current) => Math.max(1, current - 1))}
              disabled={zoom === 1}
            >
              −
            </button>
            <button
              type="button"
              data-testid="zoom-in"
              aria-label="Zoom in"
              style={styles.button}
              onClick={() => setZoom((current) => Math.min(4, current + 1))}
              disabled={zoom === 4}
            >
              +
            </button>
            <span aria-live="polite" style={{ alignSelf: "center" }}>
              Zoom: {zoom}×
            </span>
          </div>

          <svg
            data-testid="map-surface"
            role="img"
            aria-label="Interactive geographic map. Click to add route waypoints or geofence points."
            viewBox="0 0 800 500"
            onClick={handleMapClick}
            onPointerMove={(event) => {
              if (draggingVertex === "draft") {
                updateDraftVertex(draftFence.length - 1, event);
              } else if (draggingVertex?.fenceId) {
                updateFenceVertex(draggingVertex.index, event);
              }
            }}
            onPointerUp={() => setDraggingVertex(null)}
            onPointerLeave={() => setDraggingVertex(null)}
            style={{
              width: "100%",
              display: "block",
              borderRadius: 8,
              border: "1px solid #cbd5e1",
              background: "#e8f0e8",
              cursor: mode === "route" ? "crosshair" : "cell",
              touchAction: "none",
            }}
          >
            <defs>
              <pattern
                id="map-grid"
                width="80"
                height="50"
                patternUnits="userSpaceOnUse"
              >
                <path
                  d="M 80 0 L 0 0 0 50"
                  fill="none"
                  stroke="#c4d3c7"
                  strokeWidth="1"
                />
              </pattern>
              <pattern
                id="map-blocks"
                width="160"
                height="100"
                patternUnits="userSpaceOnUse"
              >
                <rect
                  x="12"
                  y="12"
                  width="55"
                  height="28"
                  rx="4"
                  fill="#d8e5d7"
                />
                <rect
                  x="88"
                  y="58"
                  width="58"
                  height="25"
                  rx="4"
                  fill="#d8e5d7"
                />
              </pattern>
            </defs>

            <rect width="800" height="500" fill="#e9f1e8" />
            <rect width="800" height="500" fill="url(#map-blocks)" />
            <rect width="800" height="500" fill="url(#map-grid)" />

            <path
              d="M0 405 C160 370 220 455 370 420 S650 390 800 430"
              fill="none"
              stroke="#a6cbdc"
              strokeWidth="28"
            />
            <path
              d="M0 405 C160 370 220 455 370 420 S650 390 800 430"
              fill="none"
              stroke="#fff"
              strokeWidth="2"
              strokeDasharray="8 8"
            />

            <g fill="#526b54" fontSize="13">
              <text x="22" y="28">
                SAN FRANCISCO
              </text>
              <text x="22" y="485">
                37.70° N
              </text>
              <text x="680" y="485">
                122.35° W
              </text>
            </g>

            {clusters.map((cluster, index) => (
              <g
                key={`cluster-${index}`}
                data-testid="marker-cluster"
                role="img"
                aria-label={`${cluster.markers.length} map marker(s): ${cluster.markers
                  .map((marker) => marker.name)
                  .join(", ")}`}
              >
                <circle
                  cx={cluster.x}
                  cy={cluster.y}
                  r={cluster.markers.length > 1 ? 15 : 8}
                  fill={cluster.markers.length > 1 ? "#2563eb" : "#dc4c42"}
                  stroke="#fff"
                  strokeWidth="3"
                />
                {cluster.markers.length > 1 && (
                  <text
                    x={cluster.x}
                    y={cluster.y + 4}
                    textAnchor="middle"
                    fill="#fff"
                    fontSize="11"
                    fontWeight="bold"
                  >
                    {cluster.markers.length}
                  </text>
                )}
                <title>
                  {cluster.markers.map((marker) => marker.name).join(", ")}
                </title>
              </g>
            ))}

            {geofences.map((fence) => {
              const points = fence.points.map((point) =>
                toPoint(point.lat, point.lng),
              );
              return (
                <g key={fence.id}>
                  <polygon
                    points={points
                      .map((point) => `${point.x},${point.y}`)
                      .join(" ")}
                    fill="#8b5cf6"
                    fillOpacity="0.18"
                    stroke="#7c3aed"
                    strokeWidth="3"
                  />
                  {points.map((point, index) => (
                    <circle
                      key={`${fence.id}-${index}`}
                      cx={point.x}
                      cy={point.y}
                      r="7"
                      fill="#7c3aed"
                      stroke="#fff"
                      strokeWidth="2"
                      onPointerDown={(event) => {
                        event.stopPropagation();
                        setDraggingVertex({ fenceId: fence.id, index });
                      }}
                    />
                  ))}
                </g>
              );
            })}

            {draftFence.length > 0 && (
              <g>
                {draftFence.length > 2 && (
                  <polygon
                    points={draftFence
                      .map((point) => {
                        const mapped = toPoint(point.lat, point.lng);
                        return `${mapped.x},${mapped.y}`;
                      })
                      .join(" ")}
                    fill="#f59e0b"
                    fillOpacity="0.18"
                    stroke="#d97706"
                    strokeWidth="2"
                    strokeDasharray="6 4"
                  />
                )}
                {draftFence.map((point, index) => {
                  const mapped = toPoint(point.lat, point.lng);
                  return (
                    <circle
                      key={`draft-${index}`}
                      cx={mapped.x}
                      cy={mapped.y}
                      r="7"
                      fill="#d97706"
                      stroke="#fff"
                      strokeWidth="2"
                      onPointerDown={(event) => {
                        event.stopPropagation();
                        setDraggingVertex("draft");
                      }}
                    />
                  );
                })}
              </g>
            )}

            {waypoints.length > 1 && (
              <polyline
                points={routePoints}
                fill="none"
                stroke="#2563eb"
                strokeWidth="4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}

            {waypoints.map((waypoint, index) => {
              const point = toPoint(waypoint.lat, waypoint.lng);
              return (
                <g key={waypoint.id}>
                  <circle
                    cx={point.x}
                    cy={point.y}
                    r="12"
                    fill="#1d4ed8"
                    stroke="#fff"
                    strokeWidth="3"
                  />
                  <text
                    x={point.x}
                    y={point.y + 4}
                    textAnchor="middle"
                    fill="#fff"
                    fontSize="11"
                    fontWeight="bold"
                  >
                    {index + 1}
                  </text>
                </g>
              );
            })}
          </svg>

          <p style={{ marginBottom: 0, color: "#64748b", fontSize: 13 }}>
            {mode === "route"
              ? "Click anywhere inside the map to add a route waypoint."
              : "Click at least three locations to draw a geofence."}
          </p>
        </section>

        <aside style={{ display: "grid", gap: 16 }}>
          <section style={styles.panel}>
            <h2 style={{ marginTop: 0, fontSize: 18 }}>Route summary</h2>
            <p data-testid="waypoint-count">
              Waypoints: <strong>{waypoints.length}</strong>
            </p>
            <p data-testid="route-distance" aria-live="polite">
              Total distance: <strong>{formatDistance(totalDistance)}</strong>
            </p>
            <h3 style={{ fontSize: 15 }}>Waypoints</h3>
            <ol data-testid="waypoint-list" style={{ paddingLeft: 22 }}>
              {waypoints.map((waypoint, index) => (
                <li key={waypoint.id} style={{ marginBottom: 12 }}>
                  <strong>{waypoint.name}</strong>
                  <div style={{ fontSize: 12, color: "#64748b" }}>
                    {waypoint.lat.toFixed(5)}, {waypoint.lng.toFixed(5)}
                  </div>
                  <div
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      gap: 5,
                      marginTop: 5,
                    }}
                  >
                    <button
                      type="button"
                      aria-label={`Move ${waypoint.name} up`}
                      style={styles.button}
                      disabled={index === 0}
                      onClick={() => moveWaypoint(index, -1)}
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      aria-label={`Move ${waypoint.name} down`}
                      style={styles.button}
                      disabled={index === waypoints.length - 1}
                      onClick={() => moveWaypoint(index, 1)}
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      aria-label={`Remove ${waypoint.name}`}
                      style={styles.button}
                      onClick={() => removeWaypoint(waypoint.id)}
                    >
                      Remove
                    </button>
                  </div>
                </li>
              ))}
            </ol>
            {waypoints.length === 0 && (
              <p style={{ color: "#64748b" }}>No waypoints added yet.</p>
            )}
          </section>

          <section style={styles.panel}>
            <h2 style={{ marginTop: 0, fontSize: 18 }}>Add coordinates</h2>
            <label htmlFor="latitude-input">Latitude</label>
            <input
              id="latitude-input"
              data-testid="latitude-input"
              type="number"
              step="any"
              value={latitude}
              onChange={(event) => setLatitude(event.target.value)}
              style={{ ...styles.input, margin: "5px 0 10px" }}
            />
            <label htmlFor="longitude-input">Longitude</label>
            <input
              id="longitude-input"
              data-testid="longitude-input"
              type="number"
              step="any"
              value={longitude}
              onChange={(event) => setLongitude(event.target.value)}
              style={{ ...styles.input, margin: "5px 0 10px" }}
            />
            <button
              type="button"
              data-testid="add-coordinate-waypoint"
              style={{ ...styles.button, ...styles.activeButton }}
              onClick={addCoordinateWaypoint}
            >
              Add waypoint
            </button>
            {coordinateError && (
              <p role="alert" style={{ color: "#b91c1c" }}>
                {coordinateError}
              </p>
            )}
          </section>

          <section style={styles.panel}>
            <h2 style={{ marginTop: 0, fontSize: 18 }}>Geofence editor</h2>
            <p data-testid="geofence-status" aria-live="polite">
              {geofenceMessage}
            </p>
            <p>Draft points: {draftFence.length}</p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              <button
                type="button"
                data-testid="finish-geofence"
                style={{ ...styles.button, ...styles.activeButton }}
                disabled={draftFence.length < 3}
                onClick={finishGeofence}
              >
                Finish geofence
              </button>
              <button
                type="button"
                data-testid="cancel-geofence"
                style={styles.button}
                onClick={cancelGeofence}
              >
                Cancel drawing
              </button>
            </div>
            <p>Saved geofences: {geofences.length}</p>
          </section>
        </aside>
      </div>
    </main>
  );
}

export default App;
