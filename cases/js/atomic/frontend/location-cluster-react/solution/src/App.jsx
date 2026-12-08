import { useMemo, useState } from "react";

const LOCATIONS = [
  { id: 1, name: "Central Cafe", category: "Food", x: 39, y: 40 },
  { id: 2, name: "Market Kitchen", category: "Food", x: 42, y: 42 },
  { id: 3, name: "Noodle House", category: "Food", x: 44, y: 39 },
  { id: 4, name: "Coffee Corner", category: "Food", x: 40, y: 45 },
  { id: 5, name: "City Bakery", category: "Food", x: 45, y: 44 },
  { id: 6, name: "Garden Bistro", category: "Food", x: 37, y: 43 },

  { id: 7, name: "Riverside Park", category: "Parks", x: 68, y: 65 },
  { id: 8, name: "Oak Garden", category: "Parks", x: 71, y: 68 },
  { id: 9, name: "Hill Park", category: "Parks", x: 66, y: 70 },
  { id: 10, name: "Lake Garden", category: "Parks", x: 73, y: 72 },
  { id: 11, name: "Community Green", category: "Parks", x: 69, y: 73 },

  { id: 12, name: "Central Station", category: "Transit", x: 51, y: 25 },
  { id: 13, name: "East Terminal", category: "Transit", x: 54, y: 28 },
  { id: 14, name: "North Stop", category: "Transit", x: 56, y: 24 },
  { id: 15, name: "Metro Point", category: "Transit", x: 52, y: 31 },

  { id: 16, name: "West Library", category: "Parks", x: 18, y: 50 },
  { id: 17, name: "Museum Square", category: "Food", x: 82, y: 24 },
  { id: 18, name: "Harbor Point", category: "Transit", x: 85, y: 82 },
];

const CATEGORY_COLORS = {
  Food: "#e58b43",
  Parks: "#31966c",
  Transit: "#4c82d8",
};

const INITIAL_VIEWPORT = {
  x: 50,
  y: 50,
  zoom: 1,
};

function projectLocation(location, viewport) {
  return {
    ...location,
    screenX: 50 + (location.x - viewport.x) * viewport.zoom,
    screenY: 50 + (location.y - viewport.y) * viewport.zoom,
  };
}

function buildDisplayItems(locations, viewport) {
  const visibleLocations = locations
    .map((location) => projectLocation(location, viewport))
    .filter(
      (location) =>
        location.screenX >= 4 &&
        location.screenX <= 96 &&
        location.screenY >= 4 &&
        location.screenY <= 96,
    );

  const cells = new Map();

  visibleLocations.forEach((location) => {
    const cellX = Math.floor(location.screenX / 15);
    const cellY = Math.floor(location.screenY / 15);
    const key = `${cellX}:${cellY}`;

    if (!cells.has(key)) {
      cells.set(key, []);
    }

    cells.get(key).push(location);
  });

  const items = [];

  cells.forEach((members, key) => {
    if (members.length === 1) {
      items.push({
        type: "marker",
        location: members[0],
      });
      return;
    }

    const center = members.reduce(
      (result, location) => ({
        x: result.x + location.x / members.length,
        y: result.y + location.y / members.length,
        screenX: result.screenX + location.screenX / members.length,
        screenY: result.screenY + location.screenY / members.length,
      }),
      { x: 0, y: 0, screenX: 0, screenY: 0 },
    );

    items.push({
      type: "cluster",
      id: key,
      members,
      center,
      count: members.length,
    });
  });

  return { visibleLocations, items };
}

