import React, { useEffect, useRef, useState } from "react";

if (!window.PointerEvent) {
  window.PointerEvent = window.MouseEvent;
}

const STORAGE_KEY = "resizable-workspace-layout";
const DEFAULT_LAYOUT = { navigation: 240, inspector: 280 };
const HANDLE_SIZE = 6;

function isValidLayout(value) {
  return (
    value !== null &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    Number.isFinite(value.navigation) &&
    Number.isInteger(value.navigation) &&
    value.navigation >= 160 &&
    value.navigation <= 360 &&
    Number.isFinite(value.inspector) &&
    Number.isInteger(value.inspector) &&
    value.inspector >= 200 &&
    value.inspector <= 420
  );
}

function loadLayout() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return { ...DEFAULT_LAYOUT };

    const parsed = JSON.parse(stored);
    return isValidLayout(parsed)
      ? { navigation: parsed.navigation, inspector: parsed.inspector }
      : { ...DEFAULT_LAYOUT };
  } catch {
    return { ...DEFAULT_LAYOUT };
  }
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function SplitPane({
  children,
  testId,
  separatorTestId,
  label,
  size,
  onResize,
  sizeSide = "first",
  minFirst,
  maxFirst = Number.POSITIVE_INFINITY,
  minSecond,
  maxSecond = Number.POSITIVE_INFINITY,
}) {
  const containerRef = useRef(null);
  const dragCleanupRef = useRef(null);

  const getBounds = () => {
    const rect = containerRef.current?.getBoundingClientRect();
    const measuredWidth = rect?.width ?? 0;
    const available = measuredWidth > 0 ? measuredWidth - HANDLE_SIZE : 1200;

    const firstMin = Math.max(
      minFirst,
      Number.isFinite(maxSecond) ? available - maxSecond : minFirst,
    );

    const firstMax = Math.min(maxFirst, available - minSecond);

    const safeFirstMax = Math.max(firstMin, firstMax);

    if (sizeSide === "second") {
      return {
        min: Math.max(minSecond, available - maxFirst),
        max: Math.min(maxSecond, available - minFirst),
        available,
        firstMin,
        firstMax: safeFirstMax,
      };
    }

    return {
      min: firstMin,
      max: safeFirstMax,
      available,
      firstMin,
      firstMax: safeFirstMax,
    };
  };

  const getCurrentFirstSize = (bounds) =>
    sizeSide === "first" ? size : bounds.available - size;

  const updateSize = (nextSize) => {
    const bounds = getBounds();
    const safeMax = Math.max(bounds.min, bounds.max);
    onResize(clamp(Math.round(nextSize), bounds.min, safeMax));
  };

  const startDrag = (event) => {
    if (event.button !== undefined && event.button !== 0) return;

    event.preventDefault();

    const startCoordinate = event.clientX;
    const startSize = size;
    const previousUserSelect = document.body.style.userSelect;

    document.body.style.userSelect = "none";

    const handleMove = (moveEvent) => {
      const delta = moveEvent.clientX - startCoordinate;
      const adjustedDelta = sizeSide === "first" ? delta : -delta;

      updateSize(startSize + adjustedDelta);
    };

    const handleUp = () => {
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerup", handleUp);
      document.body.style.userSelect = previousUserSelect;
      dragCleanupRef.current = null;
    };

    dragCleanupRef.current = handleUp;

    window.addEventListener("pointermove", handleMove);
    window.addEventListener("pointerup", handleUp);
  };

  useEffect(
    () => () => {
      dragCleanupRef.current?.();
    },
    [],
  );

  const bounds = getBounds();
  const firstSize = getCurrentFirstSize(bounds);

  const handleKeyDown = (event) => {
    let nextSize;

    const direction = sizeSide === "first" ? 1 : -1;

    switch (event.key) {
      case "ArrowLeft":
        event.preventDefault();
        nextSize = size - 10 * direction;
        break;

      case "ArrowRight":
        event.preventDefault();
        nextSize = size + 10 * direction;
        break;

      case "Home":
        event.preventDefault();
        nextSize =
          sizeSide === "first"
            ? bounds.firstMin
            : bounds.available - bounds.firstMin;
        break;

      case "End":
        event.preventDefault();
        nextSize =
          sizeSide === "first"
            ? bounds.firstMax
            : bounds.available - bounds.firstMax;
        break;

      default:
        return;
    }

    updateSize(nextSize);
  };

  const [firstPanel, secondPanel] = React.Children.toArray(children);

  return (
    <div ref={containerRef} data-testid={testId} style={styles.split}>
      <div
        style={{
          ...styles.panelSlot,
          flex: sizeSide === "first" ? `0 0 ${size}px` : "1 1 0",
          minWidth: sizeSide === "first" ? minFirst : minFirst,
        }}
      >
        {firstPanel}
      </div>

      <div
        role="separator"
        aria-label={label}
        aria-orientation="vertical"
        aria-valuenow={Math.round(firstSize)}
        aria-valuemin={Math.round(bounds.firstMin)}
        aria-valuemax={Math.round(bounds.firstMax)}
        tabIndex={0}
        data-testid={separatorTestId}
        onPointerDown={startDrag}
        onKeyDown={handleKeyDown}
        style={styles.separator}
      />

      <div
        style={{
          ...styles.panelSlot,
          flex: sizeSide === "second" ? `0 0 ${size}px` : "1 1 0",
          minWidth: minSecond,
        }}
      >
        {secondPanel}
      </div>
    </div>
  );
}

