import React, { useCallback, useEffect, useRef, useState } from "react";

const MAX_DIMENSION = 4096;
const MIN_ZOOM = 0.25;
const MAX_ZOOM = 4;

const styles = {
  page: {
    minHeight: "100vh",
    background: "#10131b",
    color: "#e8eaf2",
    fontFamily: "Inter, system-ui, sans-serif",
    padding: 24,
  },
  shell: { maxWidth: 1200, margin: "0 auto" },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 16,
    marginBottom: 24,
  },
  workspace: {
    display: "grid",
    gridTemplateColumns: "minmax(0, 1fr) 320px",
    gap: 20,
    alignItems: "start",
  },
  panel: {
    background: "#1a1e29",
    border: "1px solid #303646",
    borderRadius: 14,
    padding: 18,
  },
  stage: {
    minHeight: 420,
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
    backgroundColor: "#11151e",
    backgroundImage:
      "linear-gradient(45deg,#202633 25%,transparent 25%),linear-gradient(-45deg,#202633 25%,transparent 25%),linear-gradient(45deg,transparent 75%,#202633 75%),linear-gradient(-45deg,transparent 75%,#202633 75%)",
    backgroundSize: "24px 24px",
    backgroundPosition: "0 0,0 12px,12px -12px,-12px 0",
    borderRadius: 10,
    padding: 16,
  },
  canvas: {
    display: "block",
    maxWidth: "100%",
    maxHeight: 560,
    objectFit: "contain",
    transformOrigin: "center",
    boxShadow: "0 8px 32px #0008",
  },
  section: {
    borderBottom: "1px solid #303646",
    paddingBottom: 16,
    marginBottom: 16,
  },
  sectionTitle: { fontSize: 14, fontWeight: 700, margin: "0 0 12px" },
  field: { display: "grid", gap: 5, marginBottom: 10 },
  label: { color: "#aeb6c8", fontSize: 12 },
  input: {
    width: "100%",
    boxSizing: "border-box",
    border: "1px solid #41495d",
    borderRadius: 7,
    background: "#11151e",
    color: "#f4f5fa",
    padding: "9px 10px",
  },
  button: {
    border: "1px solid #46516a",
    background: "#252d3d",
    color: "#f4f5fa",
    borderRadius: 8,
    padding: "9px 12px",
    cursor: "pointer",
    fontSize: 13,
  },
  primary: { background: "#6757d9", borderColor: "#8173ee" },
  row: { display: "flex", flexWrap: "wrap", gap: 8 },
  muted: { color: "#aeb6c8", fontSize: 12 },
  error: { color: "#ff929c", fontSize: 13, marginTop: 10 },
  status: { color: "#a7e3c1", fontSize: 12, minHeight: 18 },
};

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("The image could not be loaded."));
    image.src = src;
  });
}

function canvasToDataUrl(canvas, type = "image/png", quality) {
  return canvas.toDataURL(type, quality);
}

function createCanvas(width, height) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function drawImageData(src, annotations = []) {
  return loadImage(src).then((image) => {
    const canvas = createCanvas(image.naturalWidth, image.naturalHeight);
    const context = canvas.getContext("2d");
    context.drawImage(image, 0, 0);

    annotations.forEach((annotation) => {
      context.save();
      context.font = "bold 28px sans-serif";
      context.textBaseline = "top";
      context.lineWidth = 4;
      context.strokeStyle = "rgba(0,0,0,.75)";
      context.fillStyle = annotation.color || "#ffffff";
      context.strokeText(annotation.text, annotation.x, annotation.y);
      context.fillText(annotation.text, annotation.x, annotation.y);
      context.restore();
    });

    return canvas;
  });
}

function validateDimensions(width, height) {
  return (
    Number.isInteger(width) &&
    Number.isInteger(height) &&
    width > 0 &&
    height > 0 &&
    width <= MAX_DIMENSION &&
    height <= MAX_DIMENSION
  );
}

