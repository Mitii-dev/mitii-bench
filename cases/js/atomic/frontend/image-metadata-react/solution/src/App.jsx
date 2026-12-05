import { useEffect, useRef, useState } from "react";
import * as exifr from "exifr";

const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];

const ORIENTATION_LABELS = {
  1: "Normal",
  2: "Mirrored horizontally",
  3: "Rotated 180°",
  4: "Mirrored vertically",
  5: "Mirrored horizontally and rotated 270° clockwise",
  6: "Rotated 90° clockwise",
  7: "Mirrored horizontally and rotated 90° clockwise",
  8: "Rotated 270° clockwise",
};

const styles = {
  page: {
    minHeight: "100vh",
    padding: 24,
    background: "#f3f5f9",
    color: "#172033",
    fontFamily: "Arial, sans-serif",
  },
  container: {
    maxWidth: 1000,
    margin: "0 auto",
    display: "grid",
    gap: 18,
  },
  panel: {
    background: "#fff",
    border: "1px solid #dce2eb",
    borderRadius: 12,
    padding: 20,
  },
  button: {
    padding: "10px 14px",
    border: "1px solid #cbd3df",
    borderRadius: 7,
    background: "#fff",
    color: "#172033",
    cursor: "pointer",
    fontWeight: 600,
  },
  primaryButton: {
    padding: "10px 14px",
    border: "1px solid #245b9e",
    borderRadius: 7,
    background: "#245b9e",
    color: "#fff",
    cursor: "pointer",
    fontWeight: 600,
  },
  disabledButton: {
    opacity: 0.5,
    cursor: "not-allowed",
  },
  input: {
    display: "block",
    width: "100%",
    maxWidth: 400,
    padding: 10,
    border: "1px solid #cbd3df",
    borderRadius: 7,
    background: "#fff",
  },
  preview: {
    display: "block",
    maxWidth: "100%",
    maxHeight: 420,
    objectFit: "contain",
    borderRadius: 8,
    background: "#edf0f5",
  },
  metadataGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
    gap: 12,
  },
  metadataItem: {
    padding: 12,
    background: "#f6f8fb",
    border: "1px solid #e4e9f0",
    borderRadius: 8,
    overflowWrap: "anywhere",
  },
  label: {
    display: "block",
    color: "#657188",
    fontSize: 12,
    marginBottom: 6,
  },
  value: {
    fontSize: 14,
    fontWeight: 600,
  },
  muted: {
    color: "#657188",
    fontSize: 13,
  },
  error: {
    padding: 12,
    marginTop: 12,
    borderRadius: 7,
    color: "#a12d2d",
    background: "#fff0ef",
    border: "1px solid #f0c4c0",
  },
  success: {
    padding: 12,
    marginTop: 12,
    borderRadius: 7,
    color: "#17633d",
    background: "#edf9f1",
    border: "1px solid #b9e2c7",
  },
  actions: {
    display: "flex",
    flexWrap: "wrap",
    gap: 10,
    marginTop: 14,
  },
};