function Panel({ children, testId, title, style = {} }) {
  return (
    <section data-testid={testId} style={{ ...styles.panel, ...style }}>
      <h2 style={styles.panelTitle}>{title}</h2>
      {children}
    </section>
  );
}

export function App() {
  const [layout, setLayout] = useState(loadLayout);
  const [status, setStatus] = useState("Layout restored");

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(layout));
    } catch {
      setStatus("Unable to save layout");
    }
  }, [layout]);

  const updateNavigation = (navigation) => {
    setLayout((current) => ({ ...current, navigation }));
    setStatus("Layout updated");
  };

  const updateInspector = (inspector) => {
    setLayout((current) => ({ ...current, inspector }));
    setStatus("Layout updated");
  };

  const resetLayout = () => {
    setLayout({ ...DEFAULT_LAYOUT });
    setStatus("Layout reset");
  };

  return (
    <main style={styles.page} data-testid="workspace">
      <header style={styles.header}>
        <div>
          <p style={styles.eyebrow}>DEVELOPMENT ENVIRONMENT</p>
          <h1 style={styles.title}>Workspace</h1>
          <p style={styles.subtitle}>
            Arrange your panels to match your workflow.
          </p>
        </div>

        <button
          type="button"
          data-testid="reset-layout"
          onClick={resetLayout}
          style={styles.resetButton}
        >
          Reset layout
        </button>
      </header>

      <div style={styles.workspaceFrame}>
        <SplitPane
          testId="split-nav-content"
          separatorTestId="separator-nav-content"
          label="Resize navigation panel"
          size={layout.navigation}
          onResize={updateNavigation}
          minFirst={160}
          maxFirst={360}
          minSecond={480}
        >
          <Panel
            testId="panel-navigation"
            title="Navigation"
            style={styles.navigationPanel}
          >
            <nav aria-label="Workspace navigation">
              <ul style={styles.navList}>
                {["Overview", "Projects", "Components", "Settings"].map(
                  (item, index) => (
                    <li
                      key={item}
                      style={{
                        ...styles.navItem,
                        ...(index === 0 ? styles.activeNavItem : {}),
                      }}
                    >
                      <span>{["⌂", "▦", "◇", "⚙"][index]}</span>
                      {item}
                    </li>
                  ),
                )}
              </ul>
            </nav>
          </Panel>

          <SplitPane
            testId="split-editor-inspector"
            separatorTestId="separator-editor-inspector"
            label="Resize inspector panel"
            size={layout.inspector}
            onResize={updateInspector}
            sizeSide="second"
            minFirst={320}
            minSecond={200}
            maxSecond={420}
          >
            <Panel testId="panel-editor" title="Editor">
              <div style={styles.editorToolbar}>
                <span style={styles.fileName}>src/App.jsx</span>
                <span style={styles.editorLanguage}>JavaScript · JSX</span>
              </div>

              <div style={styles.editorContent}>
                <div style={styles.codeLine}>
                  <span style={styles.lineNumber}>1</span>
                  <span>
                    <span style={styles.keyword}>export function</span>{" "}
                    <span style={styles.functionName}>App</span>() {"{"}
                  </span>
                </div>
                <div style={styles.codeLine}>
                  <span style={styles.lineNumber}>2</span>
                  <span style={{ paddingLeft: 20 }}>
                    <span style={styles.keyword}>return</span> (
                  </span>
                </div>
                <div style={styles.codeLine}>
                  <span style={styles.lineNumber}>3</span>
                  <span style={{ paddingLeft: 40 }}>
                    <span style={styles.tag}>{"<main>"}</span>
                    Workspace ready
                    <span style={styles.tag}>{"</main>"}</span>
                  </span>
                </div>
                <div style={styles.codeLine}>
                  <span style={styles.lineNumber}>4</span>
                  <span style={{ paddingLeft: 20 }}>)</span>
                </div>
                <div style={styles.codeLine}>
                  <span style={styles.lineNumber}>5</span>
                  <span>{"}"}</span>
                </div>
              </div>
            </Panel>

            <Panel
              testId="panel-inspector"
              title="Inspector"
              style={styles.inspectorPanel}
            >
              <p style={styles.muted}>Selected element</p>
              <div style={styles.selectionCard}>
                <strong>Workspace</strong>
                <span style={styles.muted}>main · #workspace</span>
              </div>

              <h3 style={styles.subheading}>Layout properties</h3>
              <div style={styles.propertyRow}>
                <span>Navigation</span>
                <strong>{layout.navigation}px</strong>
              </div>
              <div style={styles.propertyRow}>
                <span>Inspector</span>
                <strong>{layout.inspector}px</strong>
              </div>
            </Panel>
          </SplitPane>
        </SplitPane>
      </div>

      <p data-testid="layout-status" role="status" style={styles.status}>
        {status}
      </p>
    </main>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    boxSizing: "border-box",
    padding: 28,
    background: "#f3f5f9",
    color: "#172033",
    fontFamily: "Inter, system-ui, sans-serif",
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 16,
    flexWrap: "wrap",
    marginBottom: 22,
  },
  eyebrow: {
    margin: "0 0 7px",
    color: "#64748b",
    fontSize: 11,
    fontWeight: 800,
    letterSpacing: 1.4,
  },
  title: {
    margin: 0,
    fontSize: 29,
    letterSpacing: -0.8,
  },
  subtitle: {
    margin: "7px 0 0",
    color: "#64748b",
    fontSize: 13,
  },
  resetButton: {
    padding: "10px 15px",
    border: "1px solid #cbd5e1",
    borderRadius: 8,
    background: "#fff",
    color: "#243b63",
    cursor: "pointer",
    fontWeight: 700,
  },
  workspaceFrame: {
    width: "100%",
    height: 580,
    overflow: "hidden",
    border: "1px solid #dbe2ec",
    borderRadius: 12,
    background: "#fff",
    boxShadow: "0 8px 28px rgba(15, 23, 42, 0.05)",
  },
  split: {
    display: "flex",
    width: "100%",
    height: "100%",
    minWidth: 0,
    overflow: "hidden",
  },
  panelSlot: {
    minWidth: 0,
    height: "100%",
    overflow: "hidden",
  },
  separator: {
    position: "relative",
    zIndex: 2,
    flex: `0 0 ${HANDLE_SIZE}px`,
    width: HANDLE_SIZE,
    height: "100%",
    boxSizing: "border-box",
    borderLeft: "1px solid #dbe2ec",
    borderRight: "1px solid #dbe2ec",
    background: "#f1f5f9",
    cursor: "col-resize",
    touchAction: "none",
    outlineOffset: -2,
  },
  panel: {
    boxSizing: "border-box",
    width: "100%",
    height: "100%",
    minWidth: 0,
    overflow: "auto",
    padding: 16,
    background: "#fff",
  },
  panelTitle: {
    margin: "0 0 18px",
    fontSize: 14,
    fontWeight: 800,
  },
  navigationPanel: {
    background: "#f8fafc",
  },
  navList: {
    display: "grid",
    gap: 6,
    margin: 0,
    padding: 0,
    listStyle: "none",
  },
  navItem: {
    display: "flex",
    alignItems: "center",
    gap: 10,
    padding: "10px 11px",
    borderRadius: 7,
    color: "#475569",
    fontSize: 13,
    whiteSpace: "nowrap",
  },
  activeNavItem: {
    background: "#e8eef9",
    color: "#24416f",
    fontWeight: 700,
  },
  editorToolbar: {
    display: "flex",
    justifyContent: "space-between",
    gap: 8,
    flexWrap: "wrap",
    padding: "10px 12px",
    border: "1px solid #e2e8f0",
    borderRadius: 7,
    background: "#f8fafc",
    fontSize: 12,
  },
  fileName: {
    color: "#334155",
    fontWeight: 700,
  },
  editorLanguage: {
    color: "#64748b",
  },
  editorContent: {
    padding: "18px 4px",
    fontFamily: "ui-monospace, SFMono-Regular, monospace",
    fontSize: 12,
    lineHeight: 2.2,
    overflowX: "auto",
  },
  codeLine: {
    display: "flex",
    gap: 18,
    whiteSpace: "pre",
  },
  lineNumber: {
    width: 18,
    flex: "0 0 18px",
    color: "#94a3b8",
    textAlign: "right",
  },
  keyword: {
    color: "#7c3aed",
  },
  functionName: {
    color: "#2563eb",
  },
  tag: {
    color: "#0f766e",
  },
  inspectorPanel: {
    background: "#fbfcfe",
  },
  muted: {
    color: "#64748b",
    fontSize: 12,
  },
  selectionCard: {
    display: "grid",
    gap: 6,
    padding: 12,
    border: "1px solid #e2e8f0",
    borderRadius: 8,
    background: "#fff",
    fontSize: 13,
  },
  subheading: {
    margin: "22px 0 12px",
    fontSize: 12,
  },
  propertyRow: {
    display: "flex",
    justifyContent: "space-between",
    gap: 8,
    padding: "9px 0",
    borderBottom: "1px solid #e2e8f0",
    color: "#64748b",
    fontSize: 12,
  },
  status: {
    marginTop: 12,
    color: "#64748b",
    fontSize: 12,
  },
};
