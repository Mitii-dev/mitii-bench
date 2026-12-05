import { useReducer, useState } from "react";

const WIDTH = 800;
const HEIGHT = 460;

const COLLABORATORS = {
  Alice: { color: "#2563eb" },
  Bob: { color: "#db2777" },
};

const INITIAL_ANNOTATIONS = [
  {
    id: "annotation-1",
    type: "rectangle",
    x: 115,
    y: 95,
    width: 150,
    height: 105,
    creator: "Alice",
    color: COLLABORATORS.Alice.color,
  },
  {
    id: "annotation-2",
    type: "ellipse",
    x: 455,
    y: 210,
    width: 125,
    height: 90,
    creator: "Bob",
    color: COLLABORATORS.Bob.color,
  },
];

const INITIAL_COMMENTS = [
  {
    id: "comment-1",
    annotationId: "annotation-1",
    text: "Review this area before approval.",
    author: "Alice",
  },
];

function initialState() {
  return {
    annotations: INITIAL_ANNOTATIONS,
    comments: INITIAL_COMMENTS,
    selectedAnnotationId: "annotation-1",
    selectionOwner: "Alice",
    feedback: "Shared canvas is ready.",
  };
}

function annotationReducer(state, action) {
  switch (action.type) {
    case "ADD_ANNOTATION": {
      const annotation = action.annotation;

      return {
        ...state,
        annotations: [...state.annotations, annotation],
        selectedAnnotationId: annotation.id,
        selectionOwner: annotation.creator,
        feedback: `${annotation.creator} added a ${annotation.type}.`,
      };
    }

    case "SELECT_ANNOTATION": {
      const exists = state.annotations.some(
        (item) => item.id === action.annotationId,
      );

      if (!exists) return state;

      return {
        ...state,
        selectedAnnotationId: action.annotationId,
        selectionOwner: action.collaborator,
        feedback: `${action.collaborator} selected ${action.annotationId}.`,
      };
    }

    case "DELETE_ANNOTATION": {
      const exists = state.annotations.some(
        (item) => item.id === state.selectedAnnotationId,
      );

      if (!exists) return state;

      const deletedId = state.selectedAnnotationId;
      const remaining = state.annotations.filter(
        (item) => item.id !== deletedId,
      );

      return {
        ...state,
        annotations: remaining,
        comments: state.comments.filter(
          (comment) => comment.annotationId !== deletedId,
        ),
        selectedAnnotationId: remaining[0]?.id ?? null,
        selectionOwner: action.collaborator,
        feedback: `${deletedId} was deleted by ${action.collaborator}.`,
      };
    }

    case "ADD_COMMENT": {
      const selectedExists = state.annotations.some(
        (item) => item.id === action.annotationId,
      );

      if (!selectedExists || !action.text.trim()) return state;

      return {
        ...state,
        comments: [...state.comments, action.comment],
        feedback: `${action.collaborator} added a comment.`,
      };
    }

    default:
      return state;
  }
}

