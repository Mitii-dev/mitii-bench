import React, { useEffect, useMemo, useRef, useState } from "react";

const STORAGE_KEY = "document-editor-react";
const AUTOSAVE_DELAY = 500;

const INITIAL_DOCUMENT = {
  title: "Project Brief",
  blocks: [
    { id: "block-1", type: "heading", text: "Project Overview" },
    {
      id: "block-2",
      type: "paragraph",
      text: "This document describes the project goals, scope, and delivery plan.",
    },
    {
      id: "block-3",
      type: "heading",
      text: "Objectives",
    },
    {
      id: "block-4",
      type: "bullet",
      text: "Define the project requirements",
    },
    {
      id: "block-5",
      type: "bullet",
      text: "Review milestones and deliverables",
    },
    {
      id: "block-6",
      type: "quote",
      text: "Good documentation makes collaboration easier.",
    },
  ],
};

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function isValidDocument(value) {
  return (
    value &&
    typeof value === "object" &&
    typeof value.title === "string" &&
    Array.isArray(value.blocks) &&
    value.blocks.every(
      (block) =>
        block &&
        typeof block.id === "string" &&
        typeof block.text === "string" &&
        ["paragraph", "heading", "bullet", "quote"].includes(block.type),
    )
  );
}

function loadDocument() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return clone(INITIAL_DOCUMENT);

    const parsed = JSON.parse(stored);
    return isValidDocument(parsed) ? parsed : clone(INITIAL_DOCUMENT);
  } catch {
    return clone(INITIAL_DOCUMENT);
  }
}

function documentText(document) {
  return [document.title, ...document.blocks.map((block) => block.text)].join(
    "\n",
  );
}

function findCommentAnchor(comment, document) {
  const block = document.blocks.find((item) => item.id === comment.blockId);

  if (!block || !comment.quote) return false;

  let position = block.text.indexOf(comment.quote);

  while (position !== -1) {
    const before = block.text.slice(
      Math.max(0, position - comment.prefix.length),
      position,
    );
    const after = block.text.slice(
      position + comment.quote.length,
      position + comment.quote.length + comment.suffix.length,
    );

    const prefixMatches = !comment.prefix || before === comment.prefix;
    const suffixMatches = !comment.suffix || after === comment.suffix;

    if (prefixMatches && suffixMatches) return true;

    position = block.text.indexOf(comment.quote, position + 1);
  }

  return false;
}

function makeDiff(previous, current) {
  const oldLines = documentText(previous).split("\n");
  const newLines = documentText(current).split("\n");

  const removed = oldLines.filter((line) => !newLines.includes(line));
  const added = newLines.filter((line) => !oldLines.includes(line));

  return { removed, added };
}

const styles = {
  page: {
    minHeight: "100vh",
    padding: "28px 20px",
    background: "#f3f5f9",
    color: "#202b40",
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif",
  },
  shell: { maxWidth: 1320, margin: "0 auto" },
  header: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 16,
    flexWrap: "wrap",
    marginBottom: 22,
  },
  title: { margin: 0, fontSize: 27, letterSpacing: "-0.7px" },
  muted: { color: "#778198", fontSize: 13 },
  card: {
    background: "#fff",
    border: "1px solid #e0e5ed",
    borderRadius: 12,
    overflow: "hidden",
    minWidth: 0,
  },
  cardHeader: {
    padding: "13px 16px",
    borderBottom: "1px solid #e9edf3",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  cardTitle: { margin: 0, fontSize: 14, fontWeight: 700 },
  button: {
    border: "1px solid #d9dfeb",
    borderRadius: 7,
    background: "#fff",
    color: "#34415a",
    padding: "8px 11px",
    cursor: "pointer",
    fontSize: 13,
    fontWeight: 600,
  },
  primaryButton: {
    border: "1px solid #3559c7",
    borderRadius: 7,
    background: "#3559c7",
    color: "#fff",
    padding: "8px 12px",
    cursor: "pointer",
    fontSize: 13,
    fontWeight: 600,
  },
  input: {
    width: "100%",
    boxSizing: "border-box",
    border: "1px solid #dce2ec",
    borderRadius: 7,
    padding: "9px 11px",
    font: "inherit",
    fontSize: 14,
    color: "#202b40",
    outlineColor: "#8da7ef",
  },
  block: {
    border: "1px solid #e5e9f0",
    borderRadius: 9,
    padding: 12,
    marginBottom: 10,
    background: "#fff",
  },
  blockTextarea: {
    display: "block",
    width: "100%",
    minHeight: 68,
    boxSizing: "border-box",
    border: "1px solid #e1e6ee",
    borderRadius: 7,
    padding: 10,
    resize: "vertical",
    font: "inherit",
    fontSize: 14,
    lineHeight: 1.6,
    color: "#26334a",
  },
  smallLabel: {
    display: "block",
    fontSize: 11,
    fontWeight: 700,
    color: "#778198",
    marginBottom: 6,
    textTransform: "uppercase",
    letterSpacing: ".05em",
  },
};

