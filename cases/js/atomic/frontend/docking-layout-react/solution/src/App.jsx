import React, { useEffect, useMemo, useRef, useState } from "react";

const STORAGE_KEY = "docking-layout-workspace";

const PANEL_IDS = ["navigation", "editor", "inspector", "console"];
const ZONES = ["left", "center", "right", "bottom", "floating"];

const PANEL_INFO = {
  navigation: {
    title: "Navigation",
    description: "Browse workspace sections and project resources.",
    color: "#e8efff",
  },
  editor: {
    title: "Editor",
    description: "Edit and manage your current document.",
    color: "#e9f7ef",
  },
  inspector: {
    title: "Inspector",
    description: "Inspect properties and configuration.",
    color: "#fff2df",
  },
  console: {
    title: "Console",
    description: "Review output, events, and workspace activity.",
    color: "#f2eaff",
  },
};

const DEFAULT_LAYOUT = {
  version: 1,
  panels: {
    navigation: {
      zone: "left",
      order: 0,
      size: 240,
      x: 24,
      y: 24,
    },
    editor: {
      zone: "center",
      order: 0,
      size: 320,
      x: 100,
      y: 100,
    },
    inspector: {
      zone: "right",
      order: 0,
      size: 280,
      x: 180,
      y: 140,
    },
    console: {
      zone: "bottom",
      order: 0,
      size: 180,
      x: 220,
      y: 180,
    },
  },
};

const RANGE_LIMITS = {
  left: { min: 180, max: 480 },
  right: { min: 180, max: 480 },
  bottom: { min: 120, max: 360 },
};

function cloneLayout(layout) {
  return {
    version: 1,
    panels: Object.fromEntries(
      PANEL_IDS.map((id) => [id, { ...layout.panels[id] }]),
    ),
  };
}

function isFiniteNumber(value) {
  return typeof value === "number" && Number.isFinite(value);
}

function isValidLayout(value) {
  if (
    !value ||
    typeof value !== "object" ||
    value.version !== 1 ||
    !value.panels ||
    typeof value.panels !== "object"
  ) {
    return false;
  }

  return PANEL_IDS.every((id) => {
    const panel = value.panels[id];

    if (!panel || typeof panel !== "object") {
      return false;
    }

    if (
      !ZONES.includes(panel.zone) ||
      !Number.isInteger(panel.order) ||
      panel.order < 0 ||
      !isFiniteNumber(panel.size) ||
      !isFiniteNumber(panel.x) ||
      !isFiniteNumber(panel.y)
    ) {
      return false;
    }

    if (panel.zone === "left" || panel.zone === "right") {
      return panel.size >= 180 && panel.size <= 480;
    }

    if (panel.zone === "bottom") {
      return panel.size >= 120 && panel.size <= 360;
    }

    return panel.size >= 120 && panel.size <= 480;
  });
}

function loadLayout() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);

    if (!raw) {
      return cloneLayout(DEFAULT_LAYOUT);
    }

    const parsed = JSON.parse(raw);

    return isValidLayout(parsed)
      ? cloneLayout(parsed)
      : cloneLayout(DEFAULT_LAYOUT);
  } catch {
    return cloneLayout(DEFAULT_LAYOUT);
  }
}

function getZonePanels(layout, zone) {
  return PANEL_IDS.filter((id) => layout.panels[id].zone === zone).sort(
    (a, b) => layout.panels[a].order - layout.panels[b].order,
  );
}

function normalizeOrders(panels, zone) {
  const ids = PANEL_IDS.filter((id) => panels[id].zone === zone).sort((a, b) =>
    a === b ? 0 : panels[a].order - panels[b].order,
  );

  ids.forEach((id, index) => {
    panels[id] = { ...panels[id], order: index };
  });
}

