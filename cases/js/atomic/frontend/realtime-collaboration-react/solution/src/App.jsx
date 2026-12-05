import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";

const STORAGE_KEY = "mitii-realtime-collaboration-document";
const PRESENCE_KEY = "mitii-realtime-collaboration-presence";
const CHANNEL_NAME = "mitii-realtime-collaboration";
const PRESENCE_TTL = 15000;
const HEARTBEAT_INTERVAL = 4000;

const createId = () =>
  globalThis.crypto?.randomUUID?.() ??
  `${Date.now()}-${Math.random().toString(36).slice(2)}`;

const initialDocument = {
  title: "Product launch workspace",
  content:
    "Welcome to the shared workspace.\n\nEdit this document in another browser tab to see collaboration in action.",
  revision: 1,
  updatedAt: Date.now(),
  updatedBy: "Workspace",
  lock: null,
  comments: [],
  versions: [
    {
      id: createId(),
      revision: 1,
      title: "Product launch workspace",
      content:
        "Welcome to the shared workspace.\n\nEdit this document in another browser tab to see collaboration in action.",
      author: "Workspace",
      createdAt: Date.now(),
    },
  ],
  receipts: {},
};

function readDocument() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return initialDocument;

    const parsed = JSON.parse(stored);
    if (
      typeof parsed.content !== "string" ||
      !Array.isArray(parsed.versions) ||
      !Array.isArray(parsed.comments)
    ) {
      return initialDocument;
    }

    return { ...initialDocument, ...parsed };
  } catch {
    return initialDocument;
  }
}

function readPresence() {
  try {
    const value = JSON.parse(localStorage.getItem(PRESENCE_KEY) || "{}");
    return value && typeof value === "object" ? value : {};
  } catch {
    return {};
  }
}

