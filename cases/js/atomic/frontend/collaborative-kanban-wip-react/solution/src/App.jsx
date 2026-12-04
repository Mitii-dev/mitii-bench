import { useReducer } from "react";

const COLUMNS = [
  { id: "todo", title: "To Do", limit: 5 },
  { id: "in-progress", title: "In Progress", limit: 2 },
  { id: "review", title: "Review", limit: 2 },
  { id: "done", title: "Done", limit: 5 },
];

const INITIAL_CARDS = [
  { id: "card-1", title: "Define onboarding flow", columnId: "todo" },
  { id: "card-2", title: "Create dashboard layout", columnId: "todo" },
  { id: "card-3", title: "Add notification settings", columnId: "todo" },
  { id: "card-4", title: "Implement authentication", columnId: "in-progress" },
  { id: "card-5", title: "Review API contracts", columnId: "review" },
  { id: "card-6", title: "Prepare release notes", columnId: "done" },
];

const initialState = {
  cards: INITIAL_CARDS,
  feedback: "Move a card to update the board.",
  feedbackType: "info",
};

function boardReducer(state, action) {
  switch (action.type) {
    case "MOVE_CARD": {
      const { cardId, sourceColumnId, targetColumnId } = action;

      const card = state.cards.find((item) => item.id === cardId);
      const targetColumn = COLUMNS.find(
        (column) => column.id === targetColumnId,
      );

      if (!card || !targetColumn) {
        return {
          ...state,
          feedback: "The card or destination column could not be found.",
          feedbackType: "error",
        };
      }

      // Reject stale requests if the card has already moved.
      if (card.columnId !== sourceColumnId) {
        return {
          ...state,
          feedback: "This move is stale. The card has already moved.",
          feedbackType: "error",
        };
      }

      if (card.columnId === targetColumnId) {
        return {
          ...state,
          feedback: "The card is already in that column.",
          feedbackType: "error",
        };
      }

      const destinationCount = state.cards.filter(
        (item) => item.columnId === targetColumnId,
      ).length;

      if (destinationCount >= targetColumn.limit) {
        return {
          ...state,
          feedback: `${targetColumn.title} is at its WIP limit (${targetColumn.limit}).`,
          feedbackType: "error",
        };
      }

      return {
        ...state,
        cards: state.cards.map((item) =>
          item.id === cardId
            ? { ...item, columnId: targetColumnId }
            : item,
        ),
        feedback: `"${card.title}" moved to ${targetColumn.title}.`,
        feedbackType: "success",
      };
    }

    default:
      return state;
  }
}

const styles = {
  page: {
    maxWidth: 1200,
    margin: "32px auto",
    padding: 24,
    fontFamily: "Arial, sans-serif",
    color: "#202938",
  },
  board: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))",
    gap: 16,
    alignItems: "start",
  },
  column: {
    minWidth: 0,
    padding: 14,
    borderRadius: 10,
    border: "1px solid #dce2ea",
    background: "#f7f9fc",
  },
  card: {
    background: "#fff",
    border: "1px solid #dce2ea",
    borderRadius: 8,
    padding: 12,
    marginTop: 12,
  },
  button: {
    width: "100%",
    padding: "8px 10px",
    borderRadius: 6,
    border: "1px solid #cbd5e1",
    background: "#fff",
    color: "#263449",
    cursor: "pointer",
    textAlign: "left",
    fontSize: 13,
  },
  muted: { color: "#64748b", fontSize: 13 },
};

export function App() {
  const [state, dispatch] = useReducer(boardReducer, initialState);

  return (
    <main style={styles.page}>
      <header style={{ marginBottom: 24 }}>
        <p style={{ ...styles.muted, marginBottom: 6 }}>TEAM WORKFLOW</p>
        <h1 style={{ margin: "0 0 8px" }}>Collaborative Kanban</h1>
        <p style={styles.muted}>
          Move work across columns while respecting work-in-progress limits.
        </p>
      </header>

      <p
        role="status"
        aria-live="polite"
        data-testid="move-feedback"
        style={{
          padding: 12,
          borderRadius: 8,
          background:
            state.feedbackType === "error"
              ? "#fef2f2"
              : state.feedbackType === "success"
                ? "#ecfdf3"
                : "#eff6ff",
          color:
            state.feedbackType === "error"
              ? "#b42318"
              : state.feedbackType === "success"
                ? "#18794e"
                : "#2457c5",
        }}
      >
        {state.feedback}
      </p>

      <section
        data-testid="kanban-board"
        style={styles.board}
        aria-label="Kanban board"
      >
        {COLUMNS.map((column) => {
          const columnCards = state.cards.filter(
            (card) => card.columnId === column.id,
          );

          const isAtLimit = columnCards.length >= column.limit;

          return (
            <section
              key={column.id}
              data-testid={`kanban-column-${column.id}`}
              style={{
                ...styles.column,
                borderColor: isAtLimit ? "#e4a5a5" : "#dce2ea",
              }}
              aria-label={column.title}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 8,
                }}
              >
                <h2 style={{ fontSize: 17, margin: 0 }}>{column.title}</h2>

                <span
                  style={{
                    fontSize: 13,
                    fontWeight: 700,
                    color: isAtLimit ? "#b42318" : "#475569",
                  }}
                >
                  <span data-testid={`wip-count-${column.id}`}>
                    {columnCards.length}
                  </span>
                  {" / "}
                  <span data-testid={`wip-limit-${column.id}`}>
                    {column.limit}
                  </span>
                </span>
              </div>

              {isAtLimit && (
                <p style={{ ...styles.muted, color: "#b42318" }}>
                  WIP limit reached
                </p>
              )}

              {columnCards.length === 0 && (
                <p style={styles.muted}>No cards in this column.</p>
              )}

              {columnCards.map((card) => (
                <article
                  key={card.id}
                  data-testid={`card-${card.id}`}
                  style={styles.card}
                >
                  <strong style={{ fontSize: 14 }}>{card.title}</strong>

                  <div style={{ marginTop: 12 }}>
                    <p style={{ ...styles.muted, margin: "0 0 8px" }}>
                      Move to
                    </p>

                    <div style={{ display: "grid", gap: 6 }}>
                      {COLUMNS.filter((target) => target.id !== column.id).map(
                        (target) => (
                          <button
                            key={target.id}
                            type="button"
                            data-testid={`move-card-${card.id}-to-${target.id}`}
                            style={{
                              ...styles.button,
                              opacity:
                                state.cards.filter(
                                  (item) => item.columnId === target.id,
                                ).length >= target.limit
                                  ? 0.55
                                  : 1,
                            }}
                            onClick={() =>
                              dispatch({
                                type: "MOVE_CARD",
                                cardId: card.id,
                                sourceColumnId: column.id,
                                targetColumnId: target.id,
                              })
                            }
                          >
                            {target.title}
                          </button>
                        ),
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </section>
          );
        })}
      </section>
    </main>
  );
}

