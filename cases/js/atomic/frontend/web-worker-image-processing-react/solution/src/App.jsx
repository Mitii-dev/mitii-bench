import { useEffect, useRef, useState } from "react";

const SAMPLE_IMAGE = {
  width: 4,
  height: 4,
  data: new Uint8ClampedArray([
    255, 0, 0, 255, 0, 255, 0, 255, 0, 0, 255, 255, 255, 255, 0, 255, 255, 128,
    0, 255, 128, 0, 255, 255, 0, 255, 255, 255, 128, 128, 128, 255, 255, 255,
    255, 255, 0, 0, 0, 255, 80, 120, 160, 255, 200, 100, 50, 255, 20, 40, 60,
    255, 70, 90, 110, 255, 120, 140, 160, 255, 180, 200, 220, 255,
  ]),
};

function copyImage(image) {
  return {
    width: image.width,
    height: image.height,
    data: new Uint8ClampedArray(image.data),
  };
}

export function App() {
  const workerRef = useRef(null);
  const requestIdRef = useRef(0);
  const originalImageRef = useRef(null);
  const [originalImage, setOriginalImage] = useState(null);
  const [resultImage, setResultImage] = useState(null);
  const [operation, setOperation] = useState("resize");
  const [resizeWidth, setResizeWidth] = useState("8");
  const [resizeHeight, setResizeHeight] = useState("8");
  const [cropX, setCropX] = useState("0");
  const [cropY, setCropY] = useState("0");
  const [cropWidth, setCropWidth] = useState("2");
  const [cropHeight, setCropHeight] = useState("2");
  const [filter, setFilter] = useState("grayscale");
  const [brightness, setBrightness] = useState("0");
  const [status, setStatus] = useState("idle");
  const [error, setError] = useState("");

  useEffect(() => {
    const worker = new Worker(new URL("./image.worker.js", import.meta.url), {
      type: "module",
    });

    workerRef.current = worker;

    worker.onmessage = (event) => {
      const { requestId, success, result, error: workerError } = event.data;

      if (requestId !== requestIdRef.current) return;

      if (!success) {
        setStatus("error");
        setError(workerError || "Image processing failed.");
        return;
      }

      setResultImage({
        width: result.width,
        height: result.height,
        data: new Uint8ClampedArray(result.data),
      });
      setStatus("completed");
      setError("");
    };

    worker.onerror = () => {
      setStatus("error");
      setError("The image processing worker encountered an error.");
    };

    return () => {
      requestIdRef.current += 1;
      worker.terminate();
      workerRef.current = null;
    };
  }, []);

  const displayedImage = resultImage || originalImage;

  useEffect(() => {
    const canvas = document.querySelector('[data-testid="image-canvas"]');

    if (!canvas || !displayedImage) return;

    canvas.width = displayedImage.width;
    canvas.height = displayedImage.height;

    const context = canvas.getContext("2d");

    if (!context) return;

    try {
      const imageData = new ImageData(
        new Uint8ClampedArray(displayedImage.data),
        displayedImage.width,
        displayedImage.height,
      );
      context.putImageData(imageData, 0, 0);
    } catch {
      // Canvas rendering is unavailable in some test environments.
    }
  }, [displayedImage]);

  function loadImage(image) {
    requestIdRef.current += 1;

    const copy = copyImage(image);
    originalImageRef.current = copy;
    setOriginalImage(copy);
    setResultImage(null);
    setStatus("idle");
    setError("");
  }

  function loadSampleImage() {
    loadImage(SAMPLE_IMAGE);
    setResizeWidth("8");
    setResizeHeight("8");
    setCropX("0");
    setCropY("0");
    setCropWidth("2");
    setCropHeight("2");
  }

  async function handleUpload(event) {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image file.");
      setStatus("error");
      return;
    }

    try {
      const bitmap = await createImageBitmap(file);
      const canvas = document.createElement("canvas");
      canvas.width = bitmap.width;
      canvas.height = bitmap.height;

      const context = canvas.getContext("2d");

      if (!context) {
        throw new Error("Unable to create an image processing canvas.");
      }

      context.drawImage(bitmap, 0, 0);
      const imageData = context.getImageData(0, 0, bitmap.width, bitmap.height);

      bitmap.close();
      loadImage({
        width: imageData.width,
        height: imageData.height,
        data: imageData.data,
      });
    } catch {
      setError("Unable to load this image.");
      setStatus("error");
    }
  }

  function buildOperation() {
    if (!originalImageRef.current) {
      throw new Error("Load an image before processing.");
    }

    if (operation === "resize") {
      return {
        type: "resize",
        width: Number(resizeWidth),
        height: Number(resizeHeight),
      };
    }

    if (operation === "crop") {
      return {
        type: "crop",
        x: Number(cropX),
        y: Number(cropY),
        width: Number(cropWidth),
        height: Number(cropHeight),
      };
    }

    return {
      type: "filter",
      filter,
      brightness: Number(brightness),
    };
  }

  function processCurrentImage() {
    try {
      const image = originalImageRef.current;

      if (!image) {
        throw new Error("Load an image before processing.");
      }

      const selectedOperation = buildOperation();
      const requestId = ++requestIdRef.current;

      if (!workerRef.current) {
        throw new Error("Image processing worker is unavailable.");
      }

      setStatus("processing");
      setError("");
      setResultImage(null);

      const transferableData = new Uint8ClampedArray(image.data);

      workerRef.current.postMessage(
        {
          requestId,
          image: {
            width: image.width,
            height: image.height,
            data: transferableData.buffer,
          },
          operations: [selectedOperation],
        },
        [transferableData.buffer],
      );
    } catch (processingError) {
      setStatus("error");
      setError(processingError.message);
    }
  }

  function resetImage() {
    requestIdRef.current += 1;
    setResultImage(null);
    setStatus("idle");
    setError("");
  }

  return (
    <main style={styles.page}>
      <header style={styles.header}>
        <div>
          <p style={styles.eyebrow}>IMAGE LAB / WORKER RUNTIME</p>
          <h1 style={styles.title}>Worker-Based Image Processing</h1>
          <p style={styles.subtitle}>
            Transform image pixels without blocking the interface.
          </p>
        </div>
        <span style={styles.workerBadge}>Web Worker</span>
      </header>

      <div style={styles.layout}>
        <section style={styles.panel}>
          <h2 style={styles.sectionTitle}>Image preview</h2>

          <div style={styles.uploadRow}>
            <label style={styles.fileLabel}>
              Upload image
              <input
                data-testid="image-upload"
                type="file"
                accept="image/*"
                onChange={handleUpload}
                style={styles.fileInput}
              />
            </label>

            <button
              type="button"
              data-testid="sample-image"
              onClick={loadSampleImage}
              style={styles.secondaryButton}
            >
              Load sample image
            </button>
          </div>

          <div style={styles.canvasContainer}>
            {displayedImage ? (
              <canvas
                data-testid="image-canvas"
                aria-label="Processed image preview"
                style={styles.canvas}
              />
            ) : (
              <div style={styles.emptyState}>
                Load an image to begin processing.
              </div>
            )}
          </div>

          <div data-testid="image-dimensions" style={styles.dimensions}>
            {displayedImage
              ? `${displayedImage.width} × ${displayedImage.height} pixels`
              : "No image loaded"}
          </div>

          <div
            data-testid="processing-status"
            role="status"
            aria-live="polite"
            style={{
              ...styles.status,
              ...(status === "error" ? styles.errorStatus : {}),
              ...(status === "completed" ? styles.successStatus : {}),
            }}
          >
            {status === "processing"
              ? "Processing image in worker..."
              : status === "completed"
                ? "Processing completed."
                : status === "error"
                  ? "Processing failed."
                  : "Ready"}
          </div>

          {error && (
            <p
              data-testid="processing-error"
              role="alert"
              style={styles.errorText}
            >
              {error}
            </p>
          )}
        </section>

        <section style={styles.panel}>
          <h2 style={styles.sectionTitle}>Transform settings</h2>

          <label htmlFor="operation" style={styles.label}>
            Operation
          </label>
          <select
            id="operation"
            value={operation}
            onChange={(event) => setOperation(event.target.value)}
            style={styles.control}
          >
            <option value="resize">Resize</option>
            <option value="crop">Crop</option>
            <option value="filter">Filter</option>
          </select>

          {operation === "resize" && (
            <div style={styles.controlGroup}>
              <label htmlFor="resize-width" style={styles.label}>
                Width
              </label>
              <input
                id="resize-width"
                data-testid="resize-width"
                type="number"
                min="1"
                value={resizeWidth}
                onChange={(event) => setResizeWidth(event.target.value)}
                style={styles.control}
              />

              <label htmlFor="resize-height" style={styles.label}>
                Height
              </label>
              <input
                id="resize-height"
                data-testid="resize-height"
                type="number"
                min="1"
                value={resizeHeight}
                onChange={(event) => setResizeHeight(event.target.value)}
                style={styles.control}
              />
            </div>
          )}

          {operation === "crop" && (
            <div style={styles.controlGroup}>
              <label htmlFor="crop-x" style={styles.label}>
                X position
              </label>
              <input
                id="crop-x"
                data-testid="crop-x"
                type="number"
                min="0"
                value={cropX}
                onChange={(event) => setCropX(event.target.value)}
                style={styles.control}
              />

              <label htmlFor="crop-y" style={styles.label}>
                Y position
              </label>
              <input
                id="crop-y"
                data-testid="crop-y"
                type="number"
                min="0"
                value={cropY}
                onChange={(event) => setCropY(event.target.value)}
                style={styles.control}
              />

              <label htmlFor="crop-width" style={styles.label}>
                Crop width
              </label>
              <input
                id="crop-width"
                data-testid="crop-width"
                type="number"
                min="1"
                value={cropWidth}
                onChange={(event) => setCropWidth(event.target.value)}
                style={styles.control}
              />

              <label htmlFor="crop-height" style={styles.label}>
                Crop height
              </label>
              <input
                id="crop-height"
                data-testid="crop-height"
                type="number"
                min="1"
                value={cropHeight}
                onChange={(event) => setCropHeight(event.target.value)}
                style={styles.control}
              />
            </div>
          )}

          {operation === "filter" && (
            <div style={styles.controlGroup}>
              <label htmlFor="filter-select" style={styles.label}>
                Filter
              </label>
              <select
                id="filter-select"
                data-testid="filter-select"
                value={filter}
                onChange={(event) => setFilter(event.target.value)}
                style={styles.control}
              >
                <option value="grayscale">Grayscale</option>
                <option value="sepia">Sepia</option>
                <option value="invert">Invert</option>
                <option value="brightness">Brightness</option>
              </select>

              {filter === "brightness" && (
                <>
                  <label htmlFor="brightness" style={styles.label}>
                    Brightness: {brightness}
                  </label>
                  <input
                    id="brightness"
                    data-testid="brightness"
                    type="range"
                    min="-100"
                    max="100"
                    value={brightness}
                    onChange={(event) => setBrightness(event.target.value)}
                    style={styles.range}
                  />
                </>
              )}
            </div>
          )}

          <button
            type="button"
            data-testid="process-image"
            onClick={processCurrentImage}
            disabled={!originalImage}
            style={styles.primaryButton}
          >
            Process in worker
          </button>

          <button
            type="button"
            data-testid="reset-image"
            onClick={resetImage}
            disabled={!originalImage}
            style={styles.secondaryButton}
          >
            Reset to original
          </button>
        </section>
      </div>
    </main>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    padding: "32px",
    background: "#f1f5f9",
    color: "#172033",
    fontFamily: "Inter, system-ui, sans-serif",
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "16px",
    marginBottom: "24px",
  },
  eyebrow: {
    margin: "0 0 7px",
    color: "#64748b",
    fontSize: "11px",
    fontWeight: 700,
    letterSpacing: "1.4px",
  },
  title: { margin: 0, fontSize: "29px" },
  subtitle: { margin: "7px 0 0", color: "#64748b", fontSize: "13px" },
  workerBadge: {
    padding: "8px 12px",
    borderRadius: "20px",
    background: "#dcfce7",
    color: "#166534",
    fontSize: "12px",
    fontWeight: 700,
  },
  layout: {
    display: "grid",
    gridTemplateColumns: "minmax(0, 1.4fr) minmax(280px, 0.6fr)",
    gap: "18px",
    alignItems: "start",
  },
  panel: {
    minWidth: 0,
    padding: "20px",
    border: "1px solid #e2e8f0",
    borderRadius: "12px",
    background: "white",
  },
  sectionTitle: { margin: "0 0 17px", fontSize: "16px" },
  uploadRow: {
    display: "flex",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "10px",
    marginBottom: "14px",
  },
  fileLabel: {
    display: "inline-flex",
    padding: "9px 12px",
    borderRadius: "7px",
    background: "#eff6ff",
    color: "#1d4ed8",
    fontSize: "12px",
    cursor: "pointer",
  },
  fileInput: { width: "1px", height: "1px", opacity: 0, position: "absolute" },
  canvasContainer: {
    display: "grid",
    placeItems: "center",
    minHeight: "300px",
    overflow: "auto",
    padding: "14px",
    border: "1px dashed #cbd5e1",
    borderRadius: "9px",
    background: "#f8fafc",
  },
  canvas: {
    maxWidth: "100%",
    maxHeight: "420px",
    imageRendering: "pixelated",
  },
  emptyState: { color: "#94a3b8", fontSize: "13px" },
  dimensions: {
    marginTop: "11px",
    color: "#64748b",
    fontSize: "12px",
  },
  status: {
    marginTop: "14px",
    padding: "11px",
    borderRadius: "7px",
    background: "#f1f5f9",
    color: "#475569",
    fontSize: "12px",
  },
  successStatus: { background: "#dcfce7", color: "#166534" },
  errorStatus: { background: "#fee2e2", color: "#991b1b" },
  errorText: { color: "#b91c1c", fontSize: "12px" },
  label: {
    display: "block",
    margin: "12px 0 6px",
    color: "#475569",
    fontSize: "12px",
    fontWeight: 600,
  },
  control: {
    boxSizing: "border-box",
    width: "100%",
    padding: "9px 10px",
    border: "1px solid #cbd5e1",
    borderRadius: "7px",
    background: "white",
    color: "#172033",
    font: "inherit",
    fontSize: "12px",
  },
  controlGroup: { marginTop: "10px" },
  range: { width: "100%" },
  primaryButton: {
    width: "100%",
    marginTop: "20px",
    padding: "11px",
    border: 0,
    borderRadius: "7px",
    background: "#1d4ed8",
    color: "white",
    fontSize: "12px",
    cursor: "pointer",
  },
  secondaryButton: {
    padding: "9px 12px",
    border: "1px solid #cbd5e1",
    borderRadius: "7px",
    background: "white",
    color: "#334155",
    fontSize: "12px",
    cursor: "pointer",
  },
};