function formatTime(timestamp) {
  return new Date(timestamp).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function App() {
  const sessionId = useRef(createId()).current;
  const channelRef = useRef(null);
  const typingTimerRef = useRef(null);
  const lastRemoteRef = useRef(null);
  const offlineBaseRef = useRef(null);
  const pendingOfflineRef = useRef(false);

  const [name, setName] = useState(
    () => `Collaborator ${Math.floor(Math.random() * 90) + 10}`,
  );
  const [document, setDocument] = useState(readDocument);
  const [presence, setPresence] = useState(readPresence);
  const [typing, setTyping] = useState({});
  const [online, setOnline] = useState(navigator.onLine);
  const [syncStatus, setSyncStatus] = useState("Synced");
  const [commentText, setCommentText] = useState("");
  const [replyDrafts, setReplyDrafts] = useState({});
  const [selectedVersion, setSelectedVersion] = useState(null);
  const [conflict, setConflict] = useState(null);
  const [notice, setNotice] = useState("");

  const activeCollaborators = useMemo(
    () =>
      Object.values(presence).filter(
        (person) => Date.now() - person.lastSeen < PRESENCE_TTL,
      ),
    [presence],
  );

  const isLockedByOther =
    document.lock && document.lock.sessionId !== sessionId;

  const broadcast = useCallback((message) => {
    channelRef.current?.postMessage({
      ...message,
      sender: sessionId,
      sentAt: Date.now(),
    });
  }, [sessionId]);

  const persistDocument = useCallback(
    (nextDocument, shouldBroadcast = true) => {
      setDocument(nextDocument);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(nextDocument));
        setSyncStatus(online ? "Synced" : "Offline changes saved");
      } catch {
        setSyncStatus("Unable to save");
      }

      if (shouldBroadcast && online) {
        broadcast({ type: "document", document: nextDocument });
      }
    },
    [broadcast, online],
  );

  const updatePresence = useCallback(() => {
    const current = readPresence();
    const now = Date.now();

    const next = {
      ...current,
      [sessionId]: {
        sessionId,
        name: name.trim() || "Anonymous",
        lastSeen: now,
      },
    };

    Object.keys(next).forEach((id) => {
      if (now - next[id].lastSeen > PRESENCE_TTL) delete next[id];
    });

    try {
      localStorage.setItem(PRESENCE_KEY, JSON.stringify(next));
    } catch {
      // Presence is best-effort; editing remains available.
    }

    setPresence(next);
    broadcast({ type: "presence", presence: next });
  }, [broadcast, name, sessionId]);

  useEffect(() => {
    if ("BroadcastChannel" in window) {
      channelRef.current = new BroadcastChannel(CHANNEL_NAME);
    }

    const channel = channelRef.current;

    const handleMessage = (event) => {
      const message = event.data;
      if (!message || message.sender === sessionId) return;

      if (message.type === "document" && message.document) {
        const remote = message.document;
        lastRemoteRef.current = remote;

        if (pendingOfflineRef.current) {
          setConflict({
            local: document,
            remote,
            base: offlineBaseRef.current,
          });
          setSyncStatus("Conflict needs review");
          return;
        }

        setDocument((current) =>
          remote.revision >= current.revision ? remote : current,
        );
        setSyncStatus("Synced");
      }

      if (message.type === "presence" && message.presence) {
        setPresence(message.presence);
      }

      if (message.type === "typing") {
        setTyping((current) => ({
          ...current,
          [message.sender]: {
            name: message.name,
            active: message.active,
            lastSeen: Date.now(),
          },
        }));
      }
    };

    const handleStorage = (event) => {
      if (event.key === STORAGE_KEY && event.newValue) {
        try {
          const remote = JSON.parse(event.newValue);
          lastRemoteRef.current = remote;

          if (pendingOfflineRef.current) {
            setConflict({
              local: document,
              remote,
              base: offlineBaseRef.current,
            });
            setSyncStatus("Conflict needs review");
          } else {
            setDocument((current) =>
              remote.revision >= current.revision ? remote : current,
            );
          }
        } catch {
          setNotice("A shared update could not be read.");
        }
      }

      if (event.key === PRESENCE_KEY) setPresence(readPresence());
    };

    const handleOnline = () => {
      setOnline(true);
      setSyncStatus("Reconnecting…");

      const latest = readDocument();
      if (pendingOfflineRef.current) {
        if (latest.revision !== offlineBaseRef.current?.revision) {
          setConflict({
            local: document,
            remote: latest,
            base: offlineBaseRef.current,
          });
          setSyncStatus("Conflict needs review");
        } else {
          const next = {
            ...document,
            revision: latest.revision + 1,
            updatedAt: Date.now(),
            updatedBy: name,
          };
          pendingOfflineRef.current = false;
          persistDocument(next);
          setSyncStatus("Synced");
        }
      } else {
        setDocument(latest);
        setSyncStatus("Synced");
      }
    };

    const handleOffline = () => {
      setOnline(false);
      setSyncStatus("Offline");
    };

    channel?.addEventListener("message", handleMessage);
    window.addEventListener("storage", handleStorage);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    updatePresence();
    const heartbeat = window.setInterval(updatePresence, HEARTBEAT_INTERVAL);

    const typingCleanup = window.setInterval(() => {
      setTyping((current) => {
        const next = { ...current };
        Object.keys(next).forEach((id) => {
          if (Date.now() - next[id].lastSeen > 3500) delete next[id];
        });
        return next;
      });
    }, 1500);

    const cleanup = () => {
      window.clearInterval(heartbeat);
      window.clearInterval(typingCleanup);
      window.clearTimeout(typingTimerRef.current);
      channel?.removeEventListener("message", handleMessage);
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);

      const current = readPresence();
      delete current[sessionId];

      try {
        localStorage.setItem(PRESENCE_KEY, JSON.stringify(current));
      } catch {
        // Ignore cleanup storage failures.
      }

      channel?.close();
    };

    window.addEventListener("beforeunload", cleanup);
    return () => {
      cleanup();
      window.removeEventListener("beforeunload", cleanup);
    };
    // The channel is intentionally initialized once per tab.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const current = readDocument();
    if (!current.receipts[sessionId] ||
        current.receipts[sessionId].revision < document.revision) {
      const next = {
        ...document,
        receipts: {
          ...document.receipts,
          [sessionId]: {
            name,
            revision: document.revision,
            viewedAt: Date.now(),
          },
        },
      };

      setDocument(next);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Read receipts are best-effort.
      }
      broadcast({ type: "document", document: next });
    }
  }, [broadcast, document.revision, name, sessionId]);

  const commitContent = (content) => {
    if (isLockedByOther) return;

    if (!pendingOfflineRef.current && !online) {
      offlineBaseRef.current = document;
      pendingOfflineRef.current = true;
    }

    const next = {
      ...document,
      content,
      revision: document.revision + 1,
      updatedAt: Date.now(),
      updatedBy: name,
      versions: [
        ...document.versions,
        {
          id: createId(),
          revision: document.revision + 1,
          title: document.title,
          content,
          author: name,
          createdAt: Date.now(),
        },
      ],
    };

    persistDocument(next);
    setSyncStatus(online ? "Synced" : "Offline changes queued");
  };

  const handleEditorChange = (event) => {
    if (isLockedByOther) return;

    commitContent(event.target.value);
    broadcast({ type: "typing", name, active: true });

    window.clearTimeout(typingTimerRef.current);
    typingTimerRef.current = window.setTimeout(() => {
      broadcast({ type: "typing", name, active: false });
    }, 1200);
  };

  const toggleLock = () => {
    if (isLockedByOther) return;

    const nextLock = document.lock
      ? null
      : { sessionId, name, createdAt: Date.now() };

    persistDocument({
      ...document,
      lock: nextLock,
      revision: document.revision + 1,
      updatedAt: Date.now(),
      updatedBy: name,
    });
  };

  const addComment = () => {
    const value = commentText.trim();
    if (!value) return;

    const comment = {
      id: createId(),
      author: name,
      text: value,
      createdAt: Date.now(),
      resolved: false,
      replies: [],
    };

    persistDocument({
      ...document,
      comments: [...document.comments, comment],
    });
    setCommentText("");
  };

  const addReply = (commentId) => {
    const value = (replyDrafts[commentId] || "").trim();
    if (!value) return;

    const comments = document.comments.map((comment) =>
      comment.id === commentId
        ? {
            ...comment,
            replies: [
              ...comment.replies,
              {
                id: createId(),
                author: name,
                text: value,
                createdAt: Date.now(),
              },
            ],
          }
        : comment,
    );

    persistDocument({ ...document, comments });
    setReplyDrafts((current) => ({ ...current, [commentId]: "" }));
  };

  const toggleResolved = (commentId) => {
    persistDocument({
      ...document,
      comments: document.comments.map((comment) =>
        comment.id === commentId
          ? { ...comment, resolved: !comment.resolved }
          : comment,
      ),
    });
  };

  const restoreVersion = (version) => {
    const nextRevision = document.revision + 1;
    const next = {
      ...document,
      title: version.title,
      content: version.content,
      revision: nextRevision,
      updatedAt: Date.now(),
      updatedBy: name,
      versions: [
        ...document.versions,
        {
          id: createId(),
          revision: nextRevision,
          title: version.title,
          content: version.content,
          author: `${name} (restored)`,
          createdAt: Date.now(),
        },
      ],
    };

    persistDocument(next);
    setSelectedVersion(null);
    setNotice(`Restored version ${version.revision}.`);
  };

  const resolveConflict = (choice) => {
    if (!conflict) return;

    const selected = choice === "local" ? conflict.local : conflict.remote;
    const nextRevision =
      Math.max(conflict.local.revision, conflict.remote.revision) + 1;

    const next = {
      ...selected,
      revision: nextRevision,
      updatedAt: Date.now(),
      updatedBy: name,
      versions: [
        ...selected.versions,
        {
          id: createId(),
          revision: nextRevision,
          title: selected.title,
          content: selected.content,
          author: `${name} (conflict resolution)`,
          createdAt: Date.now(),
        },
      ],
    };

    pendingOfflineRef.current = false;
    offlineBaseRef.current = null;
    setConflict(null);
    persistDocument(next);
    setSyncStatus("Synced");
  };

  const remoteTyping = Object.entries(typing).filter(
    ([id, value]) => id !== sessionId && value.active,
  );

  const readCount = Object.values(document.receipts || {}).filter(
    (receipt) => receipt.revision >= document.revision,
  ).length;

  const panelStyle = {
    background: "#ffffff",
    border: "1px solid #e5e7eb",
    borderRadius: 14,
    padding: 18,
  };

  const muted = { color: "#64748b", fontSize: 13 };
  const buttonStyle = {
    border: "1px solid #cbd5e1",
    borderRadius: 8,
    background: "#fff",
    padding: "8px 11px",
    cursor: "pointer",
    fontSize: 13,
  };

  return (
    <main
      data-testid="collaboration-workspace"
      style={{
        minHeight: "100vh",
        background: "#f1f5f9",
        color: "#172033",
        fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif",
        padding: "24px",
      }}
    >
      <div style={{ maxWidth: 1240, margin: "0 auto" }}>
        <header
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 16,
            flexWrap: "wrap",
            marginBottom: 22,
          }}
        >
          <div>
            <div style={{ ...muted, marginBottom: 5 }}>
              MITII · COLLABORATIVE WORKSPACE
            </div>
            <h1 style={{ fontSize: 25, margin: 0 }}>Team document</h1>
            <div data-testid="sync-status" style={{ ...muted, marginTop: 6 }}>
              {syncStatus} · Revision {document.revision}
            </div>
          </div>

          <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
            <input
              aria-label="Your display name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              style={{
                ...buttonStyle,
                width: 150,
                background: "#fff",
              }}
            />
            <span
              data-testid="offline-indicator"
              style={{
                ...muted,
                color: online ? "#15803d" : "#b45309",
                fontWeight: 700,
              }}
            >
              {online ? "● Online" : "● Offline"}
            </span>
          </div>
        </header>

        {notice && (
          <div
            role="status"
            style={{
              ...panelStyle,
              padding: 11,
              marginBottom: 14,
              color: "#166534",
            }}
          >
            {notice}
            <button
              onClick={() => setNotice("")}
              style={{ ...buttonStyle, float: "right" }}
            >
              Dismiss
            </button>
          </div>
        )}

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "minmax(0, 1fr) 320px",
            gap: 18,
            alignItems: "start",
          }}
        >
          <section style={{ display: "grid", gap: 18 }}>
            <article style={panelStyle}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  gap: 12,
                  alignItems: "center",
                  flexWrap: "wrap",
                  marginBottom: 14,
                }}
              >
                <input
                  data-testid="document-title"
                  aria-label="Document title"
                  value={document.title}
                  onChange={(event) =>
                    persistDocument({
                      ...document,
                      title: event.target.value,
                      revision: document.revision + 1,
                      updatedAt: Date.now(),
                      updatedBy: name,
                    })
                  }
                  style={{
                    border: 0,
                    outline: 0,
                    fontSize: 20,
                    fontWeight: 700,
                    width: "min(100%, 420px)",
                    color: "#172033",
                  }}
                />

                <button
                  data-testid="document-lock"
                  onClick={toggleLock}
                  disabled={Boolean(isLockedByOther)}
                  style={{
                    ...buttonStyle,
                    background: document.lock ? "#fff7ed" : "#f0fdf4",
                    color: document.lock ? "#9a3412" : "#166534",
                    cursor: isLockedByOther ? "not-allowed" : "pointer",
                  }}
                >
                  {document.lock
                    ? `🔒 Locked by ${document.lock.name}`
                    : "🔓 Lock document"}
                </button>
              </div>

              {isLockedByOther && (
                <p role="status" style={{ color: "#b45309", fontSize: 13 }}>
                  Editing is locked by {document.lock.name}.
                </p>
              )}

              <textarea
                data-testid="document-editor"
                aria-label="Shared document"
                value={document.content}
                onChange={handleEditorChange}
                readOnly={Boolean(isLockedByOther)}
                placeholder="Start writing with your team..."
                style={{
                  width: "100%",
                  minHeight: 330,
                  resize: "vertical",
                  border: "1px solid #e2e8f0",
                  borderRadius: 10,
                  padding: 16,
                  boxSizing: "border-box",
                  font: "15px/1.7 ui-monospace, SFMono-Regular, monospace",
                  color: "#243047",
                  background: isLockedByOther ? "#f8fafc" : "#fff",
                }}
              />

              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  flexWrap: "wrap",
                  gap: 10,
                  marginTop: 12,
                  ...muted,
                }}
              >
                <span>
                  Last edited by {document.updatedBy} at{" "}
                  {formatTime(document.updatedAt)}
                </span>
                <span>{document.content.length} characters</span>
              </div>

              <div
                data-testid="typing-indicators"
                aria-live="polite"
                style={{ ...muted, marginTop: 10, minHeight: 18 }}
              >
                {remoteTyping.length
                  ? `${remoteTyping.map(([, value]) => value.name).join(", ")} ${
                      remoteTyping.length === 1 ? "is" : "are"
                    } typing…`
                  : "No one else is typing"}
              </div>
            </article>

            <section style={panelStyle}>
              <h2 style={{ fontSize: 17, margin: "0 0 14px" }}>
                Comments
              </h2>

              <div style={{ display: "flex", gap: 8 }}>
                <input
                  data-testid="comment-input"
                  aria-label="Write a comment"
                  value={commentText}
                  onChange={(event) => setCommentText(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") addComment();
                  }}
                  placeholder="Add a comment..."
                  style={{
                    ...buttonStyle,
                    flex: 1,
                    minWidth: 0,
                    padding: 11,
                  }}
                />
                <button
                  data-testid="add-comment"
                  onClick={addComment}
                  style={{
                    ...buttonStyle,
                    background: "#2563eb",
                    color: "#fff",
                    borderColor: "#2563eb",
                  }}
                >
                  Comment
                </button>
              </div>

              <div data-testid="comment-thread" style={{ marginTop: 16 }}>
                {document.comments.length === 0 ? (
                  <p style={muted}>No comments yet.</p>
                ) : (
                  document.comments.map((comment) => (
                    <article
                      key={comment.id}
                      style={{
                        borderTop: "1px solid #e5e7eb",
                        padding: "14px 0",
                        opacity: comment.resolved ? 0.65 : 1,
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          gap: 8,
                        }}
                      >
                        <strong style={{ fontSize: 13 }}>
                          {comment.author}
                        </strong>
                        <span style={muted}>
                          {formatTime(comment.createdAt)}
                        </span>
                      </div>
                      <p style={{ margin: "7px 0", whiteSpace: "pre-wrap" }}>
                        {comment.text}
                      </p>

                      {comment.replies.map((reply) => (
                        <div
                          key={reply.id}
                          style={{
                            margin: "10px 0 10px 16px",
                            paddingLeft: 12,
                            borderLeft: "2px solid #cbd5e1",
                          }}
                        >
                          <strong style={{ fontSize: 12 }}>
                            {reply.author}
                          </strong>
                          <p style={{ margin: "4px 0", fontSize: 13 }}>
                            {reply.text}
                          </p>
                          <span style={muted}>
                            {formatTime(reply.createdAt)}
                          </span>
                        </div>
                      ))}

                      <div
                        style={{
                          display: "flex",
                          gap: 7,
                          marginTop: 10,
                          flexWrap: "wrap",
                        }}
                      >
                        <input
                          aria-label={`Reply to ${comment.author}`}
                          value={replyDrafts[comment.id] || ""}
                          onChange={(event) =>
                            setReplyDrafts((current) => ({
                              ...current,
                              [comment.id]: event.target.value,
                            }))
                          }
                          placeholder="Write a reply..."
                          style={{ ...buttonStyle, flex: 1, minWidth: 120 }}
                        />
                        <button
                          onClick={() => addReply(comment.id)}
                          style={buttonStyle}
                        >
                          Reply
                        </button>
                        <button
                          onClick={() => toggleResolved(comment.id)}
                          style={buttonStyle}
                        >
                          {comment.resolved ? "Reopen" : "Resolve"}
                        </button>
                      </div>
                    </article>
                  ))
                )}
              </div>
            </section>
          </section>

          <aside style={{ display: "grid", gap: 18 }}>
            <section style={panelStyle}>
              <h2 style={{ fontSize: 16, margin: "0 0 12px" }}>
                Collaborators
              </h2>
              <div data-testid="presence-list">
                {activeCollaborators.map((person) => (
                  <div
                    key={person.sessionId}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 9,
                      padding: "8px 0",
                    }}
                  >
                    <span
                      style={{
                        width: 9,
                        height: 9,
                        borderRadius: "50%",
                        background: "#22c55e",
                      }}
                    />
                    <span style={{ fontSize: 13 }}>
                      {person.name}
                      {person.sessionId === sessionId ? " (you)" : ""}
                    </span>
                  </div>
                ))}
                {activeCollaborators.length === 0 && (
                  <p style={muted}>No active collaborators.</p>
                )}
              </div>
            </section>

            <section style={panelStyle}>
              <h2 style={{ fontSize: 16, margin: "0 0 10px" }}>
                Read receipts
              </h2>
              <div data-testid="read-receipts">
                <p style={{ fontSize: 13, margin: "0 0 8px" }}>
                  {readCount} collaborator(s) have viewed revision{" "}
                  {document.revision}.
                </p>
                {Object.entries(document.receipts || {}).map(([id, receipt]) => (
                  <div key={id} style={{ ...muted, padding: "4px 0" }}>
                    {receipt.name} ·{" "}
                    {receipt.revision >= document.revision
                      ? "Read"
                      : "Unread"}
                  </div>
                ))}
              </div>
            </section>

            <section style={panelStyle}>
              <h2 style={{ fontSize: 16, margin: "0 0 10px" }}>
                Version history
              </h2>
              <div data-testid="version-history">
                {[...document.versions].reverse().map((version) => (
                  <div
                    key={version.id}
                    style={{
                      borderTop: "1px solid #e5e7eb",
                      padding: "10px 0",
                    }}
                  >
                    <div style={{ fontSize: 13, fontWeight: 600 }}>
                      Revision {version.revision}
                    </div>
                    <div style={{ ...muted, margin: "4px 0 7px" }}>
                      {version.author} · {formatTime(version.createdAt)}
                    </div>
                    <button
                      onClick={() => setSelectedVersion(version)}
                      style={buttonStyle}
                    >
                      Preview / restore
                    </button>
                  </div>
                ))}
              </div>
            </section>
          </aside>
        </div>
      </div>

      {selectedVersion && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Version preview"
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, .55)",
            display: "grid",
            placeItems: "center",
            padding: 20,
            zIndex: 5,
          }}
        >
          <section style={{ ...panelStyle, width: "min(600px, 100%)" }}>
            <h2 style={{ marginTop: 0, fontSize: 18 }}>
              Revision {selectedVersion.revision}
            </h2>
            <p style={muted}>
              {selectedVersion.author} ·{" "}
              {formatTime(selectedVersion.createdAt)}
            </p>
            <pre
              style={{
                whiteSpace: "pre-wrap",
                maxHeight: 260,
                overflow: "auto",
                background: "#f8fafc",
                padding: 14,
                borderRadius: 8,
                fontSize: 13,
              }}
            >
              {selectedVersion.content}
            </pre>
            <div style={{ display: "flex", gap: 8, justifyContent: "end" }}>
              <button
                onClick={() => setSelectedVersion(null)}
                style={buttonStyle}
              >
                Close
              </button>
              <button
                onClick={() => restoreVersion(selectedVersion)}
                style={{
                  ...buttonStyle,
                  background: "#2563eb",
                  color: "#fff",
                }}
              >
                Restore this version
              </button>
            </div>
          </section>
        </div>
      )}

      {conflict && (
        <div
          data-testid="conflict-dialog"
          role="dialog"
          aria-modal="true"
          aria-labelledby="conflict-heading"
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, .65)",
            display: "grid",
            placeItems: "center",
            padding: 20,
            zIndex: 10,
          }}
        >
          <section style={{ ...panelStyle, width: "min(560px, 100%)" }}>
            <h2 id="conflict-heading" style={{ marginTop: 0 }}>
              Document conflict detected
            </h2>
            <p style={{ ...muted, lineHeight: 1.6 }}>
              This tab and another collaborator changed the document while
              this tab was offline. Choose which document content to keep.
              The selected content will be saved as a new revision.
            </p>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 10,
                margin: "14px 0",
              }}
            >
              <div>
                <strong style={{ fontSize: 13 }}>Your offline version</strong>
                <pre
                  style={{
                    whiteSpace: "pre-wrap",
                    background: "#f8fafc",
                    borderRadius: 8,
                    padding: 10,
                    fontSize: 12,
                    maxHeight: 150,
                    overflow: "auto",
                  }}
                >
                  {conflict.local.content}
                </pre>
              </div>
              <div>
                <strong style={{ fontSize: 13 }}>Shared version</strong>
                <pre
                  style={{
                    whiteSpace: "pre-wrap",
                    background: "#f8fafc",
                    borderRadius: 8,
                    padding: 10,
                    fontSize: 12,
                    maxHeight: 150,
                    overflow: "auto",
                  }}
                >
                  {conflict.remote.content}
                </pre>
              </div>
            </div>
            <div style={{ display: "flex", gap: 8, justifyContent: "end" }}>
              <button
                data-testid="resolve-remote"
                onClick={() => resolveConflict("remote")}
                style={buttonStyle}
              >
                Keep shared version
              </button>
              <button
                data-testid="resolve-local"
                onClick={() => resolveConflict("local")}
                style={{
                  ...buttonStyle,
                  background: "#2563eb",
                  color: "#fff",
                }}
              >
                Keep my version
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
