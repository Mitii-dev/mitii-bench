import React, { useMemo, useState } from "react";

const initialLayers = [
  {
    id: "places",
    name: "Places",
    visible: true,
    minZoom: 10,
    maxZoom: 22,
    labelsEnabled: true,
    labelField: "name",
    rules: {
      restaurant: { color: "#e16a45", size: 12 },
      park: { color: "#27966b", size: 14 },
      hospital: { color: "#3976d2", size: 13 },
    },
  },
  {
    id: "roads",
    name: "Roads",
    visible: true,
    minZoom: 5,
    maxZoom: 22,
    labelsEnabled: false,
    labelField: "name",
    rules: {
      primary: { color: "#d69b32", size: 5 },
      secondary: { color: "#8794a8", size: 3 },
      trail: { color: "#27966b", size: 2 },
    },
  },
  {
    id: "water",
    name: "Water",
    visible: true,
    minZoom: 7,
    maxZoom: 22,
    labelsEnabled: true,
    labelField: "name",
    rules: {
      river: { color: "#398bd0", size: 8 },
      lake: { color: "#2474bd", size: 12 },
    },
  },
];

const features = [
  { id: "p1", layerId: "places", name: "Central Cafe", category: "restaurant" },
  { id: "p2", layerId: "places", name: "Riverside Park", category: "park" },
  { id: "p3", layerId: "places", name: "City Hospital", category: "hospital" },
  { id: "r1", layerId: "roads", name: "Main Street", category: "primary" },
  { id: "r2", layerId: "roads", name: "Oak Avenue", category: "secondary" },
  { id: "r3", layerId: "roads", name: "Forest Trail", category: "trail" },
  { id: "w1", layerId: "water", name: "Blue River", category: "river" },
  { id: "w2", layerId: "water", name: "Lake View", category: "lake" },
];

const styles = {
  page: {
    minHeight: "100vh",
    padding: "30px 18px",
    background: "#f3f5f9",
    color: "#172033",
    fontFamily: "Inter, system-ui, sans-serif",
  },
  container: { maxWidth: "1120px", margin: "0 auto" },
  heading: { margin: "0 0 6px", fontSize: "26px" },
  subtitle: { margin: "0 0 22px", color: "#68758a", fontSize: "14px" },
  grid: {
    display: "grid",
    gridTemplateColumns: "minmax(210px, 0.8fr) minmax(0, 2fr)",
    gap: "16px",
    alignItems: "start",
  },
  panel: {
    background: "#fff",
    border: "1px solid #e0e5ed",
    borderRadius: "11px",
    padding: "18px",
    marginBottom: "16px",
  },
  title: { fontSize: "16px", margin: "0 0 14px" },
  field: {
    display: "flex",
    flexDirection: "column",
    gap: "6px",
    marginBottom: "14px",
  },
  label: { fontSize: "13px", fontWeight: 600, color: "#46536a" },
  input: {
    width: "100%",
    boxSizing: "border-box",
    padding: "9px 10px",
    border: "1px solid #cbd3df",
    borderRadius: "7px",
    background: "#fff",
    color: "#172033",
    fontSize: "14px",
  },
  layerButton: {
    width: "100%",
    padding: "12px",
    marginBottom: "8px",
    border: "1px solid #dce2eb",
    borderRadius: "8px",
    background: "#fff",
    textAlign: "left",
    cursor: "pointer",
    color: "#172033",
  },
  activeLayer: {
    border: "1px solid #4778d0",
    background: "#f0f5ff",
  },
  button: {
    border: 0,
    borderRadius: "7px",
    padding: "10px 14px",
    background: "#2458c6",
    color: "#fff",
    fontWeight: 600,
    cursor: "pointer",
  },
  error: {
    marginBottom: "14px",
    padding: "10px 12px",
    borderRadius: "7px",
    background: "#fff0f0",
    color: "#b42318",
    fontSize: "13px",
  },
  preview: {
    minHeight: "290px",
    padding: "18px",
    border: "1px solid #dce5e8",
    borderRadius: "9px",
    backgroundColor: "#edf3ed",
    backgroundImage:
      "linear-gradient(rgba(255,255,255,.55) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.55) 1px, transparent 1px)",
    backgroundSize: "28px 28px",
  },
  feature: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    padding: "9px 11px",
    marginBottom: "8px",
    width: "fit-content",
    maxWidth: "100%",
    borderRadius: "8px",
    background: "rgba(255,255,255,.9)",
    border: "1px solid rgba(180,190,190,.6)",
    fontSize: "13px",
  },
};

