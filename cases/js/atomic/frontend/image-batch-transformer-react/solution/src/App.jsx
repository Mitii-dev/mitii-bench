import { useEffect, useRef, useState } from "react";

const initialSettings = {
  width: "",
  height: "",
  rotation: "0",
  format: "image/png",
  quality: "0.9",
};

const formatExtensions = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
};

function getOutputDimensions(width, height, maxWidth, maxHeight) {
  const bounds = [];

  if (maxWidth > 0) bounds.push(maxWidth / width);
  if (maxHeight > 0) bounds.push(maxHeight / height);

  const scale = bounds.length ? Math.min(1, ...bounds) : 1;

  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

async function transformImage(file, settings) {
  if (!file.type.startsWith("image/")) {
    throw new Error("Unsupported file type. Select an image file.");
  }

  if (!formatExtensions[settings.format]) {
    throw new Error("Unsupported output format.");
  }

  if (typeof createImageBitmap !== "function") {
    throw new Error("Image processing is not supported in this browser.");
  }

  const bitmap = await createImageBitmap(file);

  try {
    const dimensions = getOutputDimensions(
      bitmap.width,
      bitmap.height,
      Number(settings.width),
      Number(settings.height),
    );

    const rotation = Number(settings.rotation);
    const isSideways = rotation === 90 || rotation === 270;

    const canvas = document.createElement("canvas");
    canvas.width = isSideways ? dimensions.height : dimensions.width;
    canvas.height = isSideways ? dimensions.width : dimensions.height;

    const context = canvas.getContext("2d");

    if (!context) {
      throw new Error("Unable to create an image processing context.");
    }

    context.translate(canvas.width / 2, canvas.height / 2);
    context.rotate((rotation * Math.PI) / 180);
    context.drawImage(
      bitmap,
      -dimensions.width / 2,
      -dimensions.height / 2,
      dimensions.width,
      dimensions.height,
    );

    const blob = await new Promise((resolve, reject) => {
      canvas.toBlob(
        (result) => {
          if (result) resolve(result);
          else reject(new Error("Image export failed."));
        },
        settings.format,
        Number(settings.quality),
      );
    });

    return blob;
  } finally {
    bitmap.close?.();
  }
}

export function App() {
  const [items, setItems] = useState([]);
  const [settings, setSettings] = useState(initialSettings);
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [summary, setSummary] = useState("");
  const outputUrls = useRef([]);

  useEffect(() => {
    return () => {
      outputUrls.current.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  function clearOutputUrls() {
    outputUrls.current.forEach((url) => URL.revokeObjectURL(url));
    outputUrls.current = [];
  }

  function handleFileSelection(event) {
    const files = Array.from(event.target.files || []);

    clearOutputUrls();
    setProgress(0);
    setSummary("");

    setItems(
      files.map((file, index) => ({
        id: `${index}-${file.name}`,
        file,
        status: "Pending",
        error: "",
        outputUrl: "",
        outputName: "",
      })),
    );

    event.target.value = "";
  }

  function updateSetting(key, value) {
    setSettings((current) => ({ ...current, [key]: value }));
  }

  async function processQueue() {
    if (processing || items.length === 0) return;

    setProcessing(true);
    setProgress(0);
    setSummary("");

    let completed = 0;
    let failed = 0;

    const queue = [...items];

    for (const item of queue) {
      setItems((current) =>
        current.map((entry) =>
          entry.id === item.id
            ? { ...entry, status: "Processing", error: "" }
            : entry,
        ),
      );

      try {
        const blob = await transformImage(item.file, settings);
        const outputUrl = URL.createObjectURL(blob);
        outputUrls.current.push(outputUrl);

        const extension = formatExtensions[settings.format];
        const outputName = `${item.file.name.replace(/\.[^.]+$/, "")}.${extension}`;

        setItems((current) =>
          current.map((entry) =>
            entry.id === item.id
              ? {
                  ...entry,
                  status: "Completed",
                  outputUrl,
                  outputName,
                  error: "",
                }
              : entry,
          ),
        );
      } catch (error) {
        failed += 1;

        setItems((current) =>
          current.map((entry) =>
            entry.id === item.id
              ? {
                  ...entry,
                  status: "Failed",
                  error: error.message || "Image processing failed.",
                }
              : entry,
          ),
        );
      }

      completed += 1;
      setProgress(completed);
    }

    setProcessing(false);
    setSummary(
      `${completed - failed} completed, ${failed} failed out of ${queue.length} images.`,
    );
  }

  const completedCount = items.filter(
    (item) => item.status === "Completed",
  ).length;

  const failedCount = items.filter((item) => item.status === "Failed").length;

  return (
    <main
      data-testid="batch-transformer"
      style={{
        maxWidth: 900,
        margin: "40px auto",
        padding: 24,
        fontFamily: "Arial, sans-serif",
        color: "#1f2937",
      }}
    >
      <h1>Batch Image Transformer</h1>
      <p>Select images, configure transformations, and process the queue.</p>

      <section style={sectionStyle}>
        <h2>1. Select images</h2>
        <input
          data-testid="image-file-input"
          aria-label="Select images"
          type="file"
          accept="image/*"
          multiple
          disabled={processing}
          onChange={handleFileSelection}
        />
      </section>

      <section style={sectionStyle}>
        <h2>2. Transformation settings</h2>

        <div style={settingsGrid}>
          <label>
            Maximum width (px)
            <input
              data-testid="transform-width"
              aria-label="Maximum width"
              type="number"
              min="1"
              value={settings.width}
              disabled={processing}
              onChange={(event) => updateSetting("width", event.target.value)}
            />
          </label>

          <label>
            Maximum height (px)
            <input
              data-testid="transform-height"
              aria-label="Maximum height"
              type="number"
              min="1"
              value={settings.height}
              disabled={processing}
              onChange={(event) => updateSetting("height", event.target.value)}
            />
          </label>

          <label>
            Rotation
            <select
              data-testid="transform-rotation"
              aria-label="Rotation"
              value={settings.rotation}
              disabled={processing}
              onChange={(event) =>
                updateSetting("rotation", event.target.value)
              }
            >
              <option value="0">0°</option>
              <option value="90">90°</option>
              <option value="180">180°</option>
              <option value="270">270°</option>
            </select>
          </label>

          <label>
            Output format
            <select
              data-testid="transform-format"
              aria-label="Output format"
              value={settings.format}
              disabled={processing}
              onChange={(event) => updateSetting("format", event.target.value)}
            >
              <option value="image/png">PNG</option>
              <option value="image/jpeg">JPEG</option>
              <option value="image/webp">WebP</option>
            </select>
          </label>

          <label>
            Quality
            <input
              data-testid="transform-quality"
              aria-label="Output quality"
              type="number"
              min="0.1"
              max="1"
              step="0.1"
              value={settings.quality}
              disabled={processing || settings.format === "image/png"}
              onChange={(event) => updateSetting("quality", event.target.value)}
            />
          </label>
        </div>
      </section>

      <section style={sectionStyle}>
        <h2>3. Processing queue</h2>

        <div data-testid="image-queue" aria-live="polite">
          {items.length === 0 ? (
            <p>No images selected.</p>
          ) : (
            items.map((item) => (
              <article
                data-testid="queue-item"
                key={item.id}
                style={queueItemStyle}
              >
                <div>
                  <strong>{item.file.name}</strong>
                  <p data-testid="item-status">Status: {item.status}</p>

                  {item.error && (
                    <p data-testid="item-error" role="alert">
                      {item.error}
                    </p>
                  )}

                  {item.outputUrl && (
                    <a
                      data-testid="transformed-download"
                      href={item.outputUrl}
                      download={item.outputName}
                    >
                      Download transformed image
                    </a>
                  )}
                </div>
              </article>
            ))
          )}
        </div>

        <button
          data-testid="start-processing"
          type="button"
          disabled={processing || items.length === 0}
          onClick={processQueue}
          style={buttonStyle}
        >
          {processing ? "Processing..." : "Start processing"}
        </button>
      </section>

      <section style={sectionStyle}>
        <h2>Progress</h2>
        <progress
          data-testid="queue-progress"
          value={progress}
          max={items.length || 1}
          style={{ width: "100%" }}
        />
        <p data-testid="progress-count">
          {progress} / {items.length} processed
        </p>

        <p data-testid="queue-summary" aria-live="polite">
          {summary || `${completedCount} completed, ${failedCount} failed.`}
        </p>
      </section>
    </main>
  );
}

const sectionStyle = {
  border: "1px solid #d1d5db",
  borderRadius: 8,
  padding: 18,
  marginTop: 20,
};

const settingsGrid = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
  gap: 16,
};

const queueItemStyle = {
  padding: 12,
  border: "1px solid #e5e7eb",
  borderRadius: 6,
  marginBottom: 10,
};

const buttonStyle = {
  marginTop: 16,
  padding: "10px 18px",
  border: 0,
  borderRadius: 6,
  background: "#1d4ed8",
  color: "#fff",
  cursor: "pointer",
};
