import React, { useMemo, useRef, useState } from "react";

const CHUNK_SIZE = 256 * 1024;
const STORAGE_CAPACITY = 10 * 1024 * 1024;

const PRIORITY = {
  High: 3,
  Normal: 2,
  Low: 1,
};

const buttonStyle = {
  border: 0,
  borderRadius: 7,
  padding: "8px 11px",
  cursor: "pointer",
  fontSize: 12,
  fontWeight: 600,
};

const inputStyle = {
  padding: "8px 10px",
  border: "1px solid #cbd5e1",
  borderRadius: 7,
  background: "#fff",
  fontSize: 13,
  maxWidth: "100%",
};

function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function makeFileId() {
  return `file-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function isImage(file) {
  return Boolean(file?.type?.startsWith("image/"));
}

function readAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Unable to read this file."));
    reader.readAsDataURL(file);
  });
}

function App() {
  const [files, setFiles] = useState([]);
  const [storageError, setStorageError] = useState(false);
  const [previewId, setPreviewId] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [rotation, setRotation] = useState(0);
  const [scale, setScale] = useState(1);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const cancelledRef = useRef(new Set());
  const pausedRef = useRef(new Set());
  const storageErrorRef = useRef(false);
  const runningRef = useRef(new Set());

  const usedStorage = useMemo(
    () =>
      files
        .filter((file) => file.status === "completed")
        .reduce((total, file) => total + file.size, 0),
    [files],
  );

  const remainingStorage = Math.max(0, STORAGE_CAPACITY - usedStorage);
  const previewFile = files.find((file) => file.id === previewId);

  function updateFile(id, updates) {
    setFiles((current) =>
      current.map((file) => (file.id === id ? { ...file, ...updates } : file)),
    );
  }

  function addFiles(fileList) {
    const selected = Array.from(fileList || []);
    if (!selected.length) return;

    let added = 0;
    let duplicates = 0;
    let rejected = 0;

    setError("");

    setFiles((current) => {
      const next = [...current];

      selected.forEach((file) => {
        const duplicate = next.some(
          (item) =>
            item.name === file.name &&
            item.size === file.size &&
            item.lastModified === file.lastModified,
        );

        if (duplicate) {
          duplicates += 1;
          return;
        }

        const alreadyReserved = next
          .filter((item) => item.status !== "cancelled")
          .reduce((sum, item) => sum + item.size, 0);

        if (file.size > STORAGE_CAPACITY - alreadyReserved) {
          rejected += 1;
          return;
        }

        next.push({
          id: makeFileId(),
          file,
          name: file.name,
          size: file.size,
          type: file.type || "application/octet-stream",
          lastModified: file.lastModified,
          totalChunks: Math.max(1, Math.ceil(file.size / CHUNK_SIZE)),
          completedChunks: 0,
          progress: 0,
          status: "queued",
          priority: "Normal",
          error: "",
        });

        added += 1;
      });

      return next;
    });

    if (duplicates) {
      setNotice(`${duplicates} duplicate file(s) skipped.`);
    } else if (added) {
      setNotice(`${added} file(s) added to the upload queue.`);
    }

    if (rejected) {
      setError(
        `${rejected} file(s) could not be added because the 10 MB storage capacity would be exceeded.`,
      );
    }
  }

  function setPriority(id, priority) {
    updateFile(id, { priority });
  }

  function wait(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  async function uploadFile(id) {
    if (runningRef.current.has(id)) return;

    const item = files.find((file) => file.id === id);
    if (!item) return;

    if (item.status === "completed" || item.status === "cancelled") return;

    runningRef.current.add(id);
    cancelledRef.current.delete(id);
    pausedRef.current.delete(id);

    updateFile(id, { status: "uploading", error: "" });
    setError("");

    let completed = item.completedChunks;

    try {
      for (let chunk = completed; chunk < item.totalChunks; chunk += 1) {
        await wait(35);

        if (cancelledRef.current.has(id)) {
          updateFile(id, { status: "cancelled" });
          return;
        }

        if (pausedRef.current.has(id)) {
          updateFile(id, {
            status: "paused",
            completedChunks: completed,
            progress: Math.round((completed / item.totalChunks) * 100),
          });
          return;
        }

        if (storageErrorRef.current) {
          throw new Error(
            "Storage is unavailable. Retry when storage recovers.",
          );
        }

        completed = chunk + 1;

        updateFile(id, {
          completedChunks: completed,
          progress: Math.round((completed / item.totalChunks) * 100),
          status: "uploading",
        });
      }

      updateFile(id, {
        status: "completed",
        completedChunks: item.totalChunks,
        progress: 100,
        error: "",
      });
    } catch (uploadError) {
      updateFile(id, {
        status: "failed",
        completedChunks: completed,
        progress: Math.round((completed / item.totalChunks) * 100),
        error: uploadError.message,
      });
    } finally {
      runningRef.current.delete(id);
    }
  }

  async function startQueue() {
    const queue = files
      .filter((file) => ["queued", "paused"].includes(file.status))
      .sort(
        (a, b) =>
          PRIORITY[b.priority] - PRIORITY[a.priority] ||
          a.name.localeCompare(b.name),
      );

    if (!queue.length) {
      setNotice("There are no queued or paused files to upload.");
      return;
    }

    for (const item of queue) {
      if (storageErrorRef.current) break;
      await uploadFile(item.id);
    }
  }

  function pauseUpload(id) {
    pausedRef.current.add(id);
  }

  function resumeUpload(id) {
    const item = files.find((file) => file.id === id);
    if (!item || !["paused", "failed"].includes(item.status)) return;

    pausedRef.current.delete(id);
    cancelledRef.current.delete(id);
    uploadFile(id);
  }

  function retryUpload(id) {
    const item = files.find((file) => file.id === id);
    if (!item || item.status !== "failed") return;

    updateFile(id, {
      completedChunks: 0,
      progress: 0,
      status: "queued",
      error: "",
    });

    cancelledRef.current.delete(id);
    pausedRef.current.delete(id);
    setNotice(`${item.name} has been reset and queued for retry.`);
  }

  function cancelUpload(id) {
    cancelledRef.current.add(id);
    pausedRef.current.delete(id);

    const item = files.find((file) => file.id === id);

    if (item && !runningRef.current.has(id)) {
      updateFile(id, { status: "cancelled" });
    }
  }

  function removeFile(id) {
    const item = files.find((file) => file.id === id);

    if (!item || item.status === "uploading") return;

    if (previewId === id) {
      setPreviewId(null);
      setPreviewUrl("");
    }

    setFiles((current) => current.filter((file) => file.id !== id));
  }

  async function openPreview(item) {
    setPreviewId(item.id);
    setRotation(0);
    setScale(1);
    setPreviewUrl("");
    setError("");

    if (!isImage(item.file)) return;

    try {
      const url = await readAsDataUrl(item.file);
      setPreviewUrl(url);
    } catch (previewError) {
      setError(previewError.message);
    }
  }

  async function downloadFile(item) {
    try {
      const url = await readAsDataUrl(item.file);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = item.name;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
    } catch {
      setError(`Unable to download ${item.name}.`);
    }
  }

  async function downloadTransformedImage() {
    if (!previewFile || !isImage(previewFile.file) || !previewUrl) return;

    try {
      const image = new Image();
      image.src = previewUrl;

      await new Promise((resolve, reject) => {
        image.onload = resolve;
        image.onerror = () => reject(new Error("Unable to load image."));
      });

      const radians = (rotation * Math.PI) / 180;
      const sin = Math.abs(Math.sin(radians));
      const cos = Math.abs(Math.cos(radians));
      const width = Math.max(
        1,
        Math.round((image.width * cos + image.height * sin) * scale),
      );
      const height = Math.max(
        1,
        Math.round((image.width * sin + image.height * cos) * scale),
      );

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;

      const context = canvas.getContext("2d");
      if (!context) throw new Error("Image transformation is unavailable.");

      context.translate(width / 2, height / 2);
      context.rotate(radians);
      context.scale(scale, scale);
      context.drawImage(image, -image.width / 2, -image.height / 2);

      const blob = await new Promise((resolve) =>
        canvas.toBlob(resolve, previewFile.type || "image/png"),
      );

      if (!blob) throw new Error("Unable to create transformed image.");

      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `transformed-${previewFile.name}`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    } catch (transformError) {
      setError(transformError.message);
    }
  }

  function toggleStorageError() {
    const next = !storageErrorRef.current;
    storageErrorRef.current = next;
    setStorageError(next);

    setNotice(
      next
        ? "Storage failure simulation enabled."
        : "Storage is available again. Failed uploads can be resumed or retried.",
    );
  }

  const statusColor = {
    queued: "#64748b",
    uploading: "#2563eb",
    paused: "#b45309",
    completed: "#047857",
    failed: "#b91c1c",
    cancelled: "#64748b",
  };

  return (
    <main
      data-testid="file-manager"
      style={{
        minHeight: "100vh",
        padding: 24,
        background: "#f1f5f9",
        color: "#172033",
        fontFamily: "Arial, sans-serif",
      }}
    >
      <div
        style={{ maxWidth: 1180, margin: "0 auto", display: "grid", gap: 18 }}
      >
        <header
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 14,
          }}
        >
          <div>
            <div style={{ color: "#64748b", fontSize: 12, fontWeight: 700 }}>
              STORAGE / FILES
            </div>
            <h1 style={{ margin: "7px 0", fontSize: 28 }}>File Manager</h1>
            <p style={{ margin: 0, color: "#64748b", fontSize: 14 }}>
              Upload, organize, preview, and download your files.
            </p>
          </div>

          <label
            style={{
              ...buttonStyle,
              background: "#1d4ed8",
              color: "#fff",
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
            }}
          >
            + Select files
            <input
              data-testid="file-input"
              type="file"
              multiple
              onChange={(event) => {
                addFiles(event.target.files);
                event.target.value = "";
              }}
              style={{ display: "none" }}
            />
          </label>
        </header>

        {(notice || error) && (
          <div
            role={error ? "alert" : "status"}
            style={{
              padding: 12,
              borderRadius: 8,
              background: error ? "#fef2f2" : "#eff6ff",
              color: error ? "#991b1b" : "#1d4ed8",
              fontSize: 13,
            }}
          >
            {error || notice}
          </div>
        )}

        <section
          data-testid="storage-status"
          style={{
            background: "#fff",
            border: "1px solid #e2e8f0",
            borderRadius: 10,
            padding: 16,
            display: "grid",
            gap: 10,
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              gap: 12,
              flexWrap: "wrap",
            }}
          >
            <div>
              <strong>Storage</strong>
              <div style={{ color: "#64748b", fontSize: 12, marginTop: 4 }}>
                {formatSize(usedStorage)} used of {formatSize(STORAGE_CAPACITY)}
              </div>
            </div>
            <div
              style={{
                fontSize: 13,
                color: storageError ? "#b91c1c" : "#047857",
              }}
            >
              {storageError ? "Storage unavailable" : "Storage available"}
            </div>
          </div>

          <div
            style={{
              height: 9,
              background: "#e2e8f0",
              borderRadius: 99,
              overflow: "hidden",
            }}
          >
            <div
              style={{
                height: "100%",
                width: `${Math.min(100, (usedStorage / STORAGE_CAPACITY) * 100)}%`,
                background: "#2563eb",
              }}
            />
          </div>

          <div style={{ fontSize: 12, color: "#64748b" }}>
            {formatSize(remainingStorage)} available
          </div>

          <label
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              fontSize: 13,
            }}
          >
            <input
              data-testid="storage-error-toggle"
              type="checkbox"
              checked={storageError}
              onChange={toggleStorageError}
            />
            Simulate storage failure
          </label>
        </section>

        <section
          data-testid="upload-queue"
          style={{
            background: "#fff",
            border: "1px solid #e2e8f0",
            borderRadius: 10,
            padding: 16,
            display: "grid",
            gap: 12,
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 12,
              flexWrap: "wrap",
            }}
          >
            <div>
              <h2 style={{ margin: 0, fontSize: 18 }}>Upload queue</h2>
              <p style={{ margin: "5px 0 0", color: "#64748b", fontSize: 12 }}>
                High priority files are processed first.
              </p>
            </div>
            <button
              onClick={startQueue}
              disabled={storageError}
              style={{
                ...buttonStyle,
                background: storageError ? "#cbd5e1" : "#172554",
                color: "#fff",
              }}
            >
              Start upload queue
            </button>
          </div>

          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {[
              "queued",
              "uploading",
              "paused",
              "completed",
              "failed",
              "cancelled",
            ].map((status) => (
              <span
                key={status}
                style={{
                  borderRadius: 99,
                  padding: "5px 9px",
                  background: "#f1f5f9",
                  color: statusColor[status],
                  fontSize: 11,
                  fontWeight: 700,
                }}
              >
                {status}:{" "}
                {files.filter((file) => file.status === status).length}
              </span>
            ))}
          </div>
        </section>

        <section
          data-testid="file-list"
          style={{
            background: "#fff",
            border: "1px solid #e2e8f0",
            borderRadius: 10,
            padding: 16,
            display: "grid",
            gap: 12,
          }}
        >
          <h2 style={{ margin: 0, fontSize: 18 }}>Files</h2>

          {files.length === 0 ? (
            <div
              style={{
                padding: 30,
                textAlign: "center",
                border: "1px dashed #cbd5e1",
                borderRadius: 8,
                color: "#64748b",
                fontSize: 13,
              }}
            >
              No files selected. Select one or more files to get started.
            </div>
          ) : (
            files.map((file) => (
              <article
                key={file.id}
                data-testid={`file-row-${file.id}`}
                style={{
                  border: "1px solid #e2e8f0",
                  borderRadius: 9,
                  padding: 13,
                  display: "grid",
                  gap: 10,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                    gap: 12,
                    flexWrap: "wrap",
                  }}
                >
                  <div style={{ minWidth: 180, flex: 1 }}>
                    <strong style={{ fontSize: 14 }}>{file.name}</strong>
                    <div
                      style={{ color: "#64748b", fontSize: 11, marginTop: 4 }}
                    >
                      {file.type} · {formatSize(file.size)} ·{" "}
                      {file.completedChunks}/{file.totalChunks} chunks
                    </div>
                  </div>

                  <span
                    data-testid={`file-status-${file.id}`}
                    style={{
                      color: statusColor[file.status],
                      fontSize: 12,
                      fontWeight: 700,
                      textTransform: "capitalize",
                    }}
                  >
                    {file.status}
                  </span>
                </div>

                <div
                  style={{
                    height: 7,
                    borderRadius: 99,
                    background: "#e2e8f0",
                    overflow: "hidden",
                  }}
                >
                  <div
                    data-testid={`file-progress-${file.id}`}
                    style={{
                      height: "100%",
                      width: `${file.progress}%`,
                      background:
                        file.status === "failed" ? "#dc2626" : "#2563eb",
                    }}
                  />
                </div>

                <div style={{ fontSize: 11, color: "#64748b" }}>
                  {file.progress}% uploaded
                  {file.error ? ` · ${file.error}` : ""}
                </div>

                <div
                  style={{
                    display: "flex",
                    gap: 8,
                    alignItems: "center",
                    flexWrap: "wrap",
                  }}
                >
                  <label style={{ fontSize: 12, color: "#475569" }}>
                    Priority{" "}
                    <select
                      data-testid={`file-priority-${file.id}`}
                      value={file.priority}
                      disabled={file.status !== "queued"}
                      onChange={(event) =>
                        setPriority(file.id, event.target.value)
                      }
                      style={inputStyle}
                    >
                      <option>Low</option>
                      <option>Normal</option>
                      <option>High</option>
                    </select>
                  </label>

                  {file.status === "queued" && (
                    <button
                      data-testid={`upload-file-${file.id}`}
                      onClick={() => uploadFile(file.id)}
                      disabled={storageError}
                      style={{
                        ...buttonStyle,
                        background: "#dbeafe",
                        color: "#1d4ed8",
                      }}
                    >
                      Upload
                    </button>
                  )}

                  {file.status === "uploading" && (
                    <>
                      <button
                        data-testid={`pause-upload-${file.id}`}
                        onClick={() => pauseUpload(file.id)}
                        style={{
                          ...buttonStyle,
                          background: "#fef3c7",
                          color: "#92400e",
                        }}
                      >
                        Pause
                      </button>
                      <button
                        data-testid={`cancel-upload-${file.id}`}
                        onClick={() => cancelUpload(file.id)}
                        style={{
                          ...buttonStyle,
                          background: "#fee2e2",
                          color: "#991b1b",
                        }}
                      >
                        Cancel
                      </button>
                    </>
                  )}

                  {file.status === "paused" && (
                    <button
                      data-testid={`resume-upload-${file.id}`}
                      onClick={() => resumeUpload(file.id)}
                      disabled={storageError}
                      style={{
                        ...buttonStyle,
                        background: "#dbeafe",
                        color: "#1d4ed8",
                      }}
                    >
                      Resume
                    </button>
                  )}

                  {file.status === "failed" && (
                    <>
                      <button
                        data-testid={`resume-upload-${file.id}`}
                        onClick={() => resumeUpload(file.id)}
                        disabled={storageError}
                        style={{
                          ...buttonStyle,
                          background: "#dbeafe",
                          color: "#1d4ed8",
                        }}
                      >
                        Resume
                      </button>
                      <button
                        data-testid={`retry-upload-${file.id}`}
                        onClick={() => retryUpload(file.id)}
                        style={{
                          ...buttonStyle,
                          background: "#fef3c7",
                          color: "#92400e",
                        }}
                      >
                        Retry from start
                      </button>
                    </>
                  )}

                  {file.status === "completed" && (
                    <button
                      data-testid={`download-file-${file.id}`}
                      onClick={() => downloadFile(file)}
                      style={{
                        ...buttonStyle,
                        background: "#dcfce7",
                        color: "#166534",
                      }}
                    >
                      Download
                    </button>
                  )}

                  <button
                    data-testid={`preview-file-${file.id}`}
                    onClick={() => openPreview(file)}
                    style={{
                      ...buttonStyle,
                      background: "#f1f5f9",
                      color: "#334155",
                    }}
                  >
                    Preview
                  </button>

                  {file.status !== "uploading" && (
                    <button
                      data-testid={`remove-file-${file.id}`}
                      onClick={() => removeFile(file.id)}
                      style={{
                        ...buttonStyle,
                        background: "#f1f5f9",
                        color: "#64748b",
                      }}
                    >
                      Remove
                    </button>
                  )}
                </div>
              </article>
            ))
          )}
        </section>

        {previewFile && (
          <section
            data-testid="file-preview"
            style={{
              background: "#fff",
              border: "1px solid #e2e8f0",
              borderRadius: 10,
              padding: 16,
              display: "grid",
              gap: 12,
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                gap: 12,
                alignItems: "center",
              }}
            >
              <h2 style={{ margin: 0, fontSize: 18 }}>File preview</h2>
              <button
                onClick={() => {
                  setPreviewId(null);
                  setPreviewUrl("");
                }}
                style={{
                  ...buttonStyle,
                  background: "#f1f5f9",
                  color: "#334155",
                }}
              >
                Close preview
              </button>
            </div>

            <strong>{previewFile.name}</strong>
            <div style={{ fontSize: 12, color: "#64748b" }}>
              {previewFile.type} · {formatSize(previewFile.size)}
            </div>

            {isImage(previewFile.file) ? (
              <>
                {previewUrl ? (
                  <div
                    style={{
                      minHeight: 160,
                      display: "grid",
                      placeItems: "center",
                      overflow: "hidden",
                      background: "#f8fafc",
                      borderRadius: 8,
                    }}
                  >
                    <img
                      data-testid="preview-image"
                      src={previewUrl}
                      alt={previewFile.name}
                      style={{
                        maxWidth: "100%",
                        maxHeight: 360,
                        objectFit: "contain",
                        transform: `rotate(${rotation}deg) scale(${scale})`,
                      }}
                    />
                  </div>
                ) : (
                  <p style={{ color: "#64748b", fontSize: 13 }}>
                    Loading image preview…
                  </p>
                )}

                <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
                  <button
                    data-testid="rotate-image"
                    onClick={() =>
                      setRotation((current) => (current + 90) % 360)
                    }
                    style={{
                      ...buttonStyle,
                      background: "#e0e7ff",
                      color: "#3730a3",
                    }}
                  >
                    Rotate 90°
                  </button>

                  <label style={{ fontSize: 12 }}>
                    Image scale
                    <input
                      data-testid="scale-image"
                      type="range"
                      min="0.5"
                      max="2"
                      step="0.1"
                      value={scale}
                      onChange={(event) => setScale(Number(event.target.value))}
                      style={{ display: "block", marginTop: 7 }}
                    />
                  </label>

                  <button
                    data-testid="download-transformed-image"
                    onClick={downloadTransformedImage}
                    disabled={!previewUrl}
                    style={{
                      ...buttonStyle,
                      background: "#dcfce7",
                      color: "#166534",
                    }}
                  >
                    Download transformed image
                  </button>
                </div>
              </>
            ) : (
              <div
                style={{
                  padding: 24,
                  background: "#f8fafc",
                  borderRadius: 8,
                  color: "#64748b",
                  fontSize: 13,
                }}
              >
                Preview is not available for this file type. You can download
                the original file instead.
              </div>
            )}

            <button
              onClick={() => downloadFile(previewFile)}
              style={{
                ...buttonStyle,
                background: "#dcfce7",
                color: "#166534",
                width: "fit-content",
              }}
            >
              Download original
            </button>
          </section>
        )}
      </div>
    </main>
  );
}

export { App };
