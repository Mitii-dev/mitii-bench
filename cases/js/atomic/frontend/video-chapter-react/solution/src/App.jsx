import { useEffect, useRef, useState } from "react";

const formatTimestamp = (seconds) => {
  const total = Math.floor(Number(seconds));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const remainingSeconds = total % 60;

  const pad = (value) => String(value).padStart(2, "0");

  if (hours > 0) {
    return `${pad(hours)}:${pad(minutes)}:${pad(remainingSeconds)}`;
  }

  return `${pad(minutes)}:${pad(remainingSeconds)}`;
};

const validateChapter = (chapter, duration) => {
  if (!chapter.title.trim()) return "Enter a chapter title.";

  if (
    chapter.timestamp === "" ||
    chapter.timestamp === null ||
    chapter.timestamp === undefined
  ) {
    return "Enter a valid timestamp.";
  }

  const timestamp = Number(chapter.timestamp);

  if (!Number.isFinite(timestamp) || timestamp < 0) {
    return "Timestamp must be a valid non-negative number.";
  }

  if (timestamp >= duration) {
    return "Timestamp must be earlier than the video duration.";
  }

  return "";
};

const validateChapters = (chapters, duration) => {
  if (chapters.length === 0) return "Add at least one chapter.";

  const seen = new Set();

  for (const chapter of chapters) {
    const error = validateChapter(chapter, duration);
    if (error) return `${chapter.title || "Chapter"}: ${error}`;

    const timestamp = Number(chapter.timestamp);

    if (seen.has(timestamp)) {
      return "Chapter timestamps must be unique.";
    }

    seen.add(timestamp);
  }

  for (let index = 1; index < chapters.length; index += 1) {
    if (
      Number(chapters[index].timestamp) <= Number(chapters[index - 1].timestamp)
    ) {
      return "Chapters must be ordered by increasing timestamp.";
    }
  }

  return "";
};