function Field({ label, id, children }) {
  return (
    <label htmlFor={id} style={styles.field}>
      <span style={styles.label}>{label}</span>
      {children}
    </label>
  );
}

export function App() {
  const canvasRef = useRef(null);
  const fileUrlRef = useRef(null);
  const historyRef = useRef([]);
  const historyIndexRef = useRef(0);

  const [imageSrc, setImageSrc] = useState("");
  const [originalSrc, setOriginalSrc] = useState("");
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });
  const [originalDimensions, setOriginalDimensions] = useState({
    width: 0,
    height: 0,
  });
  const [annotations, setAnnotations] = useState([]);
  const [historyVersion, setHistoryVersion] = useState(0);
  const [error, setError] = useState("");
  const [exportStatus, setExportStatus] = useState("");
  const [quality, setQuality] = useState("0.8");
  const [format, setFormat] = useState("image/png");
  const [comparison, setComparison] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });

  const [crop, setCrop] = useState({
    x: "0",
    y: "0",
    width: "",
    height: "",
  });
  const [resize, setResize] = useState({ width: "", height: "" });
  const [annotation, setAnnotation] = useState({
    text: "",
    x: "20",
    y: "20",
  });

  const hasImage = Boolean(imageSrc);
  const currentSrc = comparison ? originalSrc : imageSrc;
  const canUndo = historyIndexRef.current > 0;
  const canRedo = historyIndexRef.current < historyRef.current.length - 1;

  const pushHistory = useCallback((src, nextAnnotations, width, height) => {
    const snapshot = {
      src,
      annotations: nextAnnotations,
      width,
      height,
    };

    const next = historyRef.current.slice(0, historyIndexRef.current + 1);
    next.push(snapshot);

    historyRef.current = next;
    historyIndexRef.current = next.length - 1;
    setHistoryVersion((value) => value + 1);
  }, []);

  const commitCanvas = useCallback(
    (canvas, nextAnnotations = annotations) => {
      const src = canvasToDataUrl(canvas);
      setImageSrc(src);
      setAnnotations(nextAnnotations);
      setDimensions({ width: canvas.width, height: canvas.height });
      setError("");
      setExportStatus("");
      pushHistory(src, nextAnnotations, canvas.width, canvas.height);
    },
    [annotations, pushHistory],
  );

  useEffect(() => {
    if (!currentSrc || !canvasRef.current) return;

    let cancelled = false;

    loadImage(currentSrc)
      .then((image) => {
        if (cancelled) return;

        const canvas = canvasRef.current;
        const context = canvas.getContext("2d");
        canvas.width = image.naturalWidth;
        canvas.height = image.naturalHeight;
        context.clearRect(0, 0, canvas.width, canvas.height);
        context.drawImage(image, 0, 0);

        if (!comparison) {
          annotations.forEach((item) => {
            context.save();
            context.font = "bold 28px sans-serif";
            context.textBaseline = "top";
            context.lineWidth = 4;
            context.strokeStyle = "rgba(0,0,0,.75)";
            context.fillStyle = item.color || "#ffffff";
            context.strokeText(item.text, item.x, item.y);
            context.fillText(item.text, item.x, item.y);
            context.restore();
          });
        }
      })
      .catch(() => {
        if (!cancelled) setError("Unable to display this image.");
      });

    return () => {
      cancelled = true;
    };
  }, [currentSrc, annotations, comparison]);

  useEffect(() => {
    return () => {
      if (fileUrlRef.current) {
        URL.revokeObjectURL(fileUrlRef.current);
      }
    };
  }, []);

  const handleUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const supported = ["image/png", "image/jpeg", "image/webp"];
    if (!supported.includes(file.type)) {
      setError("Unsupported image type. Choose PNG, JPEG, or WebP.");
      event.target.value = "";
      return;
    }

    if (file.size === 0) {
      setError("The selected image is empty.");
      event.target.value = "";
      return;
    }

    try {
      const url = URL.createObjectURL(file);
      const image = await loadImage(url);

      if (fileUrlRef.current) {
        URL.revokeObjectURL(fileUrlRef.current);
      }
      fileUrlRef.current = url;

      const canvas = createCanvas(image.naturalWidth, image.naturalHeight);
      canvas.getContext("2d").drawImage(image, 0, 0);
      const src = canvasToDataUrl(canvas);

      setImageSrc(src);
      setOriginalSrc(src);
      setDimensions({ width: canvas.width, height: canvas.height });
      setOriginalDimensions({ width: canvas.width, height: canvas.height });
      setAnnotations([]);
      setComparison(false);
      setZoom(1);
      setPan({ x: 0, y: 0 });
      setCrop({
        x: "0",
        y: "0",
        width: String(canvas.width),
        height: String(canvas.height),
      });
      setResize({
        width: String(canvas.width),
        height: String(canvas.height),
      });
      setError("");
      setExportStatus("");

      historyRef.current = [
        {
          src,
          annotations: [],
          width: canvas.width,
          height: canvas.height,
        },
      ];
      historyIndexRef.current = 0;
      setHistoryVersion((value) => value + 1);
    } catch {
      setError("The selected image could not be decoded.");
    }
  };

  const transform = async (operation) => {
    if (!hasImage || comparison) return;

    try {
      // Include existing annotations before changing image geometry.
      const sourceCanvas = await drawImageData(imageSrc, annotations);
      const result = await operation(
        sourceCanvas,
        sourceCanvas.getContext("2d"),
      );

      if (result) commitCanvas(result, []);
    } catch (exception) {
      setError(exception.message || "The image operation failed.");
    }
  };

  const rotate = (direction) => {
    transform((source) => {
      const canvas = createCanvas(source.height, source.width);
      const context = canvas.getContext("2d");
      context.translate(canvas.width / 2, canvas.height / 2);
      context.rotate((direction * Math.PI) / 2);
      context.drawImage(source, -source.width / 2, -source.height / 2);
      return canvas;
    });
  };

  const applyCrop = () => {
    const x = Number(crop.x);
    const y = Number(crop.y);
    const width = Number(crop.width);
    const height = Number(crop.height);

    if (
      !Number.isInteger(x) ||
      !Number.isInteger(y) ||
      !Number.isInteger(width) ||
      !Number.isInteger(height) ||
      x < 0 ||
      y < 0 ||
      width <= 0 ||
      height <= 0 ||
      x + width > dimensions.width ||
      y + height > dimensions.height
    ) {
      setError("Crop region is invalid or outside the image.");
      return;
    }

    transform((source) => {
      const canvas = createCanvas(width, height);
      canvas
        .getContext("2d")
        .drawImage(source, x, y, width, height, 0, 0, width, height);
      return canvas;
    });
  };

  const applyResize = () => {
    const width = Number(resize.width);
    const height = Number(resize.height);

    if (!validateDimensions(width, height)) {
      setError("Enter valid dimensions between 1 and 4096 pixels.");
      return;
    }

    transform((source) => {
      const canvas = createCanvas(width, height);
      canvas.getContext("2d").drawImage(source, 0, 0, width, height);
      return canvas;
    });
  };

  const addAnnotation = () => {
    const text = annotation.text.trim();
    const x = Number(annotation.x);
    const y = Number(annotation.y);

    if (!text) {
      setError("Enter annotation text before adding it.");
      return;
    }

    if (
      !Number.isFinite(x) ||
      !Number.isFinite(y) ||
      x < 0 ||
      y < 0 ||
      x >= dimensions.width ||
      y >= dimensions.height
    ) {
      setError("Annotation coordinates must be inside the image.");
      return;
    }

    const next = [...annotations, { text, x, y, color: "#ffffff" }];
    setAnnotations(next);
    pushHistory(imageSrc, next, dimensions.width, dimensions.height);
    setAnnotation((value) => ({ ...value, text: "" }));
    setError("");
  };

  const undo = () => {
    if (!canUndo) return;
    historyIndexRef.current -= 1;
    const snapshot = historyRef.current[historyIndexRef.current];
    setImageSrc(snapshot.src);
    setAnnotations(snapshot.annotations);
    setDimensions({ width: snapshot.width, height: snapshot.height });
    setComparison(false);
    setError("");
    setHistoryVersion((value) => value + 1);
  };

  const redo = () => {
    if (!canRedo) return;
    historyIndexRef.current += 1;
    const snapshot = historyRef.current[historyIndexRef.current];
    setImageSrc(snapshot.src);
    setAnnotations(snapshot.annotations);
    setDimensions({ width: snapshot.width, height: snapshot.height });
    setComparison(false);
    setError("");
    setHistoryVersion((value) => value + 1);
  };

  const exportImage = async () => {
    if (!hasImage) return;

    setExportStatus("Preparing export…");

    try {
      const canvas = await drawImageData(imageSrc, annotations);
      const mime = format;
      const outputQuality = mime === "image/png" ? undefined : Number(quality);

      const blob = await new Promise((resolve, reject) => {
        canvas.toBlob(
          (value) =>
            value ? resolve(value) : reject(new Error("Export failed.")),
          mime,
          outputQuality,
        );
      });

      const url = URL.createObjectURL(blob);
      const extension =
        mime === "image/jpeg" ? "jpg" : mime === "image/webp" ? "webp" : "png";
      const link = document.createElement("a");
      link.href = url;
      link.download = `edited-image.${extension}`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);

      setExportStatus(
        `Export complete: ${canvas.width} × ${canvas.height} (${extension.toUpperCase()}).`,
      );
    } catch (exception) {
      setExportStatus(exception.message || "Export failed.");
    }
  };

  const changeZoom = (amount) => {
    setZoom((current) =>
      Math.min(
        MAX_ZOOM,
        Math.max(MIN_ZOOM, Number((current + amount).toFixed(2))),
      ),
    );
  };

  const panBy = (x, y) => {
    setPan((current) => ({ x: current.x + x, y: current.y + y }));
  };

  const inputProps = (id, value, onChange, type = "number") => ({
    id,
    "data-testid": id,
    type,
    value,
    onChange: (event) => onChange(event.target.value),
    style: styles.input,
  });

  return (
    <main style={styles.page}>
      <div style={styles.shell} data-testid="image-editor">
        <header style={styles.header}>
          <div>
            <h1 style={{ margin: 0, fontSize: 26 }}>Image Editor</h1>
            <p style={styles.muted}>Edit, compare, and export your image</p>
          </div>

          <div style={styles.row}>
            <label style={styles.button}>
              Upload image
              <input
                data-testid="image-input"
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleUpload}
                style={{ display: "none" }}
              />
            </label>
            <button
              type="button"
              data-testid="undo-button"
              style={styles.button}
              disabled={!canUndo}
              onClick={undo}
            >
              Undo
            </button>
            <button
              type="button"
              data-testid="redo-button"
              style={styles.button}
              disabled={!canRedo}
              onClick={redo}
            >
              Redo
            </button>
            <button
              type="button"
              data-testid="export-button"
              style={{ ...styles.button, ...styles.primary }}
              disabled={!hasImage}
              onClick={exportImage}
            >
              Export
            </button>
          </div>
        </header>

        <div style={styles.workspace}>
          <section style={styles.panel}>
            <div style={styles.row} aria-label="Image information">
              <span style={styles.muted}>
                {hasImage
                  ? `${dimensions.width} × ${dimensions.height} px`
                  : "No image loaded"}
              </span>
              {hasImage && (
                <span style={styles.muted}>
                  Original: {originalDimensions.width} ×{" "}
                  {originalDimensions.height}
                </span>
              )}
            </div>

            <div style={{ ...styles.stage, marginTop: 14 }}>
              {hasImage ? (
                <canvas
                  ref={canvasRef}
                  data-testid="image-canvas"
                  aria-label="Image editing canvas"
                  style={{
                    ...styles.canvas,
                    transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                  }}
                />
              ) : (
                <div style={{ textAlign: "center", color: "#aeb6c8" }}>
                  <p>Upload an image to start editing.</p>
                  <p style={styles.muted}>PNG, JPEG, or WebP</p>
                </div>
              )}
            </div>

            <div style={{ ...styles.row, marginTop: 14 }}>
              <button
                type="button"
                data-testid="comparison-toggle"
                style={styles.button}
                disabled={!hasImage}
                aria-pressed={comparison}
                onClick={() => setComparison((value) => !value)}
              >
                {comparison ? "Show edited image" : "Before / after"}
              </button>
              <button
                type="button"
                data-testid="zoom-out"
                style={styles.button}
                disabled={!hasImage || zoom <= MIN_ZOOM}
                onClick={() => changeZoom(-0.25)}
              >
                −
              </button>
              <span data-testid="zoom-level" style={styles.muted}>
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                data-testid="zoom-in"
                style={styles.button}
                disabled={!hasImage || zoom >= MAX_ZOOM}
                onClick={() => changeZoom(0.25)}
              >
                +
              </button>
              <button
                type="button"
                data-testid="zoom-reset"
                style={styles.button}
                disabled={!hasImage}
                onClick={() => {
                  setZoom(1);
                  setPan({ x: 0, y: 0 });
                }}
              >
                Reset view
              </button>
            </div>

            <div style={{ ...styles.row, marginTop: 10 }}>
              <button
                type="button"
                data-testid="pan-left"
                style={styles.button}
                disabled={!hasImage}
                onClick={() => panBy(-30, 0)}
              >
                ←
              </button>
              <button
                type="button"
                data-testid="pan-right"
                style={styles.button}
                disabled={!hasImage}
                onClick={() => panBy(30, 0)}
              >
                →
              </button>
              <button
                type="button"
                data-testid="pan-up"
                style={styles.button}
                disabled={!hasImage}
                onClick={() => panBy(0, -30)}
              >
                ↑
              </button>
              <button
                type="button"
                data-testid="pan-down"
                style={styles.button}
                disabled={!hasImage}
                onClick={() => panBy(0, 30)}
              >
                ↓
              </button>
            </div>

            {error && (
              <p role="alert" style={styles.error}>
                {error}
              </p>
            )}
            <p role="status" data-testid="export-status" style={styles.status}>
              {exportStatus}
            </p>
          </section>

          <aside style={styles.panel}>
            <section style={styles.section}>
              <h2 style={styles.sectionTitle}>Rotate</h2>
              <div style={styles.row}>
                <button
                  type="button"
                  data-testid="rotate-left"
                  style={styles.button}
                  disabled={!hasImage || comparison}
                  onClick={() => rotate(-1)}
                >
                  Rotate left 90°
                </button>
                <button
                  type="button"
                  data-testid="rotate-right"
                  style={styles.button}
                  disabled={!hasImage || comparison}
                  onClick={() => rotate(1)}
                >
                  Rotate right 90°
                </button>
              </div>
            </section>

            <section style={styles.section}>
              <h2 style={styles.sectionTitle}>Crop</h2>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: 8,
                }}
              >
                <Field label="X" id="crop-x">
                  <input
                    {...inputProps("crop-x", crop.x, (v) =>
                      setCrop((s) => ({ ...s, x: v })),
                    )}
                  />
                </Field>
                <Field label="Y" id="crop-y">
                  <input
                    {...inputProps("crop-y", crop.y, (v) =>
                      setCrop((s) => ({ ...s, y: v })),
                    )}
                  />
                </Field>
                <Field label="Width" id="crop-width">
                  <input
                    {...inputProps("crop-width", crop.width, (v) =>
                      setCrop((s) => ({ ...s, width: v })),
                    )}
                  />
                </Field>
                <Field label="Height" id="crop-height">
                  <input
                    {...inputProps("crop-height", crop.height, (v) =>
                      setCrop((s) => ({ ...s, height: v })),
                    )}
                  />
                </Field>
              </div>
              <button
                type="button"
                data-testid="apply-crop"
                style={{ ...styles.button, ...styles.primary }}
                disabled={!hasImage || comparison}
                onClick={applyCrop}
              >
                Apply crop
              </button>
            </section>

            <section style={styles.section}>
              <h2 style={styles.sectionTitle}>Resize</h2>
              <Field label="Width" id="resize-width">
                <input
                  {...inputProps("resize-width", resize.width, (v) =>
                    setResize((s) => ({ ...s, width: v })),
                  )}
                />
              </Field>
              <Field label="Height" id="resize-height">
                <input
                  {...inputProps("resize-height", resize.height, (v) =>
                    setResize((s) => ({ ...s, height: v })),
                  )}
                />
              </Field>
              <button
                type="button"
                data-testid="apply-resize"
                style={{ ...styles.button, ...styles.primary }}
                disabled={!hasImage || comparison}
                onClick={applyResize}
              >
                Apply resize
              </button>
            </section>

            <section style={styles.section}>
              <h2 style={styles.sectionTitle}>Annotations</h2>
              <Field label="Text" id="annotation-text">
                <input
                  {...inputProps(
                    "annotation-text",
                    annotation.text,
                    (v) => setAnnotation((s) => ({ ...s, text: v })),
                    "text",
                  )}
                />
              </Field>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: 8,
                }}
              >
                <Field label="X" id="annotation-x">
                  <input
                    {...inputProps("annotation-x", annotation.x, (v) =>
                      setAnnotation((s) => ({ ...s, x: v })),
                    )}
                  />
                </Field>
                <Field label="Y" id="annotation-y">
                  <input
                    {...inputProps("annotation-y", annotation.y, (v) =>
                      setAnnotation((s) => ({ ...s, y: v })),
                    )}
                  />
                </Field>
              </div>
              <button
                type="button"
                data-testid="add-annotation"
                style={{ ...styles.button, ...styles.primary }}
                disabled={!hasImage || comparison}
                onClick={addAnnotation}
              >
                Add annotation
              </button>
            </section>

            <section style={styles.section}>
              <h2 style={styles.sectionTitle}>Compression and export</h2>
              <Field label="Quality" id="compression-quality">
                <input
                  {...inputProps(
                    "compression-quality",
                    quality,
                    setQuality,
                    "range",
                  )}
                  min="0.1"
                  max="1"
                  step="0.1"
                />
              </Field>
              <span style={styles.muted}>
                {Math.round(Number(quality) * 100)}% quality
              </span>
              <Field label="Format" id="export-format">
                <select
                  id="export-format"
                  data-testid="export-format"
                  value={format}
                  onChange={(event) => setFormat(event.target.value)}
                  style={styles.input}
                >
                  <option value="image/png">PNG</option>
                  <option value="image/jpeg">JPEG</option>
                  <option value="image/webp">WebP</option>
                </select>
              </Field>
              <p style={styles.muted}>
                PNG export is lossless. Quality applies to JPEG and WebP.
              </p>
              <button
                type="button"
                data-testid="apply-compression"
                style={styles.button}
                disabled={!hasImage}
                onClick={() =>
                  setExportStatus(
                    "Compression quality updated for the next export.",
                  )
                }
              >
                Apply compression
              </button>
            </section>
          </aside>
        </div>
      </div>
    </main>
  );
}
