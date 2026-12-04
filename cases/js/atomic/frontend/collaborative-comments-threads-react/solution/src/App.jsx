import { useMemo, useRef, useState } from "react";

const INITIAL_DOCUMENT =
  "The service should validate every incoming request before processing it. " +
  "Authentication failures must return a clear error response. " +
  "The API should also record relevant security events.";

const INITIAL_THREADS = [
  {
    id: "thread-1",
    anchorStart: 4,
    anchorEnd: 11,
    quotedText: "service",
    initialComment: "Can we clarify which service owns this validation?",
    replies: [
      {
        id: "reply-1",
        text: "The API gateway should handle the initial validation.",
      },
    ],
    status: "open",
    createdAt: "2026-12-01T10:00:00.000Z",
  },
];

function commonPrefixLength(before, after) {
  let index = 0;
  while (
    index < before.length &&
    index < after.length &&
    before[index] === after[index]
  ) {
    index += 1;
  }
  return index;
}

function commonSuffixLength(before, after, prefixLength) {
  let count = 0;
  while (
    count < before.length - prefixLength &&
    count < after.length - prefixLength &&
    before[before.length - 1 - count] === after[after.length - 1 - count]
  ) {
    count += 1;
  }
  return count;
}

export function transformAnchors(before, after, threads) {
  if (before === after) return threads;

  const prefix = commonPrefixLength(before, after);
  const suffix = commonSuffixLength(before, after, prefix);
  const oldEnd = before.length - suffix;
  const newEnd = after.length - suffix;
  const delta = after.length - before.length;

  return threads.map((thread) => {
    let start = thread.anchorStart;
    let end = thread.anchorEnd;

    if (oldEnd <= start) {
      start += delta;
      end += delta;
    } else if (prefix >= end) {
      // The edit is entirely after this anchor.
    } else {
      if (start >= prefix) start = prefix;
      if (end > oldEnd) {
        end += delta;
      } else {
        end = newEnd;
      }
    }

    start = Math.max(0, Math.min(start, after.length));
    end = Math.max(start, Math.min(end, after.length));

    return {
      ...thread,
      anchorStart: start,
      anchorEnd: end,
      quotedText: after.slice(start, end),
    };
  });
}

const buttonStyle = {
  padding: "8px 11px",
  border: "1px solid #cbd5e1",
  borderRadius: 7,
  background: "#ffffff",
  color: "#0f172a",
  cursor: "pointer",
  fontSize: 13,
};

const panelStyle = {
  background: "#ffffff",
  border: "1px solid #e2e8f0",
  borderRadius: 10,
  padding: 16,
};

