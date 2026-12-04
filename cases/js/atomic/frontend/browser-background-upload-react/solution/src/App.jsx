import { useCallback, useEffect, useRef, useState } from "react";

const CHUNK_SIZE = 1024 * 1024;
const STORAGE_PREFIX = "background-upload:";

function getFileKey(file) {
  return `${file.name}-${file.size}-${file.lastModified}`;
}

function getStoredUploadId(fileKey) {
  try {
    return localStorage.getItem(`${STORAGE_PREFIX}${fileKey}`);
  } catch {
    return null;
  }
}

function storeUploadId(fileKey, uploadId) {
  try {
    localStorage.setItem(`${STORAGE_PREFIX}${fileKey}`, uploadId);
  } catch {
    // Uploads can continue for this session if storage is unavailable.
  }
}

function removeStoredUploadId(fileKey) {
  try {
    localStorage.removeItem(`${STORAGE_PREFIX}${fileKey}`);
  } catch {
    // Ignore storage cleanup failures.
  }
}

async function requestJson(url, options = {}) {
  const response = await fetch(url, options);

  if (!response.ok) {
    const error = new Error(`Request failed with status ${response.status}`);
    error.status = response.status;
    throw error;
  }

  try {
    return await response.json();
  } catch {
    throw new Error("The upload server returned an invalid response.");
  }
}

function validateUploadSession(session) {
  if (
    !session ||
    typeof session.uploadId !== "string" ||
    !session.uploadId ||
    !Array.isArray(session.uploadedChunks) ||
    !session.uploadedChunks.every(
      (index) => Number.isInteger(index) && index >= 0,
    )
  ) {
    throw new Error("The upload server returned an invalid session.");
  }

  return session;
}

function formatFileSize(bytes) {
  if (bytes === 0) return "0 Bytes";

  const units = ["Bytes", "KB", "MB", "GB"];
  const unitIndex = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1,
  );

  const value = bytes / 1024 ** unitIndex;

  return `${value.toFixed(unitIndex === 0 ? 0 : 2)} ${units[unitIndex]}`;
}

function getProgress(fileSize, uploadedChunks) {
  if (fileSize === 0) return 100;

  const uploadedBytes = [...uploadedChunks].reduce((total, index) => {
    const start = index * CHUNK_SIZE;
    const chunkBytes = Math.max(0, Math.min(CHUNK_SIZE, fileSize - start));

    return total + chunkBytes;
  }, 0);

  return Math.min(100, Math.floor((uploadedBytes / fileSize) * 100));
}