function formatFileSize(bytes) {
  if (!Number.isFinite(bytes)) return "Unknown";

  if (bytes < 1024) return `${bytes} B`;

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatOrientation(orientation) {
  if (!orientation) return "Not available";

  const description = ORIENTATION_LABELS[orientation];

  return description
    ? `${orientation} — ${description}`
    : `${orientation} — Unknown orientation`;
}

function formatCaptureDate(value) {
  if (!value) return "Not available";

  if (value instanceof Date) {
    return Number.isNaN(value.getTime())
      ? "Not available"
      : value.toLocaleString();
  }

  return String(value);
}

function MetadataItem({ label, value, testId }) {
  return (
    <div style={styles.metadataItem}>
      <span style={styles.label}>{label}</span>
      <span data-testid={testId} style={styles.value}>
        {value || "Not available"}
      </span>
    </div>
  );
}

export function App() {
  const previewRef = useRef(null);

  const [file, setFile] = useState(null);
  const [imageUrl, setImageUrl] = useState("");
  const [dimensions, setDimensions] = useState(null);
  const [metadata, setMetadata] = useState(null);
  const [metadataStatus, setMetadataStatus] = useState(
    "Select an image to inspect its metadata.",
  );
  const [error, setError] = useState("");
  const [exportUrl, setExportUrl] = useState("");

  useEffect(() => {
    return () => {
      if (imageUrl) {
        URL.revokeObjectURL(imageUrl);
      }
    };
  }, [imageUrl]);

  useEffect(() => {
    if (!file) return undefined;

    let active = true;

    async function readMetadata() {
      setMetadata(null);
      setMetadataStatus("Reading image metadata...");

      try {
        const result = await exifr.parse(file);

        if (!active) return;

        setMetadata(result || {});
        setMetadataStatus(
          result && Object.keys(result).length > 0
            ? "Image metadata loaded."
            : "No supported embedded metadata found.",
        );
      } catch {
        if (!active) return;

        setMetadata({});
        setMetadataStatus("No readable embedded metadata found.");
      }
    }

    readMetadata();

    return () => {
      active = false;
    };
  }, [file]);

  function handleFileChange(event) {
    const selectedFile = event.target.files?.[0];

    if (!selectedFile) return;

    setError("");
    setExportUrl("");
    setDimensions(null);
    setMetadata(null);

    if (!ACCEPTED_TYPES.includes(selectedFile.type)) {
      setFile(null);
      setImageUrl("");
      setMetadataStatus("Unsupported image type.");
      setError("Choose a JPEG, PNG, or WebP image.");
      event.target.value = "";
      return;
    }

    const nextUrl = URL.createObjectURL(selectedFile);

    setFile(selectedFile);
    setImageUrl(nextUrl);
    setMetadataStatus("Reading image metadata...");
  }

  function handleImageLoad(event) {
    const image = event.currentTarget;

    if (!image.naturalWidth || !image.naturalHeight) {
      setDimensions(null);
      setError("The selected image has invalid dimensions.");
      return;
    }

    setDimensions({
      width: image.naturalWidth,
      height: image.naturalHeight,
    });

    setError("");
  }

  function handleImageError() {
    setDimensions(null);
    setError("The selected image could not be decoded.");
  }

  function exportCleanImage() {
    const image = previewRef.current;

    if (!image || !dimensions) {
      setError("Load an image before exporting.");
      return;
    }

    try {
      const canvas = document.createElement("canvas");
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;

      const context = canvas.getContext("2d");

      if (!context) {
        throw new Error("Canvas context is unavailable.");
      }

      context.drawImage(image, 0, 0, canvas.width, canvas.height);

      // Re-encoding to PNG removes source EXIF and other embedded metadata.
      const cleanPng = canvas.toDataURL("image/png");

      if (!cleanPng.startsWith("data:image/png")) {
        throw new Error("PNG export failed.");
      }

      setExportUrl(cleanPng);
      setError("");
    } catch {
      setExportUrl("");
      setError("Unable to export this image. Please try another image.");
    }
  }

  function downloadCleanImage() {
    if (!exportUrl || !file) return;

    const baseName = file.name.replace(/\.[^.]+$/, "") || "image";
    const anchor = document.createElement("a");

    anchor.href = exportUrl;
    anchor.download = `${baseName}-clean.png`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
  }

  const camera =
    [metadata?.Make, metadata?.Model].filter(Boolean).join(" ") ||
    "Not available";

  return (
    <main style={styles.page}>
      <div style={styles.container}>
        <header>
          <h1 style={{ margin: "0 0 8px" }}>Image Metadata Inspector</h1>
          <p style={styles.muted}>
            Inspect image dimensions and embedded metadata, then export a clean
            image without embedded metadata.
          </p>
        </header>

        <section style={styles.panel}>
          <h2 style={{ marginTop: 0, fontSize: 18 }}>Select image</h2>

          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            data-testid="metadata-file-input"
            aria-label="Select an image"
            onChange={handleFileChange}
            style={styles.input}
          />

          {file && imageUrl && (
            <div style={{ marginTop: 18 }}>
              <img
                ref={previewRef}
                src={imageUrl}
                alt="Selected image preview"
                data-testid="metadata-preview"
                onLoad={handleImageLoad}
                onError={handleImageError}
                style={styles.preview}
              />
            </div>
          )}

          {error && (
            <div data-testid="metadata-error" role="alert" style={styles.error}>
              {error}
            </div>
          )}
        </section>

        <section style={styles.panel}>
          <h2 style={{ marginTop: 0, fontSize: 18 }}>Image metadata</h2>

          <p data-testid="metadata-status" style={styles.muted}>
            {metadataStatus}
          </p>

          {file && (
            <div style={styles.metadataGrid}>
              <MetadataItem
                label="File name"
                value={file.name}
                testId="metadata-filename"
              />
              <MetadataItem
                label="Format"
                value={file.type || "Unknown"}
                testId="metadata-format"
              />
              <MetadataItem
                label="File size"
                value={formatFileSize(file.size)}
                testId="metadata-file-size"
              />
              <MetadataItem
                label="Dimensions"
                value={
                  dimensions
                    ? `${dimensions.width} × ${dimensions.height} px`
                    : "Loading..."
                }
                testId="metadata-dimensions"
              />
              <MetadataItem
                label="EXIF orientation"
                value={formatOrientation(metadata?.Orientation)}
                testId="metadata-orientation"
              />
              <MetadataItem
                label="Camera"
                value={camera}
                testId="metadata-camera"
              />
              <MetadataItem
                label="Capture date"
                value={formatCaptureDate(
                  metadata?.DateTimeOriginal || metadata?.CreateDate,
                )}
                testId="metadata-captured-at"
              />
            </div>
          )}
        </section>

        <section style={styles.panel}>
          <h2 style={{ marginTop: 0, fontSize: 18 }}>Export clean image</h2>

          <p style={styles.muted}>
            Export re-encodes the decoded image as PNG. The resulting image does
            not retain the original embedded metadata.
          </p>

          <div style={styles.actions}>
            <button
              type="button"
              data-testid="export-clean-image"
              style={{
                ...styles.primaryButton,
                ...(!dimensions ? styles.disabledButton : {}),
              }}
              disabled={!dimensions}
              onClick={exportCleanImage}
            >
              Export without metadata
            </button>

            <button
              type="button"
              data-testid="download-clean-image"
              style={{
                ...styles.button,
                ...(!exportUrl ? styles.disabledButton : {}),
              }}
              disabled={!exportUrl}
              onClick={downloadCleanImage}
            >
              Download clean PNG
            </button>
          </div>

          {exportUrl && (
            <div
              data-testid="export-result"
              role="status"
              style={styles.success}
            >
              Metadata removed. Clean PNG export is ready.
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
