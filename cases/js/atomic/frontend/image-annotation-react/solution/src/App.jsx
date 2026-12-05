import { useMemo, useRef, useState } from "react";

const LABEL_PATTERN = /^[a-z][a-z0-9_-]*$/;
const EPSILON = 0.005;

const SAMPLE_IMAGE = `data:image/svg+xml,${encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="750" viewBox="0 0 1000 750">
  <defs>
    <linearGradient id="sky" x2="0" y2="1">
      <stop offset="0%" stop-color="#a9c7dc"/>
      <stop offset="100%" stop-color="#e5edf0"/>
    </linearGradient>
  </defs>
  <rect width="1000" height="750" fill="url(#sky)"/>
  <rect y="490" width="1000" height="260" fill="#73836c"/>
  <path d="M0 560 L240 390 L450 560 L700 370 L1000 560 V750 H0Z" fill="#536b59"/>
  <rect x="120" y="340" width="260" height="180" rx="18" fill="#d5a15c"/>
  <rect x="155" y="375" width="75" height="65" fill="#334c5c"/>
  <rect x="270" y="375" width="75" height="65" fill="#334c5c"/>
  <circle cx="190" cy="530" r="38" fill="#242a30"/>
  <circle cx="320" cy="530" r="38" fill="#242a30"/>
  <circle cx="650" cy="390" r="38" fill="#29333c"/>
  <path d="M615 435 Q650 405 685 435 L710 590 H590Z" fill="#b65f4e"/>
  <path d="M620 585 L610 700 M680 585 L695 700" stroke="#29333c" stroke-width="24"/>
  <circle cx="650" cy="315" r="45" fill="#d8ad87"/>
  <path d="M605 310 Q610 250 660 270 Q705 280 695 325" fill="#39343a"/>
  <path d="M0 700 Q250 640 500 700 T1000 700" fill="none" stroke="#a9b28c" stroke-width="18"/>
</svg>
`)}`;

const styles = {
  page: {
    minHeight: "100vh",
    padding: 24,
    background: "#f3f5f8",
    color: "#182230",
    fontFamily: "Arial, sans-serif",
  },
  shell: {
    maxWidth: 1100,
    margin: "0 auto",
    display: "grid",
    gap: 18,
  },
  panel: {
    background: "#fff",
    border: "1px solid #dce2e9",
    borderRadius: 12,
    padding: 18,
  },
  toolbar: {
    display: "flex",
    flexWrap: "wrap",
    gap: 10,
    alignItems: "center",
  },
  button: {
    padding: "9px 13px",
    border: "1px solid #c8d0da",
    borderRadius: 7,
    background: "#fff",
    cursor: "pointer",
    fontWeight: 600,
  },
  activeButton: {
    background: "#203c5c",
    color: "#fff",
    border: "1px solid #203c5c",
  },
  input: {
    padding: 9,
    border: "1px solid #c8d0da",
    borderRadius: 7,
    minWidth: 180,
  },
  stage: {
    position: "relative",
    width: "100%",
    aspectRatio: "4 / 3",
    overflow: "hidden",
    borderRadius: 8,
    background: "#dce5eb",
    touchAction: "none",
  },
  image: {
    display: "block",
    width: "100%",
    height: "100%",
    objectFit: "fill",
    userSelect: "none",
    pointerEvents: "none",
  },
  overlay: {
    position: "absolute",
    inset: 0,
    width: "100%",
    height: "100%",
    cursor: "crosshair",
    touchAction: "none",
  },
  muted: {
    color: "#637083",
    fontSize: 13,
  },
  error: {
    color: "#a32d2d",
    background: "#fff1f0",
    border: "1px solid #f0c3bf",
    padding: 10,
    borderRadius: 7,
    marginTop: 10,
  },
  success: {
    color: "#17633d",
    background: "#edf9f1",
    border: "1px solid #b9e2c7",
    padding: 10,
    borderRadius: 7,
    marginTop: 10,
  },
  row: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
    flexWrap: "wrap",
  },
};

function clamp(value, min = 0, max = 1) {
  return Math.min(max, Math.max(min, value));
}

function isValidLabel(label) {
  return (
    typeof label === "string" &&
    label === label.trim() &&
    label.length > 0 &&
    label.length <= 40 &&
    LABEL_PATTERN.test(label)
  );
}

function validateGeometry(annotation) {
  const geometry = annotation?.geometry;

  if (annotation?.type === "box") {
    if (!geometry) return false;

    const values = [geometry.x, geometry.y, geometry.width, geometry.height];

    return (
      values.every(
        (value) => Number.isFinite(value) && value >= 0 && value <= 1,
      ) &&
      geometry.width > 0 &&
      geometry.height > 0 &&
      geometry.x + geometry.width <= 1.000001 &&
      geometry.y + geometry.height <= 1.000001
    );
  }

  if (annotation?.type === "polygon") {
    const points = geometry?.points;

    if (!Array.isArray(points) || points.length < 3) return false;

    const validPoints = points.every(
      (point) =>
        Number.isFinite(point.x) &&
        Number.isFinite(point.y) &&
        point.x >= 0 &&
        point.x <= 1 &&
        point.y >= 0 &&
        point.y <= 1,
    );

    if (!validPoints) return false;

    const distinct = new Set(points.map((point) => `${point.x},${point.y}`));

    const area = Math.abs(
      points.reduce((sum, point, index) => {
        const next = points[(index + 1) % points.length];
        return sum + point.x * next.y - next.x * point.y;
      }, 0) / 2,
    );

    return distinct.size >= 3 && area > 0.000001;
  }

  return false;
}

function getValidationErrors(annotations) {
  const errors = [];

  annotations.forEach((annotation, index) => {
    if (!isValidLabel(annotation.label)) {
      errors.push(`Annotation ${index + 1}: invalid label.`);
    }

    if (!validateGeometry(annotation)) {
      errors.push(`Annotation ${index + 1}: invalid geometry.`);
    }
  });

  return errors;
}

export function App() {
  const stageRef = useRef(null);
  const pointerStartRef = useRef(null);

  const [tool, setTool] = useState("box");
  const [label, setLabel] = useState("object");
  const [annotations, setAnnotations] = useState([]);
  const [draftBox, setDraftBox] = useState(null);
  const [polygonPoints, setPolygonPoints] = useState([]);
  const [validation, setValidation] = useState(null);
  const [exportText, setExportText] = useState("");
  const [error, setError] = useState("");

  const validationErrors = useMemo(
    () => getValidationErrors(annotations),
    [annotations],
  );

  function invalidateExport() {
    setExportText("");
    setValidation(null);
    setError("");
  }

  function getNormalizedPoint(event) {
    const bounds = stageRef.current?.getBoundingClientRect();

    if (
      !bounds ||
      !Number.isFinite(bounds.width) ||
      !Number.isFinite(bounds.height) ||
      bounds.width <= 0 ||
      bounds.height <= 0 ||
      !Number.isFinite(event.clientX) ||
      !Number.isFinite(event.clientY)
    ) {
      return null;
    }

    return {
      x: clamp((event.clientX - bounds.left) / bounds.width),
      y: clamp((event.clientY - bounds.top) / bounds.height),
    };
  }
  function handlePointerDown(event) {
    if (tool !== "box" || (event.button != null && event.button !== 0)) return;

    const point = getNormalizedPoint(event);
    if (!point) return;

    event.preventDefault();
    pointerStartRef.current = point;
    setDraftBox({
      x: point.x,
      y: point.y,
      width: 0,
      height: 0,
    });
  }

  function handlePointerMove(event) {
    if (!pointerStartRef.current || tool !== "box") return;

    const point = getNormalizedPoint(event);
    if (!point) return;

    const start = pointerStartRef.current;

    setDraftBox({
      x: Math.min(start.x, point.x),
      y: Math.min(start.y, point.y),
      width: Math.abs(point.x - start.x),
      height: Math.abs(point.y - start.y),
    });
  }

  function handlePointerUp(event) {
    if (!pointerStartRef.current || tool !== "box") return;

    const point = getNormalizedPoint(event);
    const start = pointerStartRef.current;
    pointerStartRef.current = null;
    setDraftBox(null);

    if (!point) return;

    const geometry = {
      x: Math.min(start.x, point.x),
      y: Math.min(start.y, point.y),
      width: Math.abs(point.x - start.x),
      height: Math.abs(point.y - start.y),
    };

    if (
      !Number.isFinite(geometry.width) ||
      !Number.isFinite(geometry.height) ||
      geometry.width < EPSILON ||
      geometry.height < EPSILON
    ) {
      setError("A bounding box must have a visible width and height.");
      return;
    }
    addAnnotation("box", geometry);
  }

  function handleStageClick(event) {
    if (tool !== "polygon") return;

    const point = getNormalizedPoint(event);
    if (!point) return;

    setPolygonPoints((current) => [...current, point]);
    invalidateExport();
  }

  function addAnnotation(type, geometry) {
    const annotation = {
      id: `annotation-${Date.now()}-${annotations.length + 1}`,
      type,
      label,
      geometry,
    };

    setAnnotations((current) => [...current, annotation]);
    setPolygonPoints([]);
    invalidateExport();
  }
  function finishPolygon() {
    if (polygonPoints.length < 3) {
      setError("A polygon requires at least three points.");
      return;
    }

    const distinct = new Set(
      polygonPoints.map(
        (point) => `${point.x.toFixed(6)},${point.y.toFixed(6)}`,
      ),
    );

    if (distinct.size < 3) {
      setError("A polygon requires at least three distinct points.");
      return;
    }

    addAnnotation("polygon", { points: polygonPoints });
  }

  function removeAnnotation(id) {
    setAnnotations((current) =>
      current.filter((annotation) => annotation.id !== id),
    );
    invalidateExport();
  }

  function changeTool(nextTool) {
    setTool(nextTool);
    setDraftBox(null);
    pointerStartRef.current = null;
    setPolygonPoints([]);
    setError("");
  }

  function validateAnnotations() {
    const errors = getValidationErrors(annotations);
    setValidation(errors);

    if (errors.length > 0) {
      setError(errors.join(" "));
      setExportText("");
      return false;
    }

    setError("");
    return true;
  }

  function exportAnnotations() {
    if (!validateAnnotations()) return;

    const payload = {
      image: "sample-image",
      annotations,
    };

    setExportText(JSON.stringify(payload, null, 2));
  }

  function downloadExport() {
    if (!exportText) return;

    const blob = new Blob([exportText], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");

    anchor.href = url;
    anchor.download = "image-annotations.json";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <main style={styles.page}>
      <div style={styles.shell}>
        <header>
          <h1 style={{ margin: "0 0 6px" }}>Image Annotation Review</h1>
          <p style={styles.muted}>
            Draw bounding boxes and polygons, review labels, and export
            annotation data.
          </p>
        </header>

        <section style={styles.panel}>
          <div style={styles.toolbar}>
            <button
              type="button"
              data-testid="annotation-tool-box"
              aria-pressed={tool === "box"}
              style={{
                ...styles.button,
                ...(tool === "box" ? styles.activeButton : {}),
              }}
              onClick={() => changeTool("box")}
            >
              Bounding box
            </button>

            <button
              type="button"
              data-testid="annotation-tool-polygon"
              aria-pressed={tool === "polygon"}
              style={{
                ...styles.button,
                ...(tool === "polygon" ? styles.activeButton : {}),
              }}
              onClick={() => changeTool("polygon")}
            >
              Polygon
            </button>

            <label style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <span>Label</span>
              <input
                data-testid="annotation-label"
                aria-label="Annotation label"
                value={label}
                maxLength={60}
                onChange={(event) => {
                  setLabel(event.target.value);
                  setError("");
                }}
                style={styles.input}
              />
            </label>

            {tool === "polygon" && (
              <button
                type="button"
                data-testid="finish-polygon"
                style={styles.button}
                onClick={finishPolygon}
                disabled={polygonPoints.length < 3}
              >
                Finish polygon ({polygonPoints.length} points)
              </button>
            )}
          </div>

          <p style={styles.muted}>
            {tool === "box"
              ? "Drag across the image to draw a bounding box."
              : "Click the image to add polygon vertices, then finish the polygon."}
          </p>

          <div
            ref={stageRef}
            data-testid="annotation-stage"
            style={styles.stage}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onClick={handleStageClick}
          >
            <img
              src={SAMPLE_IMAGE}
              alt="Sample scene for image annotation"
              draggable="false"
              style={styles.image}
            />

            <svg
              viewBox="0 0 1000 750"
              preserveAspectRatio="none"
              style={styles.overlay}
              aria-label="Annotation overlay"
            >
              {annotations.map((annotation) => {
                if (annotation.type === "box") {
                  const geometry = annotation.geometry;

                  return (
                    <g key={annotation.id}>
                      <rect
                        x={geometry.x * 1000}
                        y={geometry.y * 750}
                        width={geometry.width * 1000}
                        height={geometry.height * 750}
                        fill="rgba(22, 119, 204, 0.12)"
                        stroke="#1677cc"
                        strokeWidth="3"
                        vectorEffect="non-scaling-stroke"
                      />
                      <text
                        x={geometry.x * 1000 + 5}
                        y={Math.max(18, geometry.y * 750 - 7)}
                        fill="#075a9b"
                        fontSize="18"
                      >
                        {annotation.label}
                      </text>
                    </g>
                  );
                }

                const points = annotation.geometry.points
                  .map((point) => `${point.x * 1000},${point.y * 750}`)
                  .join(" ");

                return (
                  <g key={annotation.id}>
                    <polygon
                      points={points}
                      fill="rgba(25, 150, 90, 0.16)"
                      stroke="#168653"
                      strokeWidth="3"
                      vectorEffect="non-scaling-stroke"
                    />
                    <text
                      x={annotation.geometry.points[0].x * 1000}
                      y={Math.max(
                        18,
                        annotation.geometry.points[0].y * 750 - 7,
                      )}
                      fill="#126b43"
                      fontSize="18"
                    >
                      {annotation.label}
                    </text>
                  </g>
                );
              })}

              {draftBox && (
                <rect
                  x={draftBox.x * 1000}
                  y={draftBox.y * 750}
                  width={draftBox.width * 1000}
                  height={draftBox.height * 750}
                  fill="rgba(22, 119, 204, 0.12)"
                  stroke="#1677cc"
                  strokeWidth="3"
                  strokeDasharray="8 5"
                  vectorEffect="non-scaling-stroke"
                />
              )}

              {polygonPoints.length > 0 && (
                <>
                  <polyline
                    points={polygonPoints
                      .map((point) => `${point.x * 1000},${point.y * 750}`)
                      .join(" ")}
                    fill="none"
                    stroke="#168653"
                    strokeWidth="3"
                    vectorEffect="non-scaling-stroke"
                  />
                  {polygonPoints.map((point, index) => (
                    <circle
                      key={index}
                      cx={point.x * 1000}
                      cy={point.y * 750}
                      r="6"
                      fill="#168653"
                    />
                  ))}
                </>
              )}
            </svg>
          </div>

          {error && (
            <div
              data-testid="annotation-error"
              role="alert"
              style={styles.error}
            >
              {error}
            </div>
          )}
        </section>

        <section style={styles.panel}>
          <div style={styles.row}>
            <h2 style={{ margin: 0, fontSize: 18 }}>Annotations</h2>
            <span style={styles.muted}>
              {annotations.length} annotation
              {annotations.length === 1 ? "" : "s"}
            </span>
          </div>

          <div data-testid="annotation-list" style={{ marginTop: 12 }}>
            {annotations.length === 0 ? (
              <p style={styles.muted}>No annotations created yet.</p>
            ) : (
              annotations.map((annotation) => (
                <div
                  key={annotation.id}
                  data-testid="annotation-item"
                  style={{
                    ...styles.row,
                    borderTop: "1px solid #e5e9ee",
                    padding: "10px 0",
                  }}
                >
                  <div>
                    <strong>{annotation.label}</strong>
                    <div style={styles.muted}>
                      {annotation.type === "box" ? "Bounding box" : "Polygon"}
                    </div>
                  </div>

                  <button
                    type="button"
                    data-testid="remove-annotation"
                    style={styles.button}
                    onClick={() => removeAnnotation(annotation.id)}
                  >
                    Remove
                  </button>
                </div>
              ))
            )}
          </div>
        </section>

        <section style={styles.panel}>
          <h2 style={{ marginTop: 0, fontSize: 18 }}>Validate and export</h2>

          <div style={styles.toolbar}>
            <button
              type="button"
              data-testid="validate-annotations"
              style={styles.button}
              onClick={validateAnnotations}
            >
              Validate annotations
            </button>

            <button
              type="button"
              data-testid="export-annotations"
              style={{ ...styles.button, ...styles.activeButton }}
              onClick={exportAnnotations}
              disabled={annotations.length === 0}
            >
              Export JSON
            </button>

            <button
              type="button"
              data-testid="download-export"
              style={styles.button}
              onClick={downloadExport}
              disabled={!exportText}
            >
              Download JSON
            </button>
          </div>

          <div data-testid="validation-result" aria-live="polite">
            {validation && validation.length === 0 && (
              <div style={styles.success}>All annotations are valid.</div>
            )}

            {validation && validation.length > 0 && (
              <div style={styles.error}>
                {validation.map((message, index) => (
                  <div key={index}>{message}</div>
                ))}
              </div>
            )}

            {!validation && (
              <p style={styles.muted}>
                Validate your annotations before exporting.
              </p>
            )}
          </div>

          {exportText && (
            <textarea
              data-testid="export-json"
              aria-label="Exported annotation JSON"
              readOnly
              value={exportText}
              rows={14}
              style={{
                ...styles.input,
                width: "100%",
                boxSizing: "border-box",
                marginTop: 12,
                fontFamily: "monospace",
                resize: "vertical",
              }}
            />
          )}
        </section>
      </div>
    </main>
  );
}
