import { useReducer, useState } from "react";

const PARTICIPANTS = [
  { id: "alice", name: "Alice", status: "Online" },
  { id: "bob", name: "Bob", status: "Online" },
];

const INITIAL_NOTES =
  "1. Review the current sprint progress.\n2. Discuss outstanding blockers.\n3. Confirm priorities for the next release.";

const INITIAL_ACTION_ITEMS = [
  {
    id: "action-1",
    title: "Finalize the sprint report",
    assignee: "Alice",
    completed: false,
  },
  {
    id: "action-2",
    title: "Review API integration",
    assignee: "Bob",
    completed: true,
  },
];

function createInitialState() {
  return {
    notes: INITIAL_NOTES,
    lastUpdatedBy: "Alice",
    actionItems: INITIAL_ACTION_ITEMS,
    revisions: [
      {
        id: 1,
        description: "Meeting workspace created",
        actor: "System",
        type: "system",
      },
    ],
    nextRevisionId: 2,
    nextActionId: 3,
    feedback: "Meeting workspace is ready.",
    feedbackType: "success",
  };
}

function addRevision(state, actor, description, type) {
  const revision = {
    id: state.nextRevisionId,
    actor,
    description,
    type,
  };

  return {
    revisions: [revision, ...state.revisions],
    nextRevisionId: state.nextRevisionId + 1,
  };
}

function meetingReducer(state, action) {
  switch (action.type) {
    case "SAVE_NOTES": {
      const notes = action.notes.trim();

      if (!notes) {
        return {
          ...state,
          feedback: "Meeting notes cannot be empty.",
          feedbackType: "error",
        };
      }

      if (notes === state.notes) {
        return {
          ...state,
          feedback: "No changes to save.",
          feedbackType: "info",
        };
      }

      const revision = addRevision(
        state,
        action.actor,
        "Updated meeting notes",
        "notes",
      );

      return {
        ...state,
        ...revision,
        notes,
        lastUpdatedBy: action.actor,
        feedback: `${action.actor} saved the meeting notes.`,
        feedbackType: "success",
      };
    }

    case "ADD_ACTION_ITEM": {
      const title = action.title.trim();

      if (!title) {
        return {
          ...state,
          feedback: "Enter an action item before adding it.",
          feedbackType: "error",
        };
      }

      const item = {
        id: `action-${state.nextActionId}`,
        title,
        assignee: action.assignee,
        completed: false,
      };

      const revision = addRevision(
        state,
        action.actor,
        `Created action item: ${title}`,
        "action",
      );

      return {
        ...state,
        ...revision,
        actionItems: [...state.actionItems, item],
        nextActionId: state.nextActionId + 1,
        feedback: `${action.actor} added an action item.`,
        feedbackType: "success",
      };
    }

    case "TOGGLE_ACTION_ITEM": {
      const item = state.actionItems.find(
        (entry) => entry.id === action.itemId,
      );

      if (!item) return state;

      const completed = !item.completed;

      const revision = addRevision(
        state,
        action.actor,
        `${completed ? "Completed" : "Reopened"} action item: ${item.title}`,
        "action",
      );

      return {
        ...state,
        ...revision,
        actionItems: state.actionItems.map((entry) =>
          entry.id === action.itemId ? { ...entry, completed } : entry,
        ),
        feedback: `${action.actor} ${completed ? "completed" : "reopened"} an action item.`,
        feedbackType: "success",
      };
    }

    case "REMOTE_EDIT": {
      const notes = action.notes.trim();

      if (!notes || notes === state.notes) {
        return {
          ...state,
          feedback: "The remote update contained no changes.",
          feedbackType: "info",
        };
      }

      const revision = addRevision(
        state,
        action.actor,
        "Updated meeting notes",
        "notes",
      );

      return {
        ...state,
        ...revision,
        notes,
        lastUpdatedBy: action.actor,
        feedback: `${action.actor} synchronized an update to meeting notes.`,
        feedbackType: "success",
      };
    }

    default:
      return state;
  }
}