function movePanelToZone(layout, panelId, zone, targetId = null) {
  if (!PANEL_IDS.includes(panelId) || !ZONES.includes(zone)) {
    return layout;
  }

  const next = cloneLayout(layout);
  const oldZone = next.panels[panelId].zone;

  if (targetId && targetId !== panelId) {
    const target = next.panels[targetId];

    if (target && target.zone === zone) {
      const ids = getZonePanels(next, zone).filter((id) => id !== panelId);
      const targetIndex = ids.indexOf(targetId);
      ids.splice(Math.max(0, targetIndex), 0, panelId);

      ids.forEach((id, index) => {
        next.panels[id] = {
          ...next.panels[id],
          zone,
          order: index,
        };
      });

      normalizeOrders(next.panels, oldZone);

      return next;
    }
  }

  next.panels[panelId] = {
    ...next.panels[panelId],
    zone,
    order: getZonePanels(next, zone).length,
  };

  normalizeOrders(next.panels, oldZone);
  normalizeOrders(next.panels, zone);

  return next;
}

function reorderPanel(layout, panelId, direction) {
  const next = cloneLayout(layout);
  const zone = next.panels[panelId].zone;
  const ids = getZonePanels(next, zone);
  const index = ids.indexOf(panelId);
  const targetIndex = index + direction;

  if (targetIndex < 0 || targetIndex >= ids.length) {
    return layout;
  }

  [ids[index], ids[targetIndex]] = [ids[targetIndex], ids[index]];

  ids.forEach((id, order) => {
    next.panels[id] = { ...next.panels[id], order };
  });

  return next;
}