export function App() {
  const [state, dispatch] = useReducer(
    annotationReducer,
    undefined,
    initialState,
  );
  const [collaborator, setCollaborator] = useState("Alice");
  const [tool, setTool] = useState("select");
  const [commentDraft, setCommentDraft] = useState("");

  const selectedAnnotation = state.annotations.find(
    (item) => item.id === state.selectedAnnotationId,
  );

  const selectedComments = state.comments.filter(
    (comment) => comment.annotationId === state.selectedAnnotationId,
  );

  function addAnnotation(event) {
    if (tool === "select") return;

    const bounds = event.currentTarget.getBoundingClientRect();
    const scaleX = bounds.width > 0 ? WIDTH / bounds.width : 1;
    const scaleY = bounds.height > 0 ? HEIGHT / bounds.height : 1;

    const x = Math.max(
      0,
      Math.min(WIDTH - 120, (event.clientX - bounds.left) * scaleX),
    );
    const y = Math.max(
      0,
      Math.min(HEIGHT - 90, (event.clientY - bounds.top) * scaleY),
    );

    const annotation = {
      id: `annotation-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      type: tool,
      x,
      y,
      width: tool === "rectangle" ? 140 : 120,
      height: tool === "rectangle" ? 90 : 85,
      creator: collaborator,
      color: COLLABORATORS[collaborator].color,
    };

    dispatch({ type: "ADD_ANNOTATION", annotation });
    setTool("select");
  }

  function selectAnnotation(annotationId, owner = collaborator) {
    dispatch({
      type: "SELECT_ANNOTATION",
      annotationId,
      collaborator: owner,
    });
  }

  function simulateRemoteSelection() {
    const target = state.annotations.find(
      (item) => item.id !== state.selectedAnnotationId,
    );

    if (target) {
      const remoteCollaborator = collaborator === "Alice" ? "Bob" : "Alice";
      selectAnnotation(target.id, remoteCollaborator);
    }
  }

  function addComment(event) {
    event.preventDefault();

    const text = commentDraft.trim();
    if (!text || !selectedAnnotation) return;

    dispatch({
      type: "ADD_COMMENT",
      annotationId: selectedAnnotation.id,
      collaborator,
      text,
      comment: {
        id: `comment-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        annotationId: selectedAnnotation.id,
        text,
        author: collaborator,
      },
    });

    setCommentDraft("");
  }

  return (
    <main style={styles.page}>
      <header style={styles.header}>
        <div>
          <p style={styles.eyebrow}>SHARED WORKSPACE</p>
          <h1 style={styles.title}>Annotation Canvas</h1>
          <p style={styles.subtitle}>
            Annotate together, discuss details, and share selections.
          </p>
        </div>

        <div style={styles.presence}>
          <span style={styles.presenceDot} />
          <span data-testid="collaborator-presence">
            {state.selectionOwner} has the current selection
          </span>
        </div>
      </header>

      <section style={styles.toolbar}>
        <label htmlFor="collaborator-select">Collaborator</label>
        <select
          id="collaborator-select"
          data-testid="collaborator-select"
          value={collaborator}
          onChange={(event) => setCollaborator(event.target.value)}
          style={styles.select}
        >
          <option value="Alice">Alice</option>
          <option value="Bob">Bob</option>
        </select>

        <span data-testid="active-collaborator" style={styles.activeUser}>
          Editing as {collaborator}
        </span>

        <span style={styles.toolbarDivider} />

        <button
          type="button"
          data-testid="tool-rectangle"
          aria-pressed={tool === "rectangle"}
          onClick={() => setTool("rectangle")}
          style={toolButtonStyle(tool === "rectangle")}
        >
          Rectangle
        </button>

        <button
          type="button"
          data-testid="tool-ellipse"
          aria-pressed={tool === "ellipse"}
          onClick={() => setTool("ellipse")}
          style={toolButtonStyle(tool === "ellipse")}
        >
          Ellipse
        </button>

        <button
          type="button"
          data-testid="simulate-remote-selection"
          onClick={simulateRemoteSelection}
          style={styles.secondaryButton}
          disabled={state.annotations.length < 2}
        >
          Simulate remote selection
        </button>
      </section>

      <div style={styles.workspace}>
        <section style={styles.canvasPanel}>
          <div style={styles.panelHeader}>
            <strong>Project image</strong>
            <span style={styles.hint}>
              {tool === "select"
                ? "Select an annotation"
                : `Click the image to add a ${tool}`}
            </span>
          </div>

          <svg
            data-testid="annotation-canvas"
            viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
            role="img"
            aria-label="Shared image annotation canvas"
            onClick={addAnnotation}
            style={styles.canvas}
          >
            <defs>
              <linearGradient id="scene" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#dbeafe" />
                <stop offset="100%" stopColor="#bfdbfe" />
              </linearGradient>
            </defs>

            <rect width={WIDTH} height={HEIGHT} fill="url(#scene)" />
            <circle cx="640" cy="85" r="42" fill="#fef3c7" />
            <path
              d="M0 310 L170 160 L320 310 L465 145 L680 340 L800 235 L800 460 L0 460Z"
              fill="#94a3b8"
              opacity="0.65"
            />
            <path
              d="M0 370 L180 245 L345 380 L520 240 L720 390 L800 335 L800 460 L0 460Z"
              fill="#64748b"
              opacity="0.55"
            />
            <rect
              x="0"
              y="0"
              width={WIDTH}
              height={HEIGHT}
              fill="transparent"
              stroke="#cbd5e1"
            />

            <g data-testid="annotation-layer">
              {state.annotations.map((annotation) => {
                const selected = annotation.id === state.selectedAnnotationId;

                return (
                  <g
                    key={annotation.id}
                    data-testid={`annotation-${annotation.id}`}
                    role="button"
                    aria-label={`${annotation.type} annotation by ${annotation.creator}`}
                    aria-pressed={selected}
                    onClick={(event) => {
                      event.stopPropagation();
                      selectAnnotation(annotation.id);
                    }}
                    style={{ cursor: "pointer" }}
                  >
                    {annotation.type === "rectangle" ? (
                      <rect
                        x={annotation.x}
                        y={annotation.y}
                        width={annotation.width}
                        height={annotation.height}
                        rx="5"
                        fill={annotation.color}
                        fillOpacity="0.12"
                        stroke={annotation.color}
                        strokeWidth={selected ? 4 : 2}
                      />
                    ) : (
                      <ellipse
                        cx={annotation.x + annotation.width / 2}
                        cy={annotation.y + annotation.height / 2}
                        rx={annotation.width / 2}
                        ry={annotation.height / 2}
                        fill={annotation.color}
                        fillOpacity="0.12"
                        stroke={annotation.color}
                        strokeWidth={selected ? 4 : 2}
                      />
                    )}

                    <text
                      x={annotation.x}
                      y={Math.max(16, annotation.y - 8)}
                      fill={annotation.color}
                      fontSize="13"
                      fontWeight="700"
                    >
                      {annotation.creator}
                    </text>
                  </g>
                );
              })}
            </g>
          </svg>

          <div style={styles.canvasFooter}>
            <span>{state.annotations.length} annotations</span>
            <span>
              {tool === "select" ? "Selection mode" : `Placement mode: ${tool}`}
            </span>
          </div>
        </section>

        <aside style={styles.sidebar}>
          <section style={styles.sideSection}>
            <h2 style={styles.sectionTitle}>Shared selection</h2>
            <div data-testid="selected-annotation" style={styles.selectionCard}>
              {selectedAnnotation ? (
                <>
                  <strong>{selectedAnnotation.id}</strong>
                  <span>
                    {selectedAnnotation.type} · by {selectedAnnotation.creator}
                  </span>
                </>
              ) : (
                <span>No annotation selected</span>
              )}
            </div>

            <button
              type="button"
              data-testid="delete-annotation"
              disabled={!selectedAnnotation}
              onClick={() =>
                dispatch({
                  type: "DELETE_ANNOTATION",
                  collaborator,
                })
              }
              style={styles.deleteButton}
            >
              Delete selected annotation
            </button>
          </section>

          <section style={styles.sideSection}>
            <h2 style={styles.sectionTitle}>Comments</h2>

            <form onSubmit={addComment}>
              <label htmlFor="comment-input" style={styles.label}>
                Add a comment
              </label>
              <textarea
                id="comment-input"
                data-testid="comment-input"
                value={commentDraft}
                onChange={(event) => setCommentDraft(event.target.value)}
                placeholder={
                  selectedAnnotation
                    ? "Write a comment about this annotation..."
                    : "Select an annotation first"
                }
                disabled={!selectedAnnotation}
                rows={3}
                style={styles.textarea}
              />
              <button
                type="submit"
                data-testid="add-comment"
                disabled={!selectedAnnotation || !commentDraft.trim()}
                style={styles.primaryButton}
              >
                Add comment
              </button>
            </form>

            <div data-testid="comment-list" style={styles.commentList}>
              {selectedComments.length ? (
                selectedComments.map((comment) => (
                  <article key={comment.id} style={styles.comment}>
                    <strong>{comment.author}</strong>
                    <p>{comment.text}</p>
                  </article>
                ))
              ) : (
                <p style={styles.emptyComments}>
                  No comments for this annotation.
                </p>
              )}
            </div>
          </section>
        </aside>
      </div>

      <p
        data-testid="annotation-feedback"
        role="status"
        aria-live="polite"
        style={styles.feedback}
      >
        {state.feedback}
      </p>
    </main>
  );
}