export function App() {
  const [state, dispatch] = useReducer(
    meetingReducer,
    undefined,
    createInitialState,
  );

  const [activeParticipant, setActiveParticipant] = useState("Alice");
  const [notesDraft, setNotesDraft] = useState(INITIAL_NOTES);
  const [actionDraft, setActionDraft] = useState("");
  const [assignee, setAssignee] = useState("Alice");

  function saveNotes() {
    dispatch({
      type: "SAVE_NOTES",
      notes: notesDraft,
      actor: activeParticipant,
    });
  }

  function addActionItem(event) {
    event.preventDefault();

    if (!actionDraft.trim()) {
      dispatch({
        type: "ADD_ACTION_ITEM",
        title: "",
        assignee,
        actor: activeParticipant,
      });
      return;
    }

    dispatch({
      type: "ADD_ACTION_ITEM",
      title: actionDraft,
      assignee,
      actor: activeParticipant,
    });

    setActionDraft("");
  }

  function toggleActionItem(itemId) {
    dispatch({
      type: "TOGGLE_ACTION_ITEM",
      itemId,
      actor: activeParticipant,
    });
  }

  function simulateRemoteEdit() {
    const remoteParticipant = activeParticipant === "Alice" ? "Bob" : "Alice";

    const remoteNotes = `${state.notes}\n\nUpdate from ${remoteParticipant}: Follow up on the outstanding discussion points.`;

    setNotesDraft(remoteNotes);

    dispatch({
      type: "REMOTE_EDIT",
      actor: remoteParticipant,
      notes: remoteNotes,
    });
  }

  function switchParticipant(event) {
    const participant = event.target.value;
    setActiveParticipant(participant);
    setAssignee(participant);
  }

  function handleNotesChange(event) {
    setNotesDraft(event.target.value);
  }

  const completedCount = state.actionItems.filter(
    (item) => item.completed,
  ).length;

  return (
    <main data-testid="meeting-workspace" style={styles.page}>
      <header style={styles.header}>
        <div>
          <p style={styles.eyebrow}>TEAM WORKSPACE / MEETINGS</p>
          <h1 data-testid="meeting-title" style={styles.title}>
            Product Sprint Planning
          </h1>
          <p style={styles.subtitle}>Shared meeting workspace · Sprint 12</p>
        </div>

        <div style={styles.participantControl}>
          <label htmlFor="participant-select">Working as</label>
          <select
            id="participant-select"
            data-testid="participant-select"
            value={activeParticipant}
            onChange={switchParticipant}
            style={styles.select}
          >
            {PARTICIPANTS.map((participant) => (
              <option key={participant.id} value={participant.name}>
                {participant.name}
              </option>
            ))}
          </select>
          <span
            data-testid="active-participant"
            style={styles.activeParticipant}
          >
            {activeParticipant}
          </span>
        </div>
      </header>

      <section data-testid="participant-presence" style={styles.presencePanel}>
        <div>
          <strong style={styles.panelHeading}>Participants</strong>
          <span style={styles.panelHint}>Shared meeting presence</span>
        </div>

        <div style={styles.participantList}>
          {PARTICIPANTS.map((participant) => {
            const active = participant.name === activeParticipant;

            return (
              <div key={participant.id} style={styles.participant}>
                <span
                  style={{
                    ...styles.avatar,
                    background:
                      participant.name === "Alice" ? "#dbeafe" : "#fce7f3",
                    color: participant.name === "Alice" ? "#1d4ed8" : "#be185d",
                  }}
                >
                  {participant.name[0]}
                </span>
                <span style={styles.participantName}>
                  {participant.name}
                  {active ? " · You" : ""}
                </span>
                <span style={styles.onlineStatus}>
                  <span style={styles.onlineDot} />
                  {participant.status}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      <div style={styles.grid}>
        <section style={styles.panel}>
          <div style={styles.panelHeader}>
            <div>
              <h2 style={styles.sectionTitle}>Meeting notes</h2>
              <p style={styles.panelHint}>
                Shared notes visible to all participants
              </p>
            </div>
            <span style={styles.sharedBadge}>Shared</span>
          </div>

          <textarea
            data-testid="meeting-notes"
            aria-label="Meeting notes"
            value={notesDraft}
            onChange={handleNotesChange}
            rows={12}
            style={styles.notesInput}
          />

          <div style={styles.notesFooter}>
            <span data-testid="notes-last-updated" style={styles.lastUpdated}>
              Last updated by {state.lastUpdatedBy}
            </span>
            <button
              type="button"
              data-testid="save-notes"
              onClick={saveNotes}
              style={styles.primaryButton}
            >
              Save notes
            </button>
          </div>

          <button
            type="button"
            data-testid="simulate-remote-edit"
            onClick={simulateRemoteEdit}
            style={styles.secondaryButton}
          >
            Simulate remote participant edit
          </button>
        </section>

        <section style={styles.panel}>
          <div style={styles.panelHeader}>
            <div>
              <h2 style={styles.sectionTitle}>Action items</h2>
              <p style={styles.panelHint}>
                {completedCount} of {state.actionItems.length} completed
              </p>
            </div>
            <span style={styles.countBadge}>{state.actionItems.length}</span>
          </div>

          <form onSubmit={addActionItem} style={styles.actionForm}>
            <label htmlFor="action-item-input" style={styles.label}>
              New action item
            </label>
            <input
              id="action-item-input"
              data-testid="action-item-input"
              value={actionDraft}
              onChange={(event) => setActionDraft(event.target.value)}
              placeholder="Describe a task..."
              style={styles.input}
            />

            <label htmlFor="action-item-assignee" style={styles.label}>
              Assign to
            </label>
            <select
              id="action-item-assignee"
              data-testid="action-item-assignee"
              value={assignee}
              onChange={(event) => setAssignee(event.target.value)}
              style={styles.select}
            >
              <option value="Alice">Alice</option>
              <option value="Bob">Bob</option>
            </select>

            <button
              type="submit"
              data-testid="add-action-item"
              style={styles.primaryButton}
            >
              Add action item
            </button>
          </form>

          <div data-testid="action-item-list" style={styles.actionList}>
            {state.actionItems.map((item) => (
              <article
                key={item.id}
                data-testid={`action-item-${item.id}`}
                style={styles.actionItem}
              >
                <div style={styles.actionItemMain}>
                  <input
                    type="checkbox"
                    data-testid={`toggle-action-item-${item.id}`}
                    checked={item.completed}
                    onChange={() => toggleActionItem(item.id)}
                    aria-label={`Mark ${item.title} as ${item.completed ? "incomplete" : "complete"}`}
                  />
                  <div>
                    <p
                      style={{
                        ...styles.actionTitle,
                        ...(item.completed ? styles.completedTitle : {}),
                      }}
                    >
                      {item.title}
                    </p>
                    <span style={styles.assignee}>
                      Assigned to {item.assignee}
                    </span>
                  </div>
                </div>
                <span
                  style={{
                    ...styles.actionStatus,
                    ...(item.completed ? styles.completedBadge : {}),
                  }}
                >
                  {item.completed ? "Completed" : "Open"}
                </span>
              </article>
            ))}
          </div>
        </section>

        <section style={{ ...styles.panel, ...styles.historyPanel }}>
          <div style={styles.panelHeader}>
            <div>
              <h2 style={styles.sectionTitle}>Revision history</h2>
              <p style={styles.panelHint}>
                Recent changes across the workspace
              </p>
            </div>
            <span style={styles.countBadge}>{state.revisions.length}</span>
          </div>

          <div data-testid="revision-history" style={styles.revisionList}>
            {state.revisions.map((revision) => (
              <article
                key={revision.id}
                data-testid={`revision-${revision.id}`}
                style={styles.revision}
              >
                <div style={styles.revisionMarker}>
                  <span style={styles.revisionDot} />
                </div>
                <div style={styles.revisionContent}>
                  <div style={styles.revisionTop}>
                    <strong>{revision.actor}</strong>
                    <span>Revision {revision.id}</span>
                  </div>
                  <p>{revision.description}</p>
                </div>
              </article>
            ))}
          </div>
        </section>
      </div>

      <p
        data-testid="meeting-feedback"
        role="status"
        aria-live="polite"
        style={{
          ...styles.feedback,
          ...(state.feedbackType === "error" ? styles.errorFeedback : {}),
        }}
      >
        {state.feedback}
      </p>
    </main>
  );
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
    flexWrap: "wrap",
    gap: "20px",
    marginBottom: "22px",
  },
  eyebrow: {
    margin: "0 0 7px",
    color: "#64748b",
    fontSize: "11px",
    fontWeight: 700,
    letterSpacing: "1.4px",
  },
  title: { margin: 0, fontSize: "29px" },
  subtitle: { margin: "7px 0 0", color: "#64748b", fontSize: "13px" },
  participantControl: {
    display: "flex",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "9px",
    fontSize: "12px",
  },
  select: {
    padding: "9px 11px",
    border: "1px solid #cbd5e1",
    borderRadius: "7px",
    background: "white",
    color: "#172033",
  },
  activeParticipant: { color: "#64748b" },
  presencePanel: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "16px",
    padding: "15px 18px",
    marginBottom: "18px",
    border: "1px solid #e2e8f0",
    borderRadius: "11px",
    background: "white",
  },
  panelHeading: { display: "block", fontSize: "13px" },
  panelHint: {
    display: "block",
    marginTop: "5px",
    color: "#64748b",
    fontSize: "11px",
  },
  participantList: { display: "flex", flexWrap: "wrap", gap: "20px" },
  participant: { display: "flex", alignItems: "center", gap: "7px" },
  avatar: {
    display: "grid",
    placeItems: "center",
    width: "30px",
    height: "30px",
    borderRadius: "50%",
    fontSize: "12px",
    fontWeight: 700,
  },
  participantName: { fontSize: "12px", fontWeight: 600 },
  onlineStatus: {
    display: "flex",
    alignItems: "center",
    gap: "5px",
    color: "#64748b",
    fontSize: "10px",
  },
  onlineDot: {
    width: "7px",
    height: "7px",
    borderRadius: "50%",
    background: "#22c55e",
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "minmax(0, 1.2fr) minmax(300px, 0.8fr)",
    gap: "18px",
    alignItems: "start",
  },
  panel: {
    minWidth: 0,
    padding: "18px",
    border: "1px solid #e2e8f0",
    borderRadius: "11px",
    background: "white",
  },
  panelHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "12px",
    marginBottom: "17px",
  },
  sectionTitle: { margin: 0, fontSize: "16px" },
  sharedBadge: {
    padding: "5px 9px",
    borderRadius: "15px",
    background: "#dbeafe",
    color: "#1d4ed8",
    fontSize: "10px",
    fontWeight: 700,
  },
  notesInput: {
    boxSizing: "border-box",
    width: "100%",
    minHeight: "230px",
    padding: "13px",
    border: "1px solid #cbd5e1",
    borderRadius: "8px",
    resize: "vertical",
    font: "inherit",
    fontSize: "13px",
    lineHeight: 1.7,
    color: "#334155",
  },
  notesFooter: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "10px",
    flexWrap: "wrap",
    margin: "12px 0",
  },
  lastUpdated: { color: "#64748b", fontSize: "11px" },
  primaryButton: {
    padding: "9px 13px",
    border: 0,
    borderRadius: "7px",
    background: "#1d4ed8",
    color: "white",
    fontSize: "12px",
    cursor: "pointer",
  },
  secondaryButton: {
    padding: "8px 11px",
    border: "1px solid #cbd5e1",
    borderRadius: "7px",
    background: "#f8fafc",
    color: "#334155",
    fontSize: "11px",
    cursor: "pointer",
  },
  countBadge: {
    minWidth: "25px",
    padding: "5px 8px",
    borderRadius: "15px",
    background: "#f1f5f9",
    color: "#475569",
    textAlign: "center",
    fontSize: "11px",
    fontWeight: 700,
  },
  actionForm: {
    display: "flex",
    flexDirection: "column",
    gap: "8px",
    paddingBottom: "16px",
    borderBottom: "1px solid #e2e8f0",
  },
  label: { color: "#475569", fontSize: "11px", fontWeight: 600 },
  input: {
    boxSizing: "border-box",
    width: "100%",
    padding: "9px 10px",
    border: "1px solid #cbd5e1",
    borderRadius: "7px",
    font: "inherit",
    fontSize: "12px",
  },
  actionList: {
    display: "flex",
    flexDirection: "column",
    gap: "9px",
    marginTop: "15px",
  },
  actionItem: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "10px",
    padding: "11px",
    border: "1px solid #e2e8f0",
    borderRadius: "8px",
  },
  actionItemMain: {
    display: "flex",
    alignItems: "flex-start",
    gap: "9px",
    minWidth: 0,
  },
  actionTitle: { margin: 0, fontSize: "12px", fontWeight: 600 },
  completedTitle: { color: "#94a3b8", textDecoration: "line-through" },
  assignee: {
    display: "block",
    marginTop: "5px",
    color: "#64748b",
    fontSize: "10px",
  },
  actionStatus: {
    flexShrink: 0,
    padding: "5px 7px",
    borderRadius: "12px",
    background: "#ffedd5",
    color: "#9a3412",
    fontSize: "10px",
  },
  completedBadge: { background: "#dcfce7", color: "#166534" },
  historyPanel: { gridColumn: "1 / -1" },
  revisionList: {
    display: "flex",
    flexDirection: "column",
    gap: "0",
  },
  revision: { display: "flex", gap: "12px", minHeight: "58px" },
  revisionMarker: {
    display: "flex",
    justifyContent: "center",
    width: "14px",
    borderRight: "1px solid #e2e8f0",
  },
  revisionDot: {
    width: "8px",
    height: "8px",
    marginTop: "5px",
    marginRight: "-5px",
    borderRadius: "50%",
    background: "#3b82f6",
  },
  revisionContent: { flex: 1, padding: "0 0 13px 3px" },
  revisionTop: {
    display: "flex",
    justifyContent: "space-between",
    gap: "12px",
    fontSize: "11px",
  },
  revision: { display: "flex", gap: "12px", minHeight: "58px" },
  revisionContent: { flex: 1, padding: "0 0 13px 3px" },
  revisionTop: {
    display: "flex",
    justifyContent: "space-between",
    gap: "12px",
    fontSize: "11px",
  },
  feedback: {
    marginTop: "17px",
    padding: "12px 14px",
    borderRadius: "8px",
    background: "#e0f2fe",
    color: "#075985",
    fontSize: "12px",
  },
  errorFeedback: { background: "#fee2e2", color: "#991b1b" },
};
