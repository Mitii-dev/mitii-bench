import { useRef, useState } from "react";

const MAX_FILE_SIZE = 5 * 1024 * 1024;

const ROUTES = [
  { id: "images", label: "Images" },
  { id: "documents", label: "Documents" },
  { id: "media", label: "Media" },
  { id: "archives", label: "Archives" },
  { id: "other", label: "Other" },
];

const EXTENSION_ROUTES = {
  images: ["png", "jpg", "jpeg", "gif", "webp", "svg", "bmp", "avif", "ico"],
  documents: [
    "pdf",
    "txt",
    "doc",
    "docx",
    "xls",
    "xlsx",
    "csv",
    "ppt",
    "pptx",
    "rtf",
  ],
  media: ["mp3", "wav", "ogg", "m4a", "mp4", "mov", "avi", "webm", "mkv"],
  archives: ["zip", "rar", "7z", "tar", "gz", "bz2"],
};

const MIME_ROUTES = {
  images: ["image/"],
  documents: [
    "application/pdf",
    "text/",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml",
    "application/vnd.ms-excel",
    "application/vnd.openxmlformats-officedocument.spreadsheetml",
    "application/vnd.ms-powerpoint",
    "application/vnd.openxmlformats-officedocument.presentationml",
  ],
  media: ["audio/", "video/"],
  archives: [
    "application/zip",
    "application/x-zip",
    "application/x-rar",
    "application/vnd.rar",
    "application/x-7z",
    "application/x-tar",
    "application/gzip",
    "application/x-bzip",
  ],
};

function getFileExtension(name) {
  const index = name.lastIndexOf(".");
  return index > 0 ? name.slice(index + 1).toLowerCase() : "";
}

function getFileRoute(file) {
  const mime = (file.type || "").toLowerCase();
  const extension = getFileExtension(file.name);

  for (const route of ROUTES) {
    if (route.id === "other") continue;

    const mimeMatches = MIME_ROUTES[route.id].some((type) =>
      type.endsWith("/") ? mime.startsWith(type) : mime.startsWith(type),
    );

    if (mimeMatches) return route.id;
  }

  for (const [route, extensions] of Object.entries(EXTENSION_ROUTES)) {
    if (extensions.includes(extension)) return route;
  }

  return "other";
}

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function validateFile(file) {
  if (!file.name || !file.name.trim()) {
    return "Filename cannot be empty.";
  }

  if (file.size > MAX_FILE_SIZE) {
    return "File exceeds the 5 MB size limit.";
  }

  return null;
}

function createRecord(file, id) {
  return {
    id,
    file,
    name: file.name,
    size: file.size,
    type: file.type || "Unknown",
    lastModified: file.lastModified,
    route: getFileRoute(file),
  };
}