function toolButtonStyle(active) {
  return {
    ...styles.toolButton,
    ...(active ? styles.activeTool : {}),
  };
}

const styles = {
  page: {
    minHeight: "100vh",
    padding: "32px",
    background: "#f1f5f9",
    color: "#172033",
    fontFamily: "Inter, system-ui, sans-serif",
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "20px",
    flexWrap: "wrap",
    marginBottom: "24px",
  },
  eyebrow: {
    margin: "0 0 7px",
    color: "#64748b",
    fontSize: "11px",
    fontWeight: 700,
    letterSpacing: "1.4px",
  },
  title: { margin: 0, fontSize: "30px" },
  subtitle: { margin: "7px 0 0", color: "#64748b", fontSize: "14px" },
  presence: {
    display: "flex",
    alignItems: "center",
    gap: "9px",
    padding: "10px 14px",
    border: "1px solid #bbf7d0",
    borderRadius: "24px",
    background: "#f0fdf4",
    color: "#166534",
    fontSize: "12px",
  },
  presenceDot: {
    width: "8px",
    height: "8px",
    borderRadius: "50%",
    background: "#22c55e",
  },
  toolbar: {
    display: "flex",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "10px",
    padding: "13px",
    marginBottom: "18px",
    border: "1px solid #e2e8f0",
    borderRadius: "10px",
    background: "white",
    fontSize: "13px",
  },
  select: {
    padding: "8px 10px",
    border: "1px solid #cbd5e1",
    borderRadius: "7px",
    background: "white",
  },
  activeUser: { color: "#64748b" },
  toolbarDivider: {
    width: "1px",
    height: "25px",
    margin: "0 5px",
    background: "#e2e8f0",
  },
  toolButton: {
    padding: "8px 12px",
    border: "1px solid #cbd5e1",
    borderRadius: "7px",
    background: "white",
    color: "#334155",
    cursor: "pointer",
  },
  activeTool: {
    borderColor: "#2563eb",
    background: "#eff6ff",
    color: "#1d4ed8",
    fontWeight: 700,
  },
  secondaryButton: {
    padding: "8px 12px",
    border: "1px solid #cbd5e1",
    borderRadius: "7px",
    background: "#f8fafc",
    color: "#334155",
    cursor: "pointer",
  },
  workspace: {
    display: "grid",
    gridTemplateColumns: "minmax(0, 1fr) 290px",
    gap: "18px",
    alignItems: "start",
  },
  canvasPanel: {
    minWidth: 0,
    overflow: "hidden",
    border: "1px solid #e2e8f0",
    borderRadius: "12px",
    background: "white",
  },
  panelHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "12px",
    padding: "14px 16px",
    fontSize: "13px",
  },
  hint: { color: "#64748b", fontSize: "11px" },
  canvas: {
    display: "block",
    width: "100%",
    background: "#dbeafe",
    cursor: "crosshair",
  },
  canvasFooter: {
    display: "flex",
    justifyContent: "space-between",
    padding: "11px 15px",
    color: "#64748b",
    fontSize: "11px",
  },
  sidebar: {
    display: "flex",
    flexDirection: "column",
    gap: "14px",
  },
  sideSection: {
    padding: "16px",
    border: "1px solid #e2e8f0",
    borderRadius: "12px",
    background: "white",
  },
  sectionTitle: { margin: "0 0 13px", fontSize: "15px" },
  selectionCard: {
    display: "flex",
    flexDirection: "column",
    gap: "5px",
    padding: "11px",
    borderRadius: "8px",
    background: "#f1f5f9",
    fontSize: "12px",
  },
  deleteButton: {
    width: "100%",
    marginTop: "10px",
    padding: "9px",
    border: "1px solid #fecaca",
    borderRadius: "7px",
    background: "#fff1f2",
    color: "#be123c",
    cursor: "pointer",
  },
  label: {
    display: "block",
    marginBottom: "7px",
    color: "#475569",
    fontSize: "12px",
  },
  textarea: {
    boxSizing: "border-box",
    width: "100%",
    resize: "vertical",
    padding: "10px",
    border: "1px solid #cbd5e1",
    borderRadius: "7px",
    font: "inherit",
    fontSize: "12px",
  },
  primaryButton: {
    width: "100%",
    marginTop: "8px",
    padding: "9px",
    border: 0,
    borderRadius: "7px",
    background: "#1d4ed8",
    color: "white",
    cursor: "pointer",
  },
  commentList: {
    display: "flex",
    flexDirection: "column",
    gap: "8px",
    marginTop: "14px",
  },
  comment: {
    padding: "10px",
    border: "1px solid #e2e8f0",
    borderRadius: "8px",
    fontSize: "12px",
  },
  emptyComments: { color: "#94a3b8", fontSize: "12px" },
  feedback: {
    marginTop: "17px",
    padding: "12px 14px",
    borderRadius: "8px",
    background: "#e0f2fe",
    color: "#075985",
    fontSize: "13px",
  },
};