export function App() {
  const [videoUrl, setVideoUrl] = useState("");
  const [videoName, setVideoName] = useState("");
  const [duration, setDuration] = useState(0);
  const [chapters, setChapters] = useState([]);
  const [title, setTitle] = useState("");
  const [timestamp, setTimestamp] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState("");

  const videoUrlRef = useRef("");

  useEffect(() => {
    return () => {
      if (videoUrlRef.current) {
        URL.revokeObjectURL(videoUrlRef.current);
      }
    };
  }, []);

  const loadVideo = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (videoUrlRef.current) {
      URL.revokeObjectURL(videoUrlRef.current);
    }

    const nextUrl = URL.createObjectURL(file);
    videoUrlRef.current = nextUrl;

    setVideoUrl(nextUrl);
    setVideoName(file.name);
    setDuration(0);
    setChapters([]);
    setTitle("");
    setTimestamp("");
    setEditingId(null);
    setError("");
    event.target.value = "";
  };

  const handleMetadata = (event) => {
    const videoDuration = event.currentTarget.duration;

    if (!Number.isFinite(videoDuration) || videoDuration <= 0) {
      setDuration(0);
      setError("Unable to read a valid video duration.");
      return;
    }

    setDuration(videoDuration);
    setError("");
  };

  const handleVideoError = () => {
    setDuration(0);
    setError("Unable to load this video. Choose another file.");
  };

  const resetForm = () => {
    setTitle("");
    setTimestamp("");
    setEditingId(null);
  };

  const handleAddChapter = (event) => {
    event.preventDefault();

    if (!duration) {
      setError("Load a valid video before adding chapters.");
      return;
    }

    const chapter = {
      id: `chapter-${Date.now()}-${Math.random().toString(36).slice(2)}`,
      title: title.trim(),
      timestamp: Number(timestamp),
    };

    const validationError = validateChapter(chapter, duration);

    if (validationError) {
      setError(validationError);
      return;
    }

    if (chapters.some((item) => Number(item.timestamp) === chapter.timestamp)) {
      setError("A chapter already exists at this timestamp.");
      return;
    }

    setChapters((current) => [...current, chapter]);
    resetForm();
    setError("");
  };

  const startEditing = (chapter) => {
    setEditingId(chapter.id);
    setTitle(chapter.title);
    setTimestamp(String(chapter.timestamp));
    setError("");
  };

  const saveChapter = (event) => {
    event.preventDefault();

    const updatedChapter = {
      id: editingId,
      title: title.trim(),
      timestamp: Number(timestamp),
    };

    const validationError = validateChapter(updatedChapter, duration);

    if (validationError) {
      setError(validationError);
      return;
    }

    if (
      chapters.some(
        (chapter) =>
          chapter.id !== editingId &&
          Number(chapter.timestamp) === updatedChapter.timestamp,
      )
    ) {
      setError("A chapter already exists at this timestamp.");
      return;
    }

    setChapters((current) =>
      current.map((chapter) =>
        chapter.id === editingId ? updatedChapter : chapter,
      ),
    );

    resetForm();
    setError("");
  };

  const deleteChapter = (id) => {
    setChapters((current) => current.filter((chapter) => chapter.id !== id));

    if (editingId === id) resetForm();
    setError("");
  };

  const moveChapter = (index, direction) => {
    const targetIndex = index + direction;

    if (targetIndex < 0 || targetIndex >= chapters.length) return;

    setChapters((current) => {
      const next = [...current];
      [next[index], next[targetIndex]] = [next[targetIndex], next[index]];
      return next;
    });

    setError("");
  };

  const exportError = duration
    ? validateChapters(chapters, duration)
    : "Load a video before exporting chapters.";

  const exportChapters = () => {
    const validationError = validateChapters(chapters, duration);

    if (validationError) {
      setError(validationError);
      return;
    }

    const content = chapters
      .map(
        (chapter) => `${formatTimestamp(chapter.timestamp)} ${chapter.title}`,
      )
      .join("\n");

    const blob = new Blob([content], {
      type: "text/plain;charset=utf-8",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const safeName = videoName
      .replace(/\.[^/.]+$/, "")
      .replace(/[^a-zA-Z0-9-_]+/g, "-");

    link.href = url;
    link.download = `${safeName || "video"}-chapters.txt`;
    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);
    setError("");
  };

  const cardStyle = {
    background: "#ffffff",
    border: "1px solid #e3e7ef",
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
  };

  const inputStyle = {
    width: "100%",
    boxSizing: "border-box",
    border: "1px solid #d5dbe5",
    borderRadius: 7,
    padding: 10,
    marginTop: 7,
    fontSize: 14,
  };

  const buttonStyle = {
    border: 0,
    borderRadius: 7,
    padding: "9px 13px",
    cursor: "pointer",
    fontWeight: 600,
    fontSize: 13,
  };

  return (
    <main
      data-testid="video-chapter-editor"
      style={{
        minHeight: "100vh",
        padding: "32px 16px",
        background: "#f4f6fa",
        color: "#20283a",
        fontFamily: "Inter, Arial, sans-serif",
      }}
    >
      <div style={{ maxWidth: 850, margin: "0 auto" }}>
        <header style={{ marginBottom: 24 }}>
          <p style={{ color: "#788397", fontSize: 12, letterSpacing: 1.2 }}>
            VIDEO WORKSPACE
          </p>
          <h1 style={{ fontSize: 28, margin: "8px 0" }}>
            Video Chapter Marker Editor
          </h1>
          <p style={{ color: "#788397", margin: 0 }}>
            Create and organize timestamped chapters for your video.
          </p>
        </header>

        <section style={cardStyle}>
          <label
            htmlFor="video-file"
            style={{ display: "block", fontWeight: 600, marginBottom: 10 }}
          >
            Select a video
          </label>

          <input
            id="video-file"
            data-testid="video-file"
            type="file"
            accept="video/*"
            onChange={loadVideo}
          />

          {videoName && (
            <p style={{ color: "#53627b", fontSize: 13 }}>
              Selected: {videoName}
            </p>
          )}

          {videoUrl && (
            <video
              key={videoUrl}
              data-testid="video-preview"
              src={videoUrl}
              controls
              onLoadedMetadata={handleMetadata}
              onError={handleVideoError}
              style={{
                width: "100%",
                maxHeight: 350,
                background: "#101827",
                borderRadius: 8,
                marginTop: 12,
              }}
            />
          )}

          <p
            data-testid="video-duration"
            style={{ color: "#53627b", fontSize: 13 }}
          >
            Duration: {duration ? formatTimestamp(duration) : "--:--"}
          </p>
        </section>

        {error && (
          <p
            data-testid="chapter-error"
            role="alert"
            style={{
              background: "#fff0f0",
              border: "1px solid #f2caca",
              color: "#a32c2c",
              borderRadius: 8,
              padding: 12,
              marginBottom: 16,
            }}
          >
            {error}
          </p>
        )}

        <section style={cardStyle}>
          <h2 style={{ fontSize: 18, marginTop: 0 }}>
            {editingId ? "Edit chapter" : "Add chapter"}
          </h2>

          <form onSubmit={editingId ? saveChapter : handleAddChapter}>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "2fr 1fr",
                gap: 14,
              }}
            >
              <div>
                <label htmlFor="chapter-title" style={{ fontSize: 13 }}>
                  Chapter title
                </label>
                <input
                  id="chapter-title"
                  data-testid="chapter-title"
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="e.g. Introduction"
                  style={inputStyle}
                />
              </div>

              <div>
                <label htmlFor="chapter-timestamp" style={{ fontSize: 13 }}>
                  Timestamp (seconds)
                </label>
                <input
                  id="chapter-timestamp"
                  data-testid="chapter-timestamp"
                  type="number"
                  min="0"
                  max={duration || undefined}
                  step="0.01"
                  value={timestamp}
                  onChange={(event) => setTimestamp(event.target.value)}
                  placeholder="0"
                  style={inputStyle}
                />
              </div>
            </div>

            <div style={{ display: "flex", gap: 8, marginTop: 16 }}>
              <button
                data-testid="add-chapter"
                type="submit"
                disabled={!duration || Boolean(editingId)}
                style={{
                  ...buttonStyle,
                  background: "#245c91",
                  color: "#ffffff",
                  opacity: !duration || editingId ? 0.5 : 1,
                }}
              >
                Add chapter
              </button>

              {editingId && (
                <>
                  <button
                    data-testid="save-chapter"
                    type="submit"
                    style={{
                      ...buttonStyle,
                      background: "#18764e",
                      color: "#ffffff",
                    }}
                  >
                    Save changes
                  </button>

                  <button
                    data-testid="cancel-edit"
                    type="button"
                    onClick={() => {
                      resetForm();
                      setError("");
                    }}
                    style={{
                      ...buttonStyle,
                      background: "#e9edf3",
                      color: "#29364a",
                    }}
                  >
                    Cancel
                  </button>
                </>
              )}
            </div>
          </form>
        </section>

        <section style={cardStyle}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 10,
              flexWrap: "wrap",
            }}
          >
            <div>
              <h2 style={{ fontSize: 18, margin: 0 }}>Chapters</h2>
              <p style={{ color: "#788397", fontSize: 13 }}>
                {chapters.length}{" "}
                {chapters.length === 1 ? "chapter" : "chapters"}
              </p>
            </div>

            <button
              data-testid="export-chapters"
              type="button"
              disabled={!chapters.length || Boolean(exportError)}
              onClick={exportChapters}
              style={{
                ...buttonStyle,
                background: "#18764e",
                color: "#ffffff",
                opacity: !chapters.length || exportError ? 0.5 : 1,
              }}
            >
              Export chapters (.txt)
            </button>
          </div>

          <div data-testid="chapter-list">
            {chapters.length === 0 ? (
              <p
                role="status"
                style={{
                  textAlign: "center",
                  padding: 24,
                  color: "#788397",
                  background: "#f7f8fb",
                  borderRadius: 8,
                }}
              >
                No chapters yet. Add your first chapter above.
              </p>
            ) : (
              <ol style={{ listStyle: "none", padding: 0, margin: 0 }}>
                {chapters.map((chapter, index) => (
                  <li
                    key={chapter.id}
                    data-testid="chapter-item"
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 12,
                      padding: "14px 0",
                      borderTop: "1px solid #edf0f5",
                    }}
                  >
                    <strong
                      style={{
                        color: "#245c91",
                        fontVariantNumeric: "tabular-nums",
                        minWidth: 65,
                      }}
                    >
                      {formatTimestamp(chapter.timestamp)}
                    </strong>

                    <span style={{ flex: 1, fontWeight: 600 }}>
                      {chapter.title}
                    </span>

                    <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
                      <button
                        data-testid="move-chapter-up"
                        type="button"
                        aria-label={`Move ${chapter.title} up`}
                        disabled={index === 0}
                        onClick={() => moveChapter(index, -1)}
                        style={buttonStyle}
                      >
                        ↑
                      </button>

                      <button
                        data-testid="move-chapter-down"
                        type="button"
                        aria-label={`Move ${chapter.title} down`}
                        disabled={index === chapters.length - 1}
                        onClick={() => moveChapter(index, 1)}
                        style={buttonStyle}
                      >
                        ↓
                      </button>

                      <button
                        data-testid="edit-chapter"
                        type="button"
                        aria-label={`Edit ${chapter.title}`}
                        onClick={() => startEditing(chapter)}
                        style={{
                          ...buttonStyle,
                          background: "#e9edf3",
                          color: "#29364a",
                        }}
                      >
                        Edit
                      </button>

                      <button
                        data-testid="delete-chapter"
                        type="button"
                        aria-label={`Delete ${chapter.title}`}
                        onClick={() => deleteChapter(chapter.id)}
                        style={{
                          ...buttonStyle,
                          background: "#fff0f0",
                          color: "#a32c2c",
                        }}
                      >
                        Delete
                      </button>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </div>

          {chapters.length > 0 && exportError && (
            <p role="status" style={{ color: "#a35b1d", fontSize: 13 }}>
              Export unavailable: {exportError}
            </p>
          )}
        </section>
      </div>
    </main>
  );
}