export function App() {
  const [files, setFiles] = useState([]);
  const [rejected, setRejected] = useState([]);
  const [dragging, setDragging] = useState(false);
  const nextId = useRef(1);

  function processFiles(fileList) {
    const incoming = Array.from(fileList || []);
    const accepted = [];
    const failures = [];
    const seenFiles = new Set();

    incoming.forEach((file) => {

      if (seenFiles.has(file)) return;
      seenFiles.add(file);

      const error = validateFile(file);

      if (error) {
        failures.push({
          id: nextId.current++,
          name: file.name || "Unnamed file",
          reason: error,
        });
        return;
      }

      accepted.push(createRecord(file, nextId.current++));
    });

    if (accepted.length) {
      setFiles((current) => [...current, ...accepted]);
    }

    if (failures.length) {
      setRejected((current) => [...current, ...failures]);
    }
  }

  function handleDrop(event) {
    event.preventDefault();
    setDragging(false);
    processFiles(event.dataTransfer.files);
  }

  function handleDragOver(event) {
    event.preventDefault();
    setDragging(true);
  }

  function handleDragLeave(event) {
    if (!event.currentTarget.contains(event.relatedTarget)) {
      setDragging(false);
    }
  }

  function removeFile(id) {
    setFiles((current) => current.filter((file) => file.id !== id));
  }

  function clearWorkspace() {
    setFiles([]);
    setRejected([]);
  }

  function filesForRoute(route) {
    return files.filter((file) => file.route === route);
  }

  return (
    <main
      style={{
        maxWidth: 1050,
        margin: "40px auto",
        padding: 24,
        color: "#172033",
        fontFamily: "Arial, sans-serif",
      }}
    >
      <header style={{ marginBottom: 24 }}>
        <p style={{ color: "#64748b", fontSize: 12, letterSpacing: 1 }}>
          FILE MANAGEMENT
        </p>
        <h1 style={{ margin: "0 0 8px" }}>File Drop Routing Workspace</h1>
        <p style={{ color: "#64748b", margin: 0 }}>
          Drop mixed files and let the workspace classify and validate them.
        </p>
      </header>

      <section
        data-testid="file-drop-zone"
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        style={{
          border: `2px dashed ${dragging ? "#2563eb" : "#94a3b8"}`,
          borderRadius: 14,
          padding: "42px 20px",
          textAlign: "center",
          background: dragging ? "#eff6ff" : "#f8fafc",
          transition: "background 0.15s ease",
          marginBottom: 24,
        }}
      >
        <div style={{ fontSize: 34, marginBottom: 12 }}>↥</div>
        <h2 style={{ margin: "0 0 8px", fontSize: 20 }}>
          Drop your files here
        </h2>
        <p style={{ color: "#64748b", margin: "0 0 16px" }}>
          Accepts multiple files · Maximum size 5 MB per file
        </p>

        <label
          htmlFor="file-input"
          style={{
            display: "inline-block",
            padding: "10px 16px",
            background: "#1d4ed8",
            color: "white",
            borderRadius: 8,
            cursor: "pointer",
          }}
        >
          Browse files
        </label>

        <input
          id="file-input"
          data-testid="file-input"
          type="file"
          multiple
          onChange={(event) => {
            processFiles(event.target.files);
            event.target.value = "";
          }}
          style={{
            position: "absolute",
            width: 1,
            height: 1,
            padding: 0,
            margin: -1,
            overflow: "hidden",
            clip: "rect(0, 0, 0, 0)",
            whiteSpace: "nowrap",
            border: 0,
          }}
        />
      </section>

      <section
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 12,
          flexWrap: "wrap",
          marginBottom: 16,
        }}
      >
        <div>
          <strong>{files.length}</strong> accepted files
          <span style={{ color: "#64748b" }}> · </span>
          <strong>{rejected.length}</strong> rejected files
        </div>

        <button
          type="button"
          data-testid="clear-workspace"
          onClick={clearWorkspace}
          disabled={files.length === 0 && rejected.length === 0}
          style={{
            border: "1px solid #cbd5e1",
            borderRadius: 8,
            padding: "9px 14px",
            background: "white",
            cursor:
              files.length === 0 && rejected.length === 0
                ? "not-allowed"
                : "pointer",
          }}
        >
          Clear workspace
        </button>
      </section>

      <section
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
          gap: 14,
        }}
      >
        {ROUTES.map((route) => {
          const routeFiles = filesForRoute(route.id);

          return (
            <article
              key={route.id}
              data-testid={`file-route-${route.id}`}
              style={{
                border: "1px solid #e2e8f0",
                borderRadius: 12,
                padding: 16,
                minWidth: 0,
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: 12,
                }}
              >
                <h2 style={{ margin: 0, fontSize: 17 }}>{route.label}</h2>
                <span
                  style={{
                    background: "#f1f5f9",
                    borderRadius: 20,
                    padding: "4px 9px",
                    fontSize: 12,
                  }}
                >
                  {routeFiles.length}
                </span>
              </div>

              {routeFiles.length === 0 ? (
                <p style={{ color: "#94a3b8", fontSize: 13 }}>
                  No files in this route.
                </p>
              ) : (
                <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
                  {routeFiles.map((file) => (
                    <li
                      key={file.id}
                      style={{
                        padding: "12px 0",
                        borderTop: "1px solid #f1f5f9",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "flex-start",
                          gap: 8,
                        }}
                      >
                        <strong
                          style={{
                            fontSize: 13,
                            overflowWrap: "anywhere",
                          }}
                        >
                          {file.name}
                        </strong>
                        <button
                          type="button"
                          aria-label={`Remove ${file.name}`}
                          onClick={() => removeFile(file.id)}
                          style={{
                            border: 0,
                            background: "transparent",
                            color: "#b91c1c",
                            cursor: "pointer",
                          }}
                        >
                          Remove
                        </button>
                      </div>

                      <div
                        style={{
                          fontSize: 12,
                          color: "#64748b",
                          marginTop: 6,
                          display: "grid",
                          gap: 3,
                        }}
                      >
                        <span>Size: {formatBytes(file.size)}</span>
                        <span>Type: {file.type}</span>
                        <span>
                          Modified:{" "}
                          {file.lastModified
                            ? new Date(file.lastModified).toLocaleString()
                            : "Unknown"}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </article>
          );
        })}
      </section>

      <section
        data-testid="rejected-files"
        style={{
          border: "1px solid #fecaca",
          background: "#fffafa",
          borderRadius: 12,
          padding: 16,
          marginTop: 20,
        }}
      >
        <h2 style={{ margin: "0 0 12px", fontSize: 17 }}>
          Rejected files ({rejected.length})
        </h2>

        {rejected.length === 0 ? (
          <p style={{ color: "#94a3b8", fontSize: 13, margin: 0 }}>
            No rejected files.
          </p>
        ) : (
          <ul style={{ paddingLeft: 20, margin: 0 }}>
            {rejected.map((item) => (
              <li key={item.id} style={{ marginBottom: 8 }}>
                <strong>{item.name}</strong>
                <span style={{ color: "#b91c1c", fontSize: 13 }}>
                  {" "}
                  — {item.reason}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