export function App() {
  const editorRef = useRef(null);

  const [documentText, setDocumentText] = useState(INITIAL_DOCUMENT);
  const [threads, setThreads] = useState(INITIAL_THREADS);
  const [selection, setSelection] = useState({ start: 0, end: 0 });
  const [commentText, setCommentText] = useState("");
  const [replyDrafts, setReplyDrafts] = useState({});
  const [filter, setFilter] = useState("all");
  const [selectedThreadId, setSelectedThreadId] = useState(null);
  const [nextThreadId, setNextThreadId] = useState(2);
  const [nextReplyId, setNextReplyId] = useState(2);

  const openCount = threads.filter((thread) => thread.status === "open").length;
  const resolvedCount = threads.filter(
    (thread) => thread.status === "resolved",
  ).length;

  const visibleThreads = useMemo(
    () =>
      threads.filter((thread) => filter === "all" || thread.status === filter),
    [threads, filter],
  );

  const updateSelection = (event) => {
    setSelection({
      start: event.currentTarget.selectionStart,
      end: event.currentTarget.selectionEnd,
    });
  };

  const updateDocument = (nextText) => {
    setThreads((current) => transformAnchors(documentText, nextText, current));
    setDocumentText(nextText);
    setSelection((current) => ({
      start: Math.min(current.start, nextText.length),
      end: Math.min(current.end, nextText.length),
    }));
  };

  const addComment = () => {
    const value = commentText.trim();
    const start = Math.min(selection.start, selection.end);
    const end = Math.max(selection.start, selection.end);

    if (!value || start === end) return;

    const quotedText = documentText.slice(start, end);
    if (!quotedText.trim()) return;

    const thread = {
      id: `thread-${nextThreadId}`,
      anchorStart: start,
      anchorEnd: end,
      quotedText,
      initialComment: value,
      replies: [],
      status: "open",
      createdAt: new Date().toISOString(),
    };

    setThreads((current) => [...current, thread]);
    setNextThreadId((current) => current + 1);
    setCommentText("");
    setSelectedThreadId(thread.id);
  };

  const addReply = (threadId) => {
    const value = (replyDrafts[threadId] || "").trim();
    if (!value) return;

    const reply = {
      id: `reply-${nextReplyId}`,
      text: value,
    };

    setThreads((current) =>
      current.map((thread) =>
        thread.id === threadId
          ? { ...thread, replies: [...thread.replies, reply] }
          : thread,
      ),
    );
    setNextReplyId((current) => current + 1);
    setReplyDrafts((current) => ({ ...current, [threadId]: "" }));
  };

  const changeThreadStatus = (threadId, status) => {
    setThreads((current) =>
      current.map((thread) =>
        thread.id === threadId ? { ...thread, status } : thread,
      ),
    );
  };

  const navigateToThread = (thread) => {
    setSelectedThreadId(thread.id);
    setSelection({
      start: thread.anchorStart,
      end: thread.anchorEnd,
    });

    if (editorRef.current) {
      editorRef.current.focus();
      editorRef.current.setSelectionRange(thread.anchorStart, thread.anchorEnd);
    }
  };

  const selectedText =
    documentText.slice(
      Math.min(selection.start, selection.end),
      Math.max(selection.start, selection.end),
    ) || "No text selected";

  return (
    <main
      data-testid="comment-review"
      style={{
        minHeight: "100vh",
        padding: 24,
        background: "#f1f5f9",
        color: "#0f172a",
        fontFamily: "Arial, sans-serif",
        boxSizing: "border-box",
      }}
    >
      <div style={{ maxWidth: 1050, margin: "0 auto" }}>
        <header style={{ marginBottom: 20 }}>
          <h1 style={{ margin: 0, fontSize: 25 }}>Document Review</h1>
          <p style={{ color: "#64748b", marginBottom: 0 }}>
            Select text to create anchored review threads.
          </p>
        </header>

        <section
          style={{
            ...panelStyle,
            display: "grid",
            gridTemplateColumns: "minmax(0, 1.4fr) minmax(280px, 1fr)",
            gap: 18,
            alignItems: "start",
          }}
        >
          <div>
            <h2 style={{ fontSize: 17, marginTop: 0 }}>Document</h2>
            <textarea
              ref={editorRef}
              aria-label="Document editor"
              data-testid="document-editor"
              value={documentText}
              onChange={(event) => updateDocument(event.target.value)}
              onSelect={updateSelection}
              onMouseUp={updateSelection}
              onKeyUp={updateSelection}
              rows={13}
              style={{
                display: "block",
                width: "100%",
                boxSizing: "border-box",
                padding: 12,
                border: "1px solid #cbd5e1",
                borderRadius: 8,
                fontSize: 14,
                lineHeight: 1.7,
                resize: "vertical",
                color: "#0f172a",
              }}
            />

            <div
              data-testid="selected-range"
              style={{
                marginTop: 10,
                padding: 10,
                background: "#f8fafc",
                borderRadius: 7,
                fontSize: 12,
                color: "#475569",
                overflowWrap: "anywhere",
              }}
            >
              <strong>Selected text:</strong> {selectedText}
              <div>
                Range: {selection.start}–{selection.end}
              </div>
            </div>

            <div style={{ marginTop: 14 }}>
              <label
                htmlFor="new-comment"
                style={{
                  display: "block",
                  fontWeight: 600,
                  marginBottom: 6,
                }}
              >
                New comment
              </label>
              <textarea
                id="new-comment"
                data-testid="comment-input"
                value={commentText}
                onChange={(event) => setCommentText(event.target.value)}
                placeholder="Write a review comment..."
                rows={3}
                style={{
                  display: "block",
                  width: "100%",
                  boxSizing: "border-box",
                  padding: 10,
                  border: "1px solid #cbd5e1",
                  borderRadius: 7,
                  resize: "vertical",
                }}
              />
              <button
                type="button"
                data-testid="add-comment"
                onClick={addComment}
                disabled={
                  !commentText.trim() ||
                  selection.start === selection.end ||
                  !selectedText.trim() ||
                  selectedText === "No text selected"
                }
                style={{
                  ...buttonStyle,
                  marginTop: 8,
                  background: "#1d4ed8",
                  color: "#ffffff",
                  borderColor: "#1d4ed8",
                }}
              >
                Add comment
              </button>
            </div>
          </div>

          <aside>
            <h2 style={{ fontSize: 17, marginTop: 0 }}>Review threads</h2>

            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: 8,
                marginBottom: 12,
              }}
            >
              <span data-testid="thread-count" style={{ fontSize: 12 }}>
                All: {threads.length}
              </span>
              <span data-testid="open-thread-count" style={{ fontSize: 12 }}>
                Open: {openCount}
              </span>
              <span
                data-testid="resolved-thread-count"
                style={{ fontSize: 12 }}
              >
                Resolved: {resolvedCount}
              </span>
            </div>

            <div
              style={{
                display: "flex",
                gap: 6,
                flexWrap: "wrap",
                marginBottom: 14,
              }}
            >
              {["all", "open", "resolved"].map((value) => (
                <button
                  key={value}
                  type="button"
                  data-testid={`filter-${value}`}
                  aria-pressed={filter === value}
                  onClick={() => setFilter(value)}
                  style={{
                    ...buttonStyle,
                    background: filter === value ? "#dbeafe" : "#ffffff",
                    borderColor: filter === value ? "#2563eb" : "#cbd5e1",
                  }}
                >
                  {value[0].toUpperCase() + value.slice(1)}
                </button>
              ))}
            </div>

            <div
              data-testid="thread-list"
              aria-label="Comment threads"
              style={{ display: "grid", gap: 12 }}
            >
              {visibleThreads.length === 0 ? (
                <p style={{ color: "#64748b", fontSize: 13 }}>
                  No {filter === "all" ? "" : filter} threads.
                </p>
              ) : (
                visibleThreads.map((thread) => (
                  <article
                    key={thread.id}
                    data-testid={`thread-${thread.id}`}
                    style={{
                      border: `1px solid ${
                        selectedThreadId === thread.id ? "#2563eb" : "#e2e8f0"
                      }`,
                      borderRadius: 8,
                      padding: 12,
                      background: "#ffffff",
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => navigateToThread(thread)}
                      style={{
                        display: "block",
                        width: "100%",
                        border: 0,
                        padding: 0,
                        background: "transparent",
                        textAlign: "left",
                        cursor: "pointer",
                        color: "#1d4ed8",
                      }}
                    >
                      <strong
                        data-testid={`thread-anchor-${thread.id}`}
                        style={{ fontSize: 13 }}
                      >
                        “{thread.quotedText || "Anchor text removed"}”
                      </strong>
                    </button>

                    <p style={{ margin: "8px 0", fontSize: 13 }}>
                      {thread.initialComment}
                    </p>

                    <span
                      style={{
                        display: "inline-block",
                        fontSize: 11,
                        color: thread.status === "open" ? "#166534" : "#64748b",
                        background:
                          thread.status === "open" ? "#dcfce7" : "#e2e8f0",
                        borderRadius: 12,
                        padding: "3px 8px",
                      }}
                    >
                      {thread.status}
                    </span>

                    {thread.replies.map((reply) => (
                      <div
                        key={reply.id}
                        style={{
                          marginTop: 9,
                          padding: 8,
                          background: "#f8fafc",
                          borderRadius: 6,
                          fontSize: 12,
                        }}
                      >
                        {reply.text}
                      </div>
                    ))}

                    <label
                      htmlFor={`reply-${thread.id}`}
                      style={{
                        display: "block",
                        marginTop: 12,
                        fontSize: 12,
                        fontWeight: 600,
                      }}
                    >
                      Reply
                    </label>
                    <textarea
                      id={`reply-${thread.id}`}
                      data-testid={`reply-input-${thread.id}`}
                      rows={2}
                      value={replyDrafts[thread.id] || ""}
                      onChange={(event) =>
                        setReplyDrafts((current) => ({
                          ...current,
                          [thread.id]: event.target.value,
                        }))
                      }
                      style={{
                        width: "100%",
                        boxSizing: "border-box",
                        padding: 8,
                        border: "1px solid #cbd5e1",
                        borderRadius: 6,
                        marginTop: 5,
                      }}
                    />
                    <button
                      type="button"
                      data-testid={`add-reply-${thread.id}`}
                      onClick={() => addReply(thread.id)}
                      disabled={!(replyDrafts[thread.id] || "").trim()}
                      style={{ ...buttonStyle, marginTop: 6 }}
                    >
                      Add reply
                    </button>

                    {thread.status === "open" ? (
                      <button
                        type="button"
                        data-testid={`resolve-thread-${thread.id}`}
                        onClick={() =>
                          changeThreadStatus(thread.id, "resolved")
                        }
                        style={{ ...buttonStyle, marginTop: 8, marginLeft: 6 }}
                      >
                        Resolve
                      </button>
                    ) : (
                      <button
                        type="button"
                        data-testid={`reopen-thread-${thread.id}`}
                        onClick={() => changeThreadStatus(thread.id, "open")}
                        style={{ ...buttonStyle, marginTop: 8, marginLeft: 6 }}
                      >
                        Reopen
                      </button>
                    )}
                  </article>
                ))
              )}
            </div>
          </aside>
        </section>
      </div>
    </main>
  );
}

export { INITIAL_DOCUMENT };