function App() {
  const [document, setDocument] = useState(loadDocument);
  const [savedDocument, setSavedDocument] = useState(() => loadDocument());
  const [dirty, setDirty] = useState(false);
  const [saveStatus, setSaveStatus] = useState("Saved");
  const [comments, setComments] = useState([]);
  const [selectedText, setSelectedText] = useState(null);
  const [commentDraft, setCommentDraft] = useState("");
  const [revisions, setRevisions] = useState(() => [
    {
      id: "revision-initial",
      label: "Initial version",
      document: loadDocument(),
      createdAt: new Date().toISOString(),
    },
  ]);
  const [showDiff, setShowDiff] = useState(false);
  const [conflict, setConflict] = useState(null);

  const idCounter = useRef(0);

  const updateDocument = (nextDocument) => {
    setDocument(nextDocument);
    setDirty(true);
    setSaveStatus("Unsaved changes");
  };

  useEffect(() => {
    if (!dirty) return undefined;

    const timer = window.setTimeout(() => {
      try {
        setSaveStatus("Saving…");

        localStorage.setItem(STORAGE_KEY, JSON.stringify(document));
        setSavedDocument(clone(document));
        setDirty(false);
        setSaveStatus("Saved");

        setRevisions((current) => {
          const last = current[current.length - 1];

          if (
            last &&
            JSON.stringify(last.document) === JSON.stringify(document)
          ) {
            return current;
          }

          idCounter.current += 1;

          return [
            ...current,
            {
              id: `revision-${idCounter.current}`,
              label: `Revision ${current.length}`,
              document: clone(document),
              createdAt: new Date().toISOString(),
            },
          ];
        });
      } catch {
        setSaveStatus("Save failed");
      }
    }, AUTOSAVE_DELAY);

    return () => window.clearTimeout(timer);
  }, [document, dirty]);

  const diff = useMemo(
    () => makeDiff(revisions[revisions.length - 1].document, document),
    [revisions, document],
  );

  const updateTitle = (title) => {
    updateDocument({ ...document, title });
  };

  const updateBlock = (blockId, changes) => {
    updateDocument({
      ...document,
      blocks: document.blocks.map((block) =>
        block.id === blockId ? { ...block, ...changes } : block,
      ),
    });
  };

  const addBlock = (type) => {
    idCounter.current += 1;

    const block = {
      id: `block-new-${idCounter.current}`,
      type,
      text: "",
    };

    updateDocument({
      ...document,
      blocks: [...document.blocks, block],
    });
  };

  const removeBlock = (blockId) => {
    updateDocument({
      ...document,
      blocks: document.blocks.filter((block) => block.id !== blockId),
    });

    setSelectedText((current) =>
      current?.blockId === blockId ? null : current,
    );
  };

  const captureSelection = (block, event) => {
    const start = event.target.selectionStart;
    const end = event.target.selectionEnd;

    if (start === end) {
      setSelectedText(null);
      return;
    }

    setSelectedText({
      blockId: block.id,
      start,
      end,
      quote: block.text.slice(start, end),
      prefix: block.text.slice(Math.max(0, start - 24), start),
      suffix: block.text.slice(end, end + 24),
    });
  };

  const addComment = () => {
    if (!selectedText || !commentDraft.trim()) return;

    idCounter.current += 1;

    setComments((current) => [
      ...current,
      {
        id: `comment-${idCounter.current}`,
        blockId: selectedText.blockId,
        quote: selectedText.quote,
        prefix: selectedText.prefix,
        suffix: selectedText.suffix,
        text: commentDraft.trim(),
        resolved: false,
      },
    ]);

    setCommentDraft("");
    setSelectedText(null);
  };

  const toggleCommentResolved = (commentId) => {
    setComments((current) =>
      current.map((comment) =>
        comment.id === commentId
          ? { ...comment, resolved: !comment.resolved }
          : comment,
      ),
    );
  };

  const restoreRevision = (revision) => {
    updateDocument(clone(revision.document));
    setConflict(null);
    setShowDiff(false);
  };

  const simulateRemoteUpdate = () => {
    const remote = clone(savedDocument);

    if (remote.blocks.length) {
      remote.blocks[0].text += " (remote update)";
    } else {
      remote.blocks.push({
        id: "remote-block",
        type: "paragraph",
        text: "Remote update",
      });
    }

    if (dirty) {
      setConflict({ remote });
      return;
    }

    updateDocument(remote);
  };

  const keepLocal = () => {
    setConflict(null);
    setSaveStatus("Unsaved changes");
  };

  const useRemote = () => {
    if (!conflict) return;

    updateDocument(clone(conflict.remote));
    setConflict(null);
  };

  const statusColor =
    saveStatus === "Saved"
      ? "#21845b"
      : saveStatus === "Save failed"
        ? "#c04444"
        : "#a16a18";

  return (
    <main style={styles.page} data-testid="document-editor">
      <div style={styles.shell}>
        <header style={styles.header}>
          <div>
            <h1 style={styles.title}>Document Workspace</h1>
            <p style={{ ...styles.muted, margin: "5px 0 0" }}>
              Edit, review, discuss, and restore document versions.
            </p>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <span
              data-testid="autosave-status"
              role="status"
              style={{ color: statusColor, fontSize: 13, fontWeight: 700 }}
            >
              {saveStatus}
            </span>
            <button
              type="button"
              style={styles.button}
              data-testid="conflict-simulate-remote"
              onClick={simulateRemoteUpdate}
            >
              Simulate remote update
            </button>
          </div>
        </header>

        {conflict && (
          <section
            data-testid="conflict-panel"
            role="alert"
            style={{
              ...styles.card,
              padding: 16,
              marginBottom: 18,
              borderColor: "#e7bd72",
              background: "#fffaf0",
            }}
          >
            <strong>Document conflict detected</strong>
            <p style={{ ...styles.muted, margin: "6px 0 12px" }}>
              A remote version arrived while you had unsaved local changes.
              Choose which version to continue with.
            </p>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button
                type="button"
                data-testid="conflict-keep-local"
                style={styles.primaryButton}
                onClick={keepLocal}
              >
                Keep my changes
              </button>
              <button
                type="button"
                data-testid="conflict-use-remote"
                style={styles.button}
                onClick={useRemote}
              >
                Use remote version
              </button>
            </div>
          </section>
        )}

        <section
          style={{
            display: "grid",
            gridTemplateColumns: "minmax(0, 1fr) 320px",
            gap: 16,
            alignItems: "start",
          }}
        >
          <div style={{ display: "grid", gap: 16, minWidth: 0 }}>
            <section style={styles.card}>
              <div style={styles.cardHeader}>
                <h2 style={styles.cardTitle}>Document</h2>
                <span style={styles.muted}>
                  {document.blocks.length} content blocks
                </span>
              </div>

              <div style={{ padding: 16 }}>
                <label style={styles.smallLabel} htmlFor="document-title">
                  Document title
                </label>
                <input
                  id="document-title"
                  data-testid="document-title"
                  style={{ ...styles.input, fontSize: 19, fontWeight: 700 }}
                  value={document.title}
                  onChange={(event) => updateTitle(event.target.value)}
                />

                <div data-testid="document-blocks" style={{ marginTop: 18 }}>
                  {document.blocks.map((block) => (
                    <article key={block.id} style={styles.block}>
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          gap: 10,
                          marginBottom: 9,
                        }}
                      >
                        <select
                          aria-label={`Block type ${block.id}`}
                          data-testid={`block-type-${block.id}`}
                          style={{
                            ...styles.input,
                            width: "auto",
                            padding: "6px 8px",
                            fontSize: 12,
                          }}
                          value={block.type}
                          onChange={(event) =>
                            updateBlock(block.id, { type: event.target.value })
                          }
                        >
                          <option value="paragraph">Paragraph</option>
                          <option value="heading">Heading</option>
                          <option value="bullet">Bullet</option>
                          <option value="quote">Quote</option>
                        </select>

                        <button
                          type="button"
                          aria-label={`Remove block ${block.id}`}
                          data-testid={`block-remove-${block.id}`}
                          style={{ ...styles.button, padding: "5px 8px" }}
                          onClick={() => removeBlock(block.id)}
                        >
                          Remove
                        </button>
                      </div>

                      <textarea
                        aria-label={`${block.type} content`}
                        data-testid={`block-editor-${block.id}`}
                        style={{
                          ...styles.blockTextarea,
                          fontSize: block.type === "heading" ? 19 : 14,
                          fontWeight: block.type === "heading" ? 700 : 400,
                          borderLeft:
                            block.type === "quote"
                              ? "3px solid #9aa9c4"
                              : "1px solid #e1e6ee",
                        }}
                        value={block.text}
                        placeholder={`Write your ${block.type}...`}
                        onChange={(event) =>
                          updateBlock(block.id, { text: event.target.value })
                        }
                        onSelect={(event) => captureSelection(block, event)}
                        onKeyUp={(event) => captureSelection(block, event)}
                        onMouseUp={(event) => captureSelection(block, event)}
                      />
                    </article>
                  ))}
                </div>

                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <button
                    type="button"
                    data-testid="block-add-paragraph"
                    style={styles.button}
                    onClick={() => addBlock("paragraph")}
                  >
                    + Paragraph
                  </button>
                  <button
                    type="button"
                    data-testid="block-add-heading"
                    style={styles.button}
                    onClick={() => addBlock("heading")}
                  >
                    + Heading
                  </button>
                  <button
                    type="button"
                    data-testid="block-add-bullet"
                    style={styles.button}
                    onClick={() => addBlock("bullet")}
                  >
                    + Bullet
                  </button>
                  <button
                    type="button"
                    data-testid="block-add-quote"
                    style={styles.button}
                    onClick={() => addBlock("quote")}
                  >
                    + Quote
                  </button>
                </div>
              </div>
            </section>

            <section style={styles.card}>
              <div style={styles.cardHeader}>
                <h2 style={styles.cardTitle}>Revision comparison</h2>
                <button
                  type="button"
                  data-testid="revision-diff"
                  style={styles.button}
                  onClick={() => setShowDiff((value) => !value)}
                >
                  {showDiff ? "Hide diff" : "Show diff"}
                </button>
              </div>

              {showDiff && (
                <div
                  data-testid="diff-view"
                  style={{ padding: 16, fontSize: 13 }}
                >
                  {!diff.added.length && !diff.removed.length && (
                    <p style={styles.muted}>
                      No differences from the latest saved revision.
                    </p>
                  )}

                  {diff.removed.map((line, index) => (
                    <div
                      key={`removed-${index}`}
                      data-testid="diff-removed"
                      style={{
                        background: "#fff0f0",
                        color: "#a52d36",
                        padding: 7,
                        marginBottom: 5,
                        borderRadius: 5,
                      }}
                    >
                      − {line || "(empty line)"}
                    </div>
                  ))}

                  {diff.added.map((line, index) => (
                    <div
                      key={`added-${index}`}
                      data-testid="diff-added"
                      style={{
                        background: "#eaf8ef",
                        color: "#176c42",
                        padding: 7,
                        marginBottom: 5,
                        borderRadius: 5,
                      }}
                    >
                      + {line || "(empty line)"}
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          <aside style={{ display: "grid", gap: 16, minWidth: 0 }}>
            <section style={styles.card}>
              <div style={styles.cardHeader}>
                <h2 style={styles.cardTitle}>Comments</h2>
                <span style={styles.muted}>{comments.length}</span>
              </div>

              <div style={{ padding: 14 }}>
                <div
                  data-testid="comment-selection"
                  style={{
                    padding: 10,
                    borderRadius: 7,
                    background: "#f4f6fb",
                    fontSize: 12,
                    marginBottom: 10,
                  }}
                >
                  {selectedText
                    ? `Selected: “${selectedText.quote}”`
                    : "Select text in a content block to anchor a comment."}
                </div>

                <label style={styles.smallLabel} htmlFor="comment-input">
                  New comment
                </label>
                <textarea
                  id="comment-input"
                  data-testid="comment-input"
                  style={{ ...styles.blockTextarea, minHeight: 76 }}
                  value={commentDraft}
                  onChange={(event) => setCommentDraft(event.target.value)}
                  placeholder="Write a comment..."
                />
                <button
                  type="button"
                  data-testid="comment-submit"
                  style={{
                    ...styles.primaryButton,
                    width: "100%",
                    marginTop: 8,
                    opacity: selectedText && commentDraft.trim() ? 1 : 0.5,
                  }}
                  disabled={!selectedText || !commentDraft.trim()}
                  onClick={addComment}
                >
                  Add comment
                </button>

                <div
                  data-testid="comment-list"
                  style={{
                    display: "grid",
                    gap: 10,
                    marginTop: 16,
                  }}
                >
                  {comments.length === 0 && (
                    <p style={styles.muted}>No comments yet.</p>
                  )}

                  {comments.map((comment) => {
                    const anchored = findCommentAnchor(comment, document);

                    return (
                      <article
                        key={comment.id}
                        style={{
                          border: "1px solid #e4e8ef",
                          borderRadius: 8,
                          padding: 10,
                          opacity: comment.resolved ? 0.65 : 1,
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            gap: 6,
                          }}
                        >
                          <strong style={{ fontSize: 12 }}>
                            {anchored
                              ? "Anchored comment"
                              : "Unresolved anchor"}
                          </strong>
                          <span style={styles.muted}>
                            {comment.resolved ? "Resolved" : "Open"}
                          </span>
                        </div>

                        <p style={{ fontSize: 12, color: "#53617a" }}>
                          “{comment.quote}”
                        </p>
                        <p style={{ fontSize: 13, margin: "8px 0" }}>
                          {comment.text}
                        </p>

                        <button
                          type="button"
                          data-testid={`comment-resolve-${comment.id}`}
                          style={{ ...styles.button, padding: "5px 8px" }}
                          onClick={() => toggleCommentResolved(comment.id)}
                        >
                          {comment.resolved ? "Reopen" : "Resolve"}
                        </button>
                      </article>
                    );
                  })}
                </div>
              </div>
            </section>

            <section style={styles.card}>
              <div style={styles.cardHeader}>
                <h2 style={styles.cardTitle}>Revision history</h2>
                <span style={styles.muted}>{revisions.length}</span>
              </div>

              <div
                data-testid="revision-history"
                style={{ padding: 14, display: "grid", gap: 9 }}
              >
                {[...revisions].reverse().map((revision) => (
                  <article
                    key={revision.id}
                    style={{
                      padding: 10,
                      border: "1px solid #e4e8ef",
                      borderRadius: 8,
                    }}
                  >
                    <strong style={{ display: "block", fontSize: 13 }}>
                      {revision.label}
                    </strong>
                    <span style={styles.muted}>
                      {new Date(revision.createdAt).toLocaleString()}
                    </span>
                    <button
                      type="button"
                      data-testid="revision-restore"
                      data-revision-id={revision.id}
                      style={{
                        ...styles.button,
                        display: "block",
                        width: "100%",
                        marginTop: 8,
                      }}
                      onClick={() => restoreRevision(revision)}
                    >
                      Restore
                    </button>
                  </article>
                ))}
              </div>
            </section>
          </aside>
        </section>
      </div>
    </main>
  );
}

export { App };
export default App;