export function App() {
  const [layout, setLayout] = useState(loadLayout);
  const [status, setStatus] = useState("Workspace ready");
  const draggedPanel = useRef(null);
  const workspaceRef = useRef(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(layout));
    } catch {
      setStatus("Unable to save workspace layout");
    }
  }, [layout]);

  const updateLayout = (updater, message) => {
    setLayout((current) => updater(current));
    if (message) setStatus(message);
  };

  const dockPanel = (panelId, zone, targetId = null) => {
    updateLayout(
      (current) => movePanelToZone(current, panelId, zone, targetId),
      `${PANEL_INFO[panelId].title} moved to ${zone}`,
    );
  };

  const undockPanel = (panelId) => {
    updateLayout((current) => {
      const next = movePanelToZone(current, panelId, "floating");
      const floatingIndex = getZonePanels(next, "floating").indexOf(panelId);

      next.panels[panelId] = {
        ...next.panels[panelId],
        x: 40 + floatingIndex * 28,
        y: 36 + floatingIndex * 28,
      };

      return next;
    }, `${PANEL_INFO[panelId].title} undocked`);
  };

  const resizeZone = (zone, size) => {
    const limits = RANGE_LIMITS[zone];
    if (!limits) return;

    const safeSize = Math.min(limits.max, Math.max(limits.min, Number(size)));

    updateLayout((current) => {
      const next = cloneLayout(current);

      PANEL_IDS.forEach((id) => {
        if (next.panels[id].zone === zone) {
          next.panels[id] = { ...next.panels[id], size: safeSize };
        }
      });

      return next;
    }, `${zone} zone resized`);
  };

  const resetLayout = () => {
    setLayout(cloneLayout(DEFAULT_LAYOUT));
    setStatus("Default workspace restored");
  };

  const handleDrop = (event, zone, targetId = null) => {
    event.preventDefault();

    const panelId = draggedPanel.current;
    draggedPanel.current = null;

    if (!panelId || !PANEL_IDS.includes(panelId)) return;

    dockPanel(panelId, zone, targetId);
  };

  const zonePanels = useMemo(
    () =>
      Object.fromEntries(
        ZONES.map((zone) => [zone, getZonePanels(layout, zone)]),
      ),
    [layout],
  );

  const firstSize = (zone, fallback) => {
    const firstId = zonePanels[zone][0];
    return firstId ? layout.panels[firstId].size : fallback;
  };

  const renderPanel = (panelId) => {
    const panel = layout.panels[panelId];
    const info = PANEL_INFO[panelId];
    const zone = panel.zone;
    const isFloating = zone === "floating";
    const limits = RANGE_LIMITS[zone];

    return (
      <article
        key={panelId}
        data-testid={`panel-${panelId}`}
        draggable
        onDragStart={() => {
          draggedPanel.current = panelId;
        }}
        onDragEnd={(event) => {
          if (draggedPanel.current === panelId && isFloating) {
            const bounds = workspaceRef.current?.getBoundingClientRect();

            if (
              bounds &&
              Number.isFinite(event.clientX) &&
              Number.isFinite(event.clientY) &&
              (event.clientX !== 0 || event.clientY !== 0)
            ) {
              setLayout((current) => {
                const next = cloneLayout(current);

                next.panels[panelId] = {
                  ...next.panels[panelId],
                  x: Math.max(0, event.clientX - bounds.left),
                  y: Math.max(0, event.clientY - bounds.top),
                };

                return next;
              });
            }
          }

          draggedPanel.current = null;
        }}
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => handleDrop(event, zone, panelId)}
        style={{
          display: "flex",
          flexDirection: "column",
          minWidth: 0,
          minHeight: isFloating ? 150 : 100,
          flex: isFloating ? "0 0 auto" : "1 1 0",
          width: isFloating ? 300 : "100%",
          maxWidth: "100%",
          overflow: "hidden",
          border: "1px solid #d8deea",
          borderRadius: 9,
          background: "#ffffff",
          boxShadow: isFloating
            ? "0 12px 32px rgba(15, 23, 42, 0.18)"
            : "0 2px 8px rgba(15, 23, 42, 0.04)",
        }}
      >
        <header
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 8,
            padding: "9px 11px",
            background: info.color,
            borderBottom: "1px solid #e2e8f0",
            cursor: "grab",
          }}
        >
          <strong
            aria-label={`Drag handle for ${info.title}`}
            style={{ fontSize: 13, userSelect: "none" }}
          >
            ⠿ {info.title}
          </strong>

          <button
            type="button"
            aria-label={`Undock ${info.title}`}
            onClick={() => undockPanel(panelId)}
            disabled={isFloating}
            style={smallButtonStyle}
          >
            Undock
          </button>
        </header>

        <div style={{ padding: 12, flex: 1, minHeight: 0 }}>
          <p style={{ margin: "0 0 12px", color: "#64748b", fontSize: 12 }}>
            {info.description}
          </p>

          <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
            {ZONES.filter((item) => item !== "floating").map((targetZone) => (
              <button
                key={targetZone}
                type="button"
                aria-label={`Dock ${info.title} to ${targetZone}`}
                onClick={() => dockPanel(panelId, targetZone)}
                disabled={zone === targetZone}
                style={smallButtonStyle}
              >
                {targetZone}
              </button>
            ))}
          </div>

          <div style={{ display: "flex", gap: 5, marginTop: 10 }}>
            <button
              type="button"
              aria-label={`Move ${info.title} earlier`}
              onClick={() =>
                updateLayout(
                  (current) => reorderPanel(current, panelId, -1),
                  `${info.title} reordered`,
                )
              }
              style={smallButtonStyle}
            >
              ↑ Earlier
            </button>
            <button
              type="button"
              aria-label={`Move ${info.title} later`}
              onClick={() =>
                updateLayout(
                  (current) => reorderPanel(current, panelId, 1),
                  `${info.title} reordered`,
                )
              }
              style={smallButtonStyle}
            >
              ↓ Later
            </button>
          </div>

          {limits && (
            <label
              style={{
                display: "block",
                marginTop: 12,
                color: "#475569",
                fontSize: 11,
              }}
            >
              Resize {zone} zone: {panel.size}px
              <input
                type="range"
                aria-label={`Resize ${zone} zone`}
                min={limits.min}
                max={limits.max}
                value={panel.size}
                onChange={(event) => resizeZone(zone, event.target.value)}
                style={{ display: "block", width: "100%", marginTop: 5 }}
              />
            </label>
          )}
        </div>
      </article>
    );
  };

  const renderZone = (zone, title) => (
    <section
      data-testid={`dock-zone-${zone}`}
      aria-label={`${title} dock zone`}
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => handleDrop(event, zone)}
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 8,
        minWidth: 0,
        minHeight: 0,
        overflow: "auto",
        padding: zonePanels[zone].length ? 7 : 0,
        border:
          zonePanels[zone].length > 0
            ? "1px solid #e2e8f0"
            : "1px dashed #cbd5e1",
        borderRadius: 8,
        background: zonePanels[zone].length ? "#f8fafc" : "#f1f5f9",
      }}
    >
      {zonePanels[zone].length === 0 && (
        <span
          style={{
            padding: 12,
            color: "#94a3b8",
            fontSize: 11,
            textAlign: "center",
          }}
        >
          Drop {title.toLowerCase()} panel here
        </span>
      )}

      {zonePanels[zone].map(renderPanel)}
    </section>
  );

  const leftWidth = zonePanels.left.length ? firstSize("left", 240) : 0;
  const rightWidth = zonePanels.right.length ? firstSize("right", 280) : 0;
  const bottomHeight = zonePanels.bottom.length ? firstSize("bottom", 180) : 0;

  return (
    <main
      data-testid="workspace"
      ref={workspaceRef}
      style={{
        minHeight: "100vh",
        padding: 24,
        boxSizing: "border-box",
        background: "#eef2f7",
        color: "#1e293b",
        fontFamily: "Inter, system-ui, sans-serif",
      }}
    >
      <header
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 16,
          marginBottom: 16,
        }}
      >
        <div>
          <p
            style={{
              margin: "0 0 5px",
              color: "#64748b",
              fontSize: 10,
              fontWeight: 800,
              letterSpacing: 1.4,
            }}
          >
            WORKSPACE DESIGNER
          </p>
          <h1 style={{ margin: 0, fontSize: 25 }}>Dockable Workspace</h1>
          <p style={{ margin: "6px 0 0", color: "#64748b", fontSize: 12 }}>
            Drag panels between zones or use their controls to arrange your
            workspace.
          </p>
        </div>

        <button
          data-testid="reset-layout"
          type="button"
          onClick={resetLayout}
          style={{
            padding: "9px 13px",
            border: "1px solid #cbd5e1",
            borderRadius: 7,
            background: "#ffffff",
            color: "#334155",
            fontWeight: 700,
            cursor: "pointer",
          }}
        >
          Reset layout
        </button>
      </header>

      <div
        style={{
          position: "relative",
          display: "grid",
          gridTemplateColumns: `${leftWidth}px minmax(0, 1fr) ${rightWidth}px`,
          gridTemplateRows: `minmax(280px, 1fr) ${bottomHeight}px`,
          gridTemplateAreas: '"left center right" "bottom bottom bottom"',
          gap: 8,
          minHeight: 560,
          padding: 8,
          overflow: "hidden",
          border: "1px solid #d8deea",
          borderRadius: 12,
          background: "#e2e8f0",
        }}
      >
        <div style={{ gridArea: "left", minWidth: 0, minHeight: 0 }}>
          {renderZone("left", "Left")}
        </div>

        <div style={{ gridArea: "center", minWidth: 0, minHeight: 0 }}>
          {renderZone("center", "Center")}
        </div>

        <div style={{ gridArea: "right", minWidth: 0, minHeight: 0 }}>
          {renderZone("right", "Right")}
        </div>

        <div style={{ gridArea: "bottom", minWidth: 0, minHeight: 0 }}>
          {renderZone("bottom", "Bottom")}
        </div>

        <div
          data-testid="dock-zone-floating"
          aria-label="Floating windows area"
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => handleDrop(event, "floating")}
          style={{
            position: "absolute",
            inset: 8,
            pointerEvents: "none",
          }}
        >
          {zonePanels.floating.map((panelId) => (
            <div
              key={panelId}
              style={{
                position: "absolute",
                left: layout.panels[panelId].x,
                top: layout.panels[panelId].y,
                width: 300,
                minHeight: 150,
                pointerEvents: "auto",
              }}
            >
              {renderPanel(panelId)}
            </div>
          ))}
        </div>
      </div>

      <p
        data-testid="layout-status"
        role="status"
        aria-live="polite"
        style={{
          margin: "12px 2px 0",
          color: "#64748b",
          fontSize: 12,
        }}
      >
        {status}
      </p>
    </main>
  );
}

const smallButtonStyle = {
  padding: "5px 7px",
  border: "1px solid #d5dce7",
  borderRadius: 5,
  background: "#ffffff",
  color: "#475569",
  fontSize: 10,
  cursor: "pointer",
};