export function App() {
  const [uploads, setUploads] = useState([]);
  const activeControllers = useRef(new Map());
  const uploadCounter = useRef(0);

  const updateUpload = useCallback((id, changes) => {
    setUploads((current) =>
      current.map((upload) =>
        upload.id === id ? { ...upload, ...changes } : upload,
      ),
    );
  }, []);

  const runUpload = useCallback(
    async (upload) => {
      if (activeControllers.current.has(upload.id)) {
        return;
      }

      const controller = new AbortController();
      activeControllers.current.set(upload.id, controller);

      const signal = controller.signal;

      updateUpload(upload.id, {
        status: "Uploading",
        error: "",
      });

      try {
        const file = upload.file;
        let session;
        let uploadId = upload.uploadId || getStoredUploadId(upload.fileKey);

        if (uploadId) {
          try {
            session = validateUploadSession(
              await requestJson(
                `/api/uploads/${encodeURIComponent(uploadId)}`,
                {
                  signal,
                },
              ),
            );
          } catch (error) {
            if (error.status !== 404) {
              throw error;
            }

            removeStoredUploadId(upload.fileKey);
            uploadId = null;
          }
        }

        if (!uploadId) {
          session = validateUploadSession(
            await requestJson("/api/uploads/init", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              signal,
              body: JSON.stringify({
                fileName: file.name,
                fileSize: file.size,
                fileType: file.type,
                lastModified: file.lastModified,
                chunkSize: CHUNK_SIZE,
                fileKey: upload.fileKey,
              }),
            }),
          );
        }

        uploadId = session.uploadId;
        storeUploadId(upload.fileKey, uploadId);

        updateUpload(upload.id, {
          uploadId,
          progress: getProgress(file.size, new Set(session.uploadedChunks)),
        });

        if (session.status === "completed") {
          updateUpload(upload.id, {
            status: "Completed",
            progress: 100,
            error: "",
          });
          return;
        }

        const uploadedChunks = new Set(session.uploadedChunks);
        const totalChunks = Math.ceil(file.size / CHUNK_SIZE);

        for (let index = 0; index < totalChunks; index += 1) {
          if (signal.aborted) {
            throw new DOMException("Upload paused", "AbortError");
          }

          if (uploadedChunks.has(index)) {
            continue;
          }

          const start = index * CHUNK_SIZE;
          const end = Math.min(start + CHUNK_SIZE, file.size);
          const chunk = file.slice(start, end);

          const response = await fetch(
            `/api/uploads/${encodeURIComponent(uploadId)}/chunks/${index}`,
            {
              method: "PUT",
              headers: {
                "Content-Type": "application/octet-stream",
                "Content-Range": `bytes ${start}-${end - 1}/${file.size}`,
              },
              body: chunk,
              signal,
            },
          );

          if (!response.ok) {
            throw new Error(
              `Chunk ${index + 1} failed with status ${response.status}`,
            );
          }

          uploadedChunks.add(index);

          updateUpload(upload.id, {
            progress: getProgress(file.size, uploadedChunks),
          });
        }

        const completion = await requestJson(
          `/api/uploads/${encodeURIComponent(uploadId)}/complete`,
          {
            method: "POST",
            signal,
          },
        );

        if (completion.status !== "completed") {
          throw new Error("The server did not confirm upload completion.");
        }

        updateUpload(upload.id, {
          status: "Completed",
          progress: 100,
          error: "",
        });
      } catch (error) {
        if (error.name === "AbortError") {
          updateUpload(upload.id, {
            status: "Paused",
            error: "",
          });
        } else {
          updateUpload(upload.id, {
            status: "Failed",
            error: error.message || "Upload failed. Please try again.",
          });
        }
      } finally {
        if (activeControllers.current.get(upload.id) === controller) {
          activeControllers.current.delete(upload.id);
        }
      }
    },
    [updateUpload],
  );

  const handleFilesSelected = (event) => {
    const selectedFiles = Array.from(event.target.files || []);

    const newUploads = selectedFiles.map((file) => {
      uploadCounter.current += 1;

      const fileKey = getFileKey(file);

      return {
        id: `upload-${uploadCounter.current}`,
        file,
        fileKey,
        uploadId: getStoredUploadId(fileKey),
        name: file.name,
        size: file.size,
        progress: 0,
        status: "Queued",
        error: "",
      };
    });

    setUploads((current) => [...current, ...newUploads]);

    newUploads.forEach((upload) => {
      void runUpload(upload);
    });

    event.target.value = "";
  };

  const pauseUpload = (upload) => {
    const controller = activeControllers.current.get(upload.id);

    if (controller) {
      updateUpload(upload.id, { status: "Paused" });
      controller.abort();
    }
  };

  const resumeUpload = (upload) => {
    void runUpload(upload);
  };

  useEffect(() => {
    return () => {
      activeControllers.current.forEach((controller) => {
        controller.abort();
      });
      activeControllers.current.clear();
    };
  }, []);

  return (
    <main
      data-testid="upload-manager"
      style={{
        maxWidth: "900px",
        margin: "40px auto",
        padding: "24px",
        fontFamily: "Arial, sans-serif",
        color: "#1f2937",
      }}
    >
      <header style={{ marginBottom: "24px" }}>
        <h1 style={{ margin: "0 0 8px" }}>
          Resumable Background Upload Manager
        </h1>
        <p style={{ margin: 0, color: "#64748b" }}>
          Upload large files in chunks and resume interrupted transfers.
        </p>
      </header>

      <section
        style={{
          padding: "20px",
          border: "1px dashed #94a3b8",
          borderRadius: "10px",
          marginBottom: "24px",
        }}
      >
        <label
          htmlFor="upload-files"
          style={{ display: "block", fontWeight: 600, marginBottom: "10px" }}
        >
          Select files to upload
        </label>

        <input
          id="upload-files"
          type="file"
          multiple
          data-testid="file-input"
          onChange={handleFilesSelected}
        />
      </section>

      <section
        data-testid="upload-list"
        aria-label="Upload queue"
        style={{ display: "grid", gap: "14px" }}
      >
        {uploads.length === 0 ? (
          <p style={{ color: "#64748b" }}>No files selected yet.</p>
        ) : (
          uploads.map((upload) => (
            <article
              key={upload.id}
              data-testid="upload-item"
              data-upload-id={upload.id}
              data-file-key={upload.fileKey}
              style={{
                border: "1px solid #e2e8f0",
                borderRadius: "10px",
                padding: "18px",
                background: "#f8fafc",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                  gap: "12px",
                  flexWrap: "wrap",
                }}
              >
                <div>
                  <h2
                    data-testid="upload-file-name"
                    style={{ margin: "0 0 6px", fontSize: "17px" }}
                  >
                    {upload.name}
                  </h2>

                  <p
                    data-testid="upload-file-size"
                    style={{
                      margin: 0,
                      color: "#64748b",
                      fontSize: "13px",
                    }}
                  >
                    {formatFileSize(upload.size)}
                  </p>
                </div>

                <strong data-testid="upload-status">{upload.status}</strong>
              </div>

              <div style={{ marginTop: "16px" }}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    marginBottom: "6px",
                    fontSize: "13px",
                  }}
                >
                  <label htmlFor={`progress-${upload.id}`}>
                    Upload progress
                  </label>
                  <span>{upload.progress}%</span>
                </div>

                <progress
                  id={`progress-${upload.id}`}
                  data-testid="upload-progress-bar"
                  data-progress={upload.progress}
                  data-testid-value={upload.progress}
                  value={upload.progress}
                  max="100"
                  aria-label={`${upload.name} upload progress`}
                  style={{ width: "100%", height: "12px" }}
                />

                <span
                  data-testid="upload-progress"
                  style={{ fontSize: "13px", color: "#64748b" }}
                >
                  {upload.progress}%
                </span>
              </div>

              {upload.error && (
                <p
                  data-testid="upload-error"
                  role="alert"
                  style={{ color: "#b91c1c", marginBottom: 0 }}
                >
                  {upload.error}
                </p>
              )}

              <div style={{ display: "flex", gap: "8px", marginTop: "14px" }}>
                {upload.status === "Uploading" && (
                  <button
                    type="button"
                    data-testid="pause-upload"
                    onClick={() => pauseUpload(upload)}
                  >
                    Pause
                  </button>
                )}

                {upload.status === "Paused" && (
                  <button
                    type="button"
                    data-testid="resume-upload"
                    onClick={() => resumeUpload(upload)}
                  >
                    Resume
                  </button>
                )}

                {upload.status === "Failed" && (
                  <button
                    type="button"
                    data-testid="retry-upload"
                    onClick={() => resumeUpload(upload)}
                  >
                    Retry
                  </button>
                )}
              </div>
            </article>
          ))
        )}
      </section>
    </main>
  );
}