export function App() {
  const [viewport, setViewport] = useState(INITIAL_VIEWPORT);
  const [category, setCategory] = useState("All");

  const filteredLocations = useMemo(
    () =>
      category === "All"
        ? LOCATIONS
        : LOCATIONS.filter((location) => location.category === category),
    [category],
  );

  const { visibleLocations, items } = useMemo(
    () => buildDisplayItems(filteredLocations, viewport),
    [filteredLocations, viewport],
  );

  const clusters = items.filter((item) => item.type === "cluster");

  function changeZoom(amount) {
    setViewport((current) => ({
      ...current,
      zoom: Math.min(4, Math.max(1, current.zoom + amount)),
    }));
  }

  function pan(direction) {
    const distance = 12 / viewport.zoom;

    setViewport((current) => ({
      ...current,
      x:
        current.x +
        (direction === "east"
          ? distance
          : direction === "west"
            ? -distance
            : 0),
      y:
        current.y +
        (direction === "south"
          ? distance
          : direction === "north"
            ? -distance
            : 0),
    }));
  }

  function expandCluster(cluster) {
    setViewport((current) => ({
      x: cluster.center.x,
      y: cluster.center.y,
      zoom: Math.min(4, current.zoom + 1),
    }));
  }

  function resetViewport() {
    setViewport(INITIAL_VIEWPORT);
  }

  return (
    <main style={styles.page}>
      <header style={styles.header}>
        <div>
          <p style={styles.eyebrow}>LOCATION EXPLORER</p>
          <h1 style={styles.title}>Map Marker Clustering</h1>
          <p style={styles.subtitle}>
            Explore dense location data with interactive clusters.
          </p>
        </div>

        <button
          type="button"
          onClick={resetViewport}
          style={styles.resetButton}
        >
          Reset viewport
        </button>
      </header>

      <section style={styles.toolbar} aria-label="Map controls">
        <label style={styles.filterLabel} htmlFor="category-filter">
          Category
          <select
            id="category-filter"
            data-testid="category-filter"
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            style={styles.select}
          >
            <option value="All">All categories</option>
            <option value="Food">Food</option>
            <option value="Parks">Parks</option>
            <option value="Transit">Transit</option>
          </select>
        </label>

        <div style={styles.zoomControls}>
          <button
            type="button"
            data-testid="zoom-out"
            aria-label="Zoom out"
            onClick={() => changeZoom(-1)}
            disabled={viewport.zoom === 1}
            style={styles.controlButton}
          >
            −
          </button>
          <span data-testid="zoom-level" style={styles.zoomValue}>
            {viewport.zoom}×
          </span>
          <button
            type="button"
            data-testid="zoom-in"
            aria-label="Zoom in"
            onClick={() => changeZoom(1)}
            disabled={viewport.zoom === 4}
            style={styles.controlButton}
          >
            +
          </button>
        </div>
      </section>

      <section style={styles.content}>
        <div
          data-testid="map-viewport"
          data-center-x={viewport.x}
          data-center-y={viewport.y}
          data-zoom={viewport.zoom}
          style={styles.map}
          aria-label="Interactive location map"
        >
          <div style={styles.mapGrid} />

          <div style={styles.mapLabel}>NORTH</div>

          {items.map((item) => {
            if (item.type === "cluster") {
              return (
                <button
                  type="button"
                  key={`cluster-${item.id}`}
                  data-testid="map-cluster"
                  aria-label={`Cluster of ${item.count} locations`}
                  onClick={() => expandCluster(item)}
                  style={{
                    ...styles.cluster,
                    left: `${item.center.screenX}%`,
                    top: `${item.center.screenY}%`,
                  }}
                >
                  {item.count}
                </button>
              );
            }

            const location = item.location;

            return (
              <button
                type="button"
                key={location.id}
                data-testid="map-marker"
                data-category={location.category}
                aria-label={location.name}
                title={`${location.name} · ${location.category}`}
                style={{
                  ...styles.marker,
                  left: `${location.screenX}%`,
                  top: `${location.screenY}%`,
                  background: CATEGORY_COLORS[location.category],
                }}
              />
            );
          })}

          <div style={styles.mapLegend}>
            {Object.entries(CATEGORY_COLORS).map(([name, color]) => (
              <span key={name} style={styles.legendItem}>
                <span style={{ ...styles.legendDot, background: color }} />
                {name}
              </span>
            ))}
          </div>
        </div>

        <aside style={styles.sidebar}>
          <h2 style={styles.sidebarTitle}>Viewport</h2>

          <div style={styles.stat}>
            <span>Visible locations</span>
            <strong data-testid="visible-count">
              {visibleLocations.length}
            </strong>
          </div>

          <div style={styles.stat}>
            <span>Clusters</span>
            <strong data-testid="cluster-count">{clusters.length}</strong>
          </div>

          <div style={styles.stat}>
            <span>Zoom level</span>
            <strong>{viewport.zoom}×</strong>
          </div>

          <div style={styles.panControls}>
            <span style={styles.panLabel}>Pan map</span>
            <button
              type="button"
              data-testid="pan-north"
              aria-label="Pan north"
              onClick={() => pan("north")}
              style={{ ...styles.controlButton, gridColumn: "2" }}
            >
              ↑
            </button>
            <button
              type="button"
              data-testid="pan-west"
              aria-label="Pan west"
              onClick={() => pan("west")}
              style={{ gridColumn: "1", gridRow: "2", ...styles.controlButton }}
            >
              ←
            </button>
            <button
              type="button"
              data-testid="pan-south"
              aria-label="Pan south"
              onClick={() => pan("south")}
              style={{ gridColumn: "2", gridRow: "2", ...styles.controlButton }}
            >
              ↓
            </button>
            <button
              type="button"
              data-testid="pan-east"
              aria-label="Pan east"
              onClick={() => pan("east")}
              style={{ gridColumn: "3", gridRow: "2", ...styles.controlButton }}
            >
              →
            </button>
          </div>

          <p style={styles.hint}>
            Select a numbered cluster to zoom into its locations.
          </p>
        </aside>
      </section>
    </main>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    padding: "32px",
    background: "#f3f6fa",
    color: "#182333",
    fontFamily: "Inter, system-ui, sans-serif",
    boxSizing: "border-box",
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "20px",
    margin: "0 auto 24px",
    maxWidth: "1100px",
  },
  eyebrow: {
    margin: "0 0 8px",
    color: "#55718f",
    fontSize: "11px",
    fontWeight: 700,
    letterSpacing: "1.5px",
  },
  title: {
    margin: 0,
    fontSize: "clamp(24px, 4vw, 34px)",
    letterSpacing: "-1px",
  },
  subtitle: {
    margin: "8px 0 0",
    color: "#64748b",
    fontSize: "14px",
  },
  resetButton: {
    border: "1px solid #d5deea",
    background: "#fff",
    color: "#34465c",
    padding: "10px 14px",
    borderRadius: "9px",
    cursor: "pointer",
    fontWeight: 600,
  },
  toolbar: {
    maxWidth: "1100px",
    margin: "0 auto 16px",
    padding: "14px 18px",
    background: "#fff",
    border: "1px solid #e0e7ef",
    borderRadius: "12px",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "16px",
  },
  filterLabel: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
    color: "#475569",
    fontSize: "13px",
    fontWeight: 600,
  },
  select: {
    border: "1px solid #d5deea",
    borderRadius: "8px",
    background: "#fff",
    padding: "9px 12px",
    color: "#24364b",
  },
  zoomControls: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
  },
  zoomValue: {
    minWidth: "36px",
    textAlign: "center",
    fontSize: "13px",
    fontWeight: 700,
  },
  controlButton: {
    width: "36px",
    height: "36px",
    border: "1px solid #d5deea",
    borderRadius: "8px",
    background: "#fff",
    color: "#34465c",
    cursor: "pointer",
    fontSize: "18px",
    fontWeight: 600,
  },
  content: {
    maxWidth: "1100px",
    margin: "0 auto",
    display: "grid",
    gridTemplateColumns: "minmax(0, 1fr) 230px",
    gap: "16px",
  },
  map: {
    minHeight: "500px",
    position: "relative",
    overflow: "hidden",
    border: "1px solid #d9e3ed",
    borderRadius: "14px",
    background: "#e8f0ed",
  },
  mapGrid: {
    position: "absolute",
    inset: 0,
    opacity: 0.55,
    backgroundImage:
      "linear-gradient(#cbdad3 1px, transparent 1px), linear-gradient(90deg, #cbdad3 1px, transparent 1px)",
    backgroundSize: "40px 40px",
    pointerEvents: "none",
  },
  mapLabel: {
    position: "absolute",
    top: "12px",
    left: "50%",
    transform: "translateX(-50%)",
    color: "#6a8177",
    fontSize: "10px",
    fontWeight: 700,
    letterSpacing: "1px",
  },
  marker: {
    position: "absolute",
    width: "13px",
    height: "13px",
    padding: 0,
    border: "2px solid #fff",
    borderRadius: "50%",
    transform: "translate(-50%, -50%)",
    boxShadow: "0 1px 5px #253b3444",
    cursor: "pointer",
  },
  cluster: {
    position: "absolute",
    minWidth: "38px",
    height: "38px",
    padding: "0 8px",
    border: "3px solid #fff",
    borderRadius: "50%",
    transform: "translate(-50%, -50%)",
    background: "#315d82",
    color: "#fff",
    fontWeight: 700,
    cursor: "pointer",
    boxShadow: "0 2px 8px #1e3a5a44",
  },
  mapLegend: {
    position: "absolute",
    bottom: "12px",
    left: "12px",
    display: "flex",
    flexWrap: "wrap",
    gap: "12px",
    padding: "9px 12px",
    background: "#ffffffed",
    borderRadius: "8px",
    fontSize: "11px",
    color: "#435466",
  },
  legendItem: {
    display: "flex",
    alignItems: "center",
    gap: "5px",
  },
  legendDot: {
    width: "8px",
    height: "8px",
    borderRadius: "50%",
  },
  sidebar: {
    padding: "18px",
    background: "#fff",
    border: "1px solid #e0e7ef",
    borderRadius: "12px",
  },
  sidebarTitle: {
    margin: "0 0 18px",
    fontSize: "15px",
  },
  stat: {
    display: "flex",
    justifyContent: "space-between",
    gap: "8px",
    padding: "12px 0",
    borderBottom: "1px solid #edf1f5",
    color: "#64748b",
    fontSize: "12px",
  },
  panControls: {
    display: "grid",
    gridTemplateColumns: "repeat(3, 36px)",
    justifyContent: "center",
    gap: "6px",
    marginTop: "24px",
  },
  panLabel: {
    gridColumn: "1 / -1",
    marginBottom: "6px",
    color: "#475569",
    fontSize: "12px",
    fontWeight: 700,
    textAlign: "center",
  },
  hint: {
    marginTop: "20px",
    color: "#718096",
    fontSize: "11px",
    lineHeight: 1.5,
  },
};
    