function App() {
  const [layers, setLayers] = useState(initialLayers);
  const [selectedLayerId, setSelectedLayerId] = useState("places");
  const [selectedCategory, setSelectedCategory] = useState("restaurant");
  const [draftColor, setDraftColor] = useState("#e16a45");
  const [draftSize, setDraftSize] = useState("12");
  const [zoom, setZoom] = useState(12);
  const [error, setError] = useState("");

  const selectedLayer = layers.find((layer) => layer.id === selectedLayerId);

  const visibleFeatures = useMemo(
    () =>
      features.filter((feature) => {
        const layer = layers.find((item) => item.id === feature.layerId);
        return (
          layer &&
          layer.visible &&
          zoom >= layer.minZoom &&
          zoom <= layer.maxZoom
        );
      }),
    [layers, zoom],
  );

  function updateLayer(layerId, updates) {
    setLayers((current) =>
      current.map((layer) =>
        layer.id === layerId ? { ...layer, ...updates } : layer,
      ),
    );
  }

  function selectLayer(layerId) {
    const layer = layers.find((item) => item.id === layerId);
    if (!layer) return;

    const category = Object.keys(layer.rules)[0];
    setSelectedLayerId(layerId);
    setSelectedCategory(category);
    setDraftColor(layer.rules[category].color);
    setDraftSize(String(layer.rules[category].size));
    setError("");
  }

  function selectCategory(category) {
    const rule = selectedLayer.rules[category];
    setSelectedCategory(category);
    setDraftColor(rule.color);
    setDraftSize(String(rule.size));
    setError("");
  }

  function applySymbolRule() {
    const size = Number(draftSize);

    if (!Number.isInteger(size) || size < 1 || size > 40) {
      setError("Symbol size must be an integer between 1 and 40.");
      return;
    }

    if (!/^#[0-9a-fA-F]{6}$/.test(draftColor)) {
      setError("Choose a valid symbol color.");
      return;
    }

    updateLayer(selectedLayerId, {
      rules: {
        ...selectedLayer.rules,
        [selectedCategory]: { color: draftColor, size },
      },
    });
    setError("");
  }

  function updateZoomBound(field, rawValue) {
    const value = Number(rawValue);

    if (
      rawValue === "" ||
      !Number.isInteger(value) ||
      value < 0 ||
      value > 22
    ) {
      setError("Zoom limits must be integers from 0 to 22.");
      return;
    }

    const otherBound =
      field === "minZoom" ? selectedLayer.maxZoom : selectedLayer.minZoom;

    if (
      (field === "minZoom" && value > otherBound) ||
      (field === "maxZoom" && value < otherBound)
    ) {
      setError("Minimum zoom cannot exceed maximum zoom.");
      return;
    }

    updateLayer(selectedLayerId, { [field]: value });
    setError("");
  }

  function toggleVisibility() {
    updateLayer(selectedLayerId, {
      visible: !selectedLayer.visible,
    });
    setError("");
  }

  function toggleLabels() {
    updateLayer(selectedLayerId, {
      labelsEnabled: !selectedLayer.labelsEnabled,
    });
  }

  return (
    <main style={styles.page}>
      <div style={styles.container} data-testid="map-layer-studio">
        <header>
          <h1 style={styles.heading}>Map Layer Styling Studio</h1>
          <p style={styles.subtitle}>
            Configure layer visibility, symbol rules, labels, and zoom ranges.
          </p>
        </header>

        {error && (
          <div role="alert" style={styles.error} data-testid="error-message">
            {error}
          </div>
        )}

        <div style={styles.grid}>
          <aside style={styles.panel}>
            <h2 style={styles.title}>Map layers</h2>
            <div data-testid="layer-list">
              {layers.map((layer) => (
                <button
                  key={layer.id}
                  type="button"
                  data-testid="layer-item"
                  aria-pressed={selectedLayerId === layer.id}
                  onClick={() => selectLayer(layer.id)}
                  style={{
                    ...styles.layerButton,
                    ...(selectedLayerId === layer.id ? styles.activeLayer : {}),
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      gap: "8px",
                    }}
                  >
                    <strong>{layer.name}</strong>
                    <span
                      style={{ color: layer.visible ? "#16804a" : "#8993a3" }}
                    >
                      {layer.visible ? "Visible" : "Hidden"}
                    </span>
                  </div>
                  <small style={{ color: "#68758a" }}>
                    Zoom {layer.minZoom}–{layer.maxZoom}
                  </small>
                </button>
              ))}
            </div>
          </aside>

          <section>
            <div style={styles.panel}>
              <h2 style={styles.title}>{selectedLayer.name} settings</h2>

              <label
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "9px",
                  marginBottom: "16px",
                  fontSize: "14px",
                }}
              >
                <input
                  type="checkbox"
                  data-testid="layer-visibility"
                  checked={selectedLayer.visible}
                  onChange={toggleVisibility}
                />
                Layer visible
              </label>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                  gap: "12px",
                }}
              >
                <label style={styles.field}>
                  <span style={styles.label}>Minimum zoom</span>
                  <input
                    style={styles.input}
                    type="number"
                    min="0"
                    max="22"
                    step="1"
                    data-testid="min-zoom"
                    value={selectedLayer.minZoom}
                    onChange={(event) =>
                      updateZoomBound("minZoom", event.target.value)
                    }
                  />
                </label>

                <label style={styles.field}>
                  <span style={styles.label}>Maximum zoom</span>
                  <input
                    style={styles.input}
                    type="number"
                    min="0"
                    max="22"
                    step="1"
                    data-testid="max-zoom"
                    value={selectedLayer.maxZoom}
                    onChange={(event) =>
                      updateZoomBound("maxZoom", event.target.value)
                    }
                  />
                </label>
              </div>
            </div>

            <div style={styles.panel}>
              <h2 style={styles.title}>Symbol rules</h2>

              <label style={styles.field}>
                <span style={styles.label}>Feature category</span>
                <select
                  style={styles.input}
                  data-testid="symbol-category"
                  value={selectedCategory}
                  onChange={(event) => selectCategory(event.target.value)}
                >
                  {Object.keys(selectedLayer.rules).map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </label>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                  gap: "12px",
                }}
              >
                <label style={styles.field}>
                  <span style={styles.label}>Symbol color</span>
                  <input
                    style={{ ...styles.input, height: "40px", padding: "4px" }}
                    type="color"
                    data-testid="symbol-color"
                    value={draftColor}
                    onChange={(event) => setDraftColor(event.target.value)}
                  />
                </label>

                <label style={styles.field}>
                  <span style={styles.label}>Symbol size (1–40)</span>
                  <input
                    style={styles.input}
                    type="number"
                    min="1"
                    max="40"
                    step="1"
                    data-testid="symbol-size"
                    value={draftSize}
                    onChange={(event) => setDraftSize(event.target.value)}
                  />
                </label>
              </div>

              <button
                type="button"
                style={styles.button}
                data-testid="apply-symbol-rule"
                onClick={applySymbolRule}
              >
                Apply symbol rule
              </button>
            </div>

            <div style={styles.panel}>
              <h2 style={styles.title}>Labels</h2>

              <label
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "9px",
                  marginBottom: "14px",
                  fontSize: "14px",
                }}
              >
                <input
                  type="checkbox"
                  data-testid="labels-enabled"
                  checked={selectedLayer.labelsEnabled}
                  onChange={toggleLabels}
                />
                Show feature labels
              </label>

              <label style={styles.field}>
                <span style={styles.label}>Label field</span>
                <select
                  style={styles.input}
                  data-testid="label-field"
                  value={selectedLayer.labelField}
                  disabled={!selectedLayer.labelsEnabled}
                  onChange={(event) =>
                    updateLayer(selectedLayerId, {
                      labelField: event.target.value,
                    })
                  }
                >
                  <option value="name">Name</option>
                  <option value="category">Category</option>
                </select>
              </label>
            </div>
          </section>
        </div>

        <section style={styles.panel}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: "12px",
              flexWrap: "wrap",
            }}
          >
            <h2 style={styles.title}>Map preview</h2>
            <label
              style={{
                display: "flex",
                alignItems: "center",
                gap: "10px",
                fontSize: "13px",
              }}
            >
              Zoom level
              <input
                type="range"
                min="0"
                max="22"
                step="1"
                data-testid="map-zoom"
                value={zoom}
                onChange={(event) => setZoom(Number(event.target.value))}
              />
              <strong>{zoom}</strong>
            </label>
          </div>

          <div style={styles.preview} data-testid="map-preview">
            {visibleFeatures.length === 0 ? (
              <p style={{ color: "#68758a", fontSize: "13px" }}>
                No features are visible at this zoom level.
              </p>
            ) : (
              visibleFeatures.map((feature) => {
                const layer = layers.find(
                  (item) => item.id === feature.layerId,
                );
                const rule = layer.rules[feature.category];

                return (
                  <div
                    key={feature.id}
                    style={styles.feature}
                    data-testid="preview-feature"
                    data-layer={layer.id}
                    data-category={feature.category}
                  >
                    <span
                      data-testid="feature-symbol"
                      aria-label={`${feature.category} symbol`}
                      style={{
                        display: "inline-block",
                        width: `${rule.size}px`,
                        height: `${rule.size}px`,
                        minWidth: `${rule.size}px`,
                        borderRadius: "50%",
                        backgroundColor: rule.color,
                      }}
                    />
                    {layer.labelsEnabled && (
                      <span data-testid="feature-label">
                        {feature[layer.labelField]}
                      </span>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </section>
      </div>
    </main>
  );
}

export { App };
