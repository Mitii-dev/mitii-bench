import { useCallback, useEffect, useRef, useState } from "react";

function createId() {
  return `download-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function validateDownloadUrl(value) {
  try {
    const url = new URL(value);

    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

function formatBytes(bytes) {
  if (bytes === 0) return "0 Bytes";

  const units = ["Bytes", "KB", "MB", "GB"];
  const index = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1,
  );

  return `${(bytes / 1024 ** index).toFixed(index ? 2 : 0)} ${units[index]}`;
}

function getFilenameFromUrl(url) {
  try {
    const pathname = new URL(url).pathname;
    const segment = pathname.split("/").filter(Boolean).pop();

    return segment ? decodeURIComponent(segment) : "download";
  } catch {
    return "download";
  }
}

function triggerBrowserDownload(blob, filename) {
  if (
    typeof Blob === "undefined" ||
    typeof URL === "undefined" ||
    typeof URL.createObjectURL !== "function" ||
    typeof URL.revokeObjectURL !== "function"
  ) {
    throw new Error(
      "This browser does not support Blob-based downloads. Open the file URL directly instead.",
    );
  }

  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement("a");

  try {
    anchor.href = objectUrl;
    anchor.download = filename;
    anchor.style.display = "none";

    document.body.appendChild(anchor);
    anchor.click();
  } finally {
    anchor.remove();
    URL.revokeObjectURL(objectUrl);
  }
}

async function readDownload(response, onProgress) {
  const header = response.headers?.get?.("Content-Length");
  const total =
    header && Number.isFinite(Number(header)) ? Number(header) : null;

  if (response.body?.getReader) {
    const reader = response.body.getReader();
    const chunks = [];
    let received = 0;

    try {
      while (true) {
        const { done, value } = await reader.read();

        if (done) break;

        chunks.push(value);
        received += value.byteLength;

        if (total !== null && total > 0) {
          onProgress({
            received,
            total,
            percentage: Math.min(99, Math.floor((received / total) * 100)),
          });
        } else {
          onProgress({
            received,
            total: null,
            percentage: null,
          });
        }
      }
    } catch (error) {
      try {
        await reader.cancel();
      } catch {
        // The stream may already be closed.
      }

      throw error;
    }

    return new Blob(chunks, {
      type:
        response.headers?.get?.("Content-Type") || "application/octet-stream",
    });
  }

  if (typeof response.blob === "function") {
    const blob = await response.blob();

    onProgress({
      received: blob.size,
      total: total ?? null,
      percentage: total && total > 0 ? 99 : null,
    });

    return blob;
  }

  throw new Error("The browser could not read the download response.");
}

export function App() {
  const [url, setUrl] = useState("");
  const [filename, setFilename] = useState("");
  const [inputError, setInputError] = useState("");
  const [downloads, setDownloads] = useState([]);
  const queueRef = useRef([]);
  const jobsRef = useRef(new Map());
  const processingRef = useRef(false);
  const controllerRef = useRef(null);
  const mountedRef = useRef(true);

  const updateDownload = useCallback((id, changes) => {
    const existing = jobsRef.current.get(id);

    if (!existing) return;

    const updated = { ...existing, ...changes };
    jobsRef.current.set(id, updated);

    if (mountedRef.current) {
      setDownloads((current) =>
        current.map((item) => (item.id === id ? updated : item)),
      );
    }
  }, []);

  const processQueue = useCallback(async () => {
    if (processingRef.current) return;

    processingRef.current = true;

    try {
      while (queueRef.current.length > 0) {
        const id = queueRef.current.shift();
        const job = jobsRef.current.get(id);

        if (!job || job.status !== "Queued") continue;

        updateDownload(id, {
          status: "Downloading",
          progress: 0,
          error: "",
          indeterminate: true,
        });

        const controller = new AbortController();
        controllerRef.current = controller;

        try {
          const response = await fetch(job.url, {
            method: "GET",
            signal: controller.signal,
          });

          if (!response.ok) {
            throw new Error(
              `Download failed with HTTP status ${response.status}.`,
            );
          }

          const blob = await readDownload(response, (progress) => {
            updateDownload(id, {
              progress: progress.percentage,
              indeterminate: progress.percentage === null,
              receivedBytes: progress.received,
              totalBytes: progress.total,
            });
          });

          if (!mountedRef.current) return;

          triggerBrowserDownload(blob, job.filename);

          updateDownload(id, {
            status: "Completed",
            progress: 100,
            indeterminate: false,
            error: "",
          });
        } catch (error) {
          if (!mountedRef.current) return;

          updateDownload(id, {
            status: "Failed",
            error: error.message || "Download failed. Please retry.",
            indeterminate: false,
          });
        } finally {
          if (controllerRef.current === controller) {
            controllerRef.current = null;
          }
        }
      }
    } finally {
      processingRef.current = false;
    }
  }, [updateDownload]);

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
      controllerRef.current?.abort();
      queueRef.current = [];
    };
  }, []);

  const addDownload = (event) => {
    event.preventDefault();
    setInputError("");

    const trimmedUrl = url.trim();
    const trimmedFilename = filename.trim();

    if (!validateDownloadUrl(trimmedUrl)) {
      setInputError("Enter a valid HTTP or HTTPS URL.");
      return;
    }

    if (!trimmedFilename) {
      setInputError("Enter a filename.");
      return;
    }

    const duplicate = [...jobsRef.current.values()].some(
      (job) =>
        job.url === trimmedUrl &&
        ["Queued", "Downloading", "Completed"].includes(job.status),
    );

    if (duplicate) {
      setInputError("This URL is already queued, downloading, or completed.");
      return;
    }

    const job = {
      id: createId(),
      url: trimmedUrl,
      filename: trimmedFilename,
      status: "Queued",
      progress: 0,
      indeterminate: true,
      receivedBytes: 0,
      totalBytes: null,
      error: "",
    };

    jobsRef.current.set(job.id, job);
    queueRef.current.push(job.id);
    setDownloads((current) => [...current, job]);

    setUrl("");
    setFilename("");

    void processQueue();
  };

  const retryDownload = (job) => {
    if (job.status !== "Failed") return;

    updateDownload(job.id, {
      status: "Queued",
      progress: 0,
      indeterminate: true,
      receivedBytes: 0,
      totalBytes: null,
      error: "",
    });

    queueRef.current.push(job.id);
    void processQueue();
  };

  return (
    <main
      data-testid="download-manager"
      style={{
        maxWidth: "900px",
        margin: "40px auto",
        padding: "24px",
        fontFamily: "Arial, sans-serif",
        color: "#1f2937",
      }}
    >
      <header style={{ marginBottom: "24px" }}>
        <h1 style={{ margin: "0 0 8px" }}>Multi-File Download Manager</h1>
        <p style={{ margin: 0, color: "#64748b" }}>
          Queue files, monitor progress, and retry unsuccessful downloads.
        </p>
      </header>

      <form
        onSubmit={addDownload}
        style={{
          display: "grid",
          gap: "12px",
          padding: "18px",
          border: "1px solid #e2e8f0",
          borderRadius: "10px",
          marginBottom: "20px",
        }}
      >
        <label htmlFor="download-url">File URL</label>
        <input
          id="download-url"
          data-testid="download-url"
          type="text"
          inputMode="url"
          value={url}
          onChange={(event) => setUrl(event.target.value)}
          placeholder="https://example.com/file.zip"
        />

        <label htmlFor="download-filename">Save as</label>
        <input
          id="download-filename"
          data-testid="download-filename"
          value={filename}
          onChange={(event) => setFilename(event.target.value)}
          placeholder="file.zip"
        />

        <button type="submit" data-testid="add-download">
          Add Download
        </button>

        {inputError && (
          <p data-testid="download-error" role="alert">
            {inputError}
          </p>
        )}
      </form>

      <aside
        data-testid="download-limitations"
        role="note"
        style={{
          padding: "14px",
          borderRadius: "8px",
          background: "#eff6ff",
          color: "#1e40af",
          marginBottom: "22px",
          lineHeight: 1.5,
        }}
      >
        <strong>Browser download limitations</strong>
        <ul style={{ marginBottom: 0 }}>
          <li>
            Cross-origin downloads may fail if the server does not allow CORS.
          </li>
          <li>Progress may be unavailable without a Content-Length header.</li>
          <li>
            The browser controls the final save experience and download prompts.
          </li>
          <li>
            Downloads are not guaranteed to continue after this page is closed.
          </li>
        </ul>
      </aside>

      <section
        data-testid="download-list"
        aria-label="Download queue"
        style={{ display: "grid", gap: "12px" }}
      >
        {downloads.length === 0 ? (
          <p style={{ color: "#64748b" }}>No downloads added yet.</p>
        ) : (
          downloads.map((job) => (
            <article
              key={job.id}
              data-testid="download-item"
              data-download-id={job.id}
              style={{
                border: "1px solid #e2e8f0",
                borderRadius: "10px",
                padding: "16px",
                background: "#f8fafc",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  gap: "12px",
                  flexWrap: "wrap",
                }}
              >
                <strong data-testid="download-file-name">{job.filename}</strong>

                <span data-testid="download-status">{job.status}</span>
              </div>

              <p
                data-testid="download-source-url"
                style={{
                  overflowWrap: "anywhere",
                  color: "#64748b",
                  fontSize: "13px",
                }}
              >
                {job.url}
              </p>

              <div style={{ marginTop: "12px" }}>
                {job.indeterminate ? (
                  <p data-testid="download-progress">
                    {job.status === "Downloading"
                      ? "Progress unavailable"
                      : "Waiting for download"}
                  </p>
                ) : (
                  <p data-testid="download-progress">
                    {job.progress}%
                    {job.totalBytes !== null &&
                      ` (${formatBytes(job.receivedBytes)} / ${formatBytes(job.totalBytes)})`}
                  </p>
                )}

                <progress
                  data-testid="download-progress-bar"
                  value={job.indeterminate ? undefined : job.progress}
                  max="100"
                  aria-label={`${job.filename} download progress`}
                  style={{ width: "100%", height: "10px" }}
                />
              </div>

              {job.error && (
                <p
                  data-testid="download-error"
                  role="alert"
                  style={{ color: "#b91c1c" }}
                >
                  {job.error}
                </p>
              )}

              {job.status === "Failed" && (
                <button
                  type="button"
                  data-testid="retry-download"
                  onClick={() => retryDownload(job)}
                >
                  Retry
                </button>
              )}
            </article>
          ))
        )}
      </section>
    </main>
  );
}
