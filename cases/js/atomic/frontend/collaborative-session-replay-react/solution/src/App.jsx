import { useEffect, useMemo, useState } from "react";

const INITIAL_WORKSPACE = {
  counter: 0,
  connection: "Connected",
  note: "",
};

const styles = {
  page: {
    minHeight: "100vh",
    padding: "32px 20px",
    background: "#f3f5f9",
    color: "#172033",
    fontFamily: "Inter, system-ui, sans-serif",
  },
  container: {
    maxWidth: 1050,
    margin: "0 auto",
  },
  heading: {
    margin: "0 0 8px",
    fontSize: 28,
  },
  muted: {
    color: "#667085",
    fontSize: 14,
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
    gap: 18,
    marginTop: 22,
  },
  panel: {
    background: "#fff",
    border: "1px solid #e1e6ef",
    borderRadius: 12,
    padding: 20,
    boxShadow: "0 2px 8px rgba(16, 24, 40, 0.04)",
  },
  panelTitle: {
    margin: "0 0 16px",
    fontSize: 17,
  },
  button: {
    border: "1px solid #d0d5dd",
    borderRadius: 8,
    padding: "9px 13px",
    background: "#fff",
    color: "#344054",
    fontWeight: 600,
    cursor: "pointer",
  },
  primaryButton: {
    border: "1px solid #3448c5",
    borderRadius: 8,
    padding: "9px 13px",
    background: "#3448c5",
    color: "#fff",
    fontWeight: 600,
    cursor: "pointer",
  },
  disabledButton: {
    opacity: 0.45,
    cursor: "not-allowed",
  },
  metric: {
    fontSize: 25,
    fontWeight: 700,
    margin: "8px 0 14px",
  },
  input: {
    width: "100%",
    boxSizing: "border-box",
    border: "1px solid #d0d5dd",
    borderRadius: 8,
    padding: 10,
    font: "inherit",
    marginBottom: 10,
  },
  eventButton: {
    width: "100%",
    display: "flex",
    justifyContent: "space-between",
    gap: 12,
    padding: 12,
    border: "1px solid #e1e6ef",
    borderRadius: 8,
    background: "#fff",
    color: "#344054",
    textAlign: "left",
    cursor: "pointer",
    marginBottom: 8,
  },
  selectedEvent: {
    border: "1px solid #6678e8",
    background: "#f1f3ff",
  },
  row: {
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 9,
  },
  divider: {
    border: 0,
    borderTop: "1px solid #eaecf0",
    margin: "18px 0",
  },
  code: {
    background: "#f2f4f7",
    borderRadius: 6,
    padding: 10,
    fontSize: 12,
    overflowWrap: "anywhere",
    whiteSpace: "pre-wrap",
  },
};

function copyWorkspace(workspace) {
  return {
    counter: workspace.counter,
    connection: workspace.connection,
    note: workspace.note,
  };
}

export function App() {
  const [workspace, setWorkspace] = useState({ ...INITIAL_WORKSPACE });
  const [recording, setRecording] = useState(false);
  const [events, setEvents] = useState([]);
  const [timelinePosition, setTimelinePosition] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [noteDraft, setNoteDraft] = useState("");

  const selectedEvent = useMemo(
    () =>
      timelinePosition > 0 ? (events[timelinePosition - 1] ?? null) : null,
    [events, timelinePosition],
  );

  function recordAction(type, description, payload, nextWorkspace) {
    const before = copyWorkspace(workspace);
    const after = copyWorkspace(nextWorkspace);

    setWorkspace(after);

    if (recording) {
      const event = {
        id: `event-${events.length + 1}`,
        type,
        description,
        timestamp: events.length * 1000,
        payload,
        before,
        after,
      };

      setEvents((current) => [...current, event]);
      setTimelinePosition(events.length + 1);
    }
  }

  function incrementCounter() {
    if (isPlaying) return;

    recordAction(
      "counter.increment",
      "Incremented the counter",
      { amount: 1 },
      { ...workspace, counter: workspace.counter + 1 },
    );
  }

  function toggleConnection() {
    if (isPlaying) return;

    const nextConnection =
      workspace.connection === "Connected" ? "Disconnected" : "Connected";

    recordAction(
      "connection.toggle",
      `Changed connection to ${nextConnection}`,
      { connection: nextConnection },
      { ...workspace, connection: nextConnection },
    );
  }

  function saveNote() {
    if (isPlaying || !noteDraft.trim()) return;

    const note = noteDraft.trim();

    recordAction(
      "note.save",
      "Saved a workspace note",
      { note },
      { ...workspace, note },
    );

    setNoteDraft("");
  }

  function startRecording() {
    if (isPlaying) return;
    setRecording(true);
  }

  function stopRecording() {
    setRecording(false);
  }

  function selectTimelinePosition(value) {
    const nextPosition = Math.max(0, Math.min(Number(value), events.length));

    setIsPlaying(false);
    setTimelinePosition(nextPosition);

    if (nextPosition === 0) {
      setWorkspace({ ...INITIAL_WORKSPACE });
    } else {
      setWorkspace(copyWorkspace(events[nextPosition - 1].after));
    }
  }

  function startReplay() {
    if (events.length === 0) return;

    setRecording(false);

    if (timelinePosition >= events.length) {
      setTimelinePosition(0);
      setWorkspace({ ...INITIAL_WORKSPACE });
    }

    setIsPlaying(true);
  }

  function resetReplay() {
    setIsPlaying(false);
    setTimelinePosition(0);
    setWorkspace({ ...INITIAL_WORKSPACE });
  }

  function clearSession() {
    setIsPlaying(false);
    setRecording(false);
    setEvents([]);
    setTimelinePosition(0);
    setWorkspace({ ...INITIAL_WORKSPACE });
    setNoteDraft("");
  }

  useEffect(() => {
    if (!isPlaying || events.length === 0) return undefined;

    const timer = window.setInterval(() => {
      const nextPosition = timelinePosition + 1;
      const nextEvent = events[nextPosition - 1];

      if (!nextEvent) {
        setIsPlaying(false);
        return;
      }

      setWorkspace(copyWorkspace(nextEvent.after));
      setTimelinePosition(nextPosition);

      if (nextPosition >= events.length) {
        setIsPlaying(false);
      }
    }, 700);

    return () => window.clearInterval(timer);
  }, [isPlaying, events, timelinePosition]);

  const buttonStyle = (disabled = false) => ({
    ...styles.button,
    ...(disabled ? styles.disabledButton : {}),
  });

  return (
    <main style={styles.page}>
      <div style={styles.container}>
        <header>
          <h1 style={styles.heading}>Collaborative Session Replay</h1>
          <p style={styles.muted}>
            Record workspace activity, navigate the timeline, and inspect
            individual events.
          </p>
        </header>

        <section style={styles.panel} aria-label="Recording controls">
          <div style={styles.row}>
            <strong>Session recording</strong>
            <span
              data-testid="recording-status"
              style={{
                color: recording ? "#16834a" : "#667085",
                fontWeight: 700,
              }}
            >
              {recording ? "Recording" : "Not recording"}
            </span>
          </div>

          <div style={{ ...styles.row, marginTop: 14 }}>
            <button
              type="button"
              data-testid="start-recording"
              style={{
                ...styles.primaryButton,
                ...(recording || isPlaying ? styles.disabledButton : {}),
              }}
              disabled={recording || isPlaying}
              onClick={startRecording}
            >
              Start recording
            </button>

            <button
              type="button"
              data-testid="stop-recording"
              style={buttonStyle(!recording)}
              disabled={!recording}
              onClick={stopRecording}
            >
              Stop recording
            </button>

            <button
              type="button"
              data-testid="clear-session"
              style={buttonStyle(events.length === 0 && !recording)}
              disabled={events.length === 0 && !recording}
              onClick={clearSession}
            >
              Clear session
            </button>
          </div>

          <p style={styles.muted}>
            <span data-testid="event-count">{events.length}</span> recorded
            events
          </p>
        </section>

        <div style={styles.grid}>
          <section style={styles.panel}>
            <h2 style={styles.panelTitle}>Workspace</h2>

            <div>
              <span style={styles.muted}>Counter</span>
              <p style={styles.metric} data-testid="workspace-counter">
                {workspace.counter}
              </p>
              <button
                type="button"
                data-testid="increment-counter"
                style={buttonStyle(isPlaying)}
                disabled={isPlaying}
                onClick={incrementCounter}
              >
                Increment counter
              </button>
            </div>

            <hr style={styles.divider} />

            <div>
              <span style={styles.muted}>Connection</span>
              <p
                style={styles.metric}
                data-testid="workspace-connection"
                aria-live="polite"
              >
                {workspace.connection}
              </p>
              <button
                type="button"
                data-testid="toggle-connection"
                style={buttonStyle(isPlaying)}
                disabled={isPlaying}
                onClick={toggleConnection}
              >
                Toggle connection
              </button>
            </div>

            <hr style={styles.divider} />

            <div>
              <span style={styles.muted}>Workspace note</span>
              <p data-testid="workspace-note" style={{ margin: "8px 0 12px" }}>
                {workspace.note || "No note saved"}
              </p>
              <label htmlFor="note-input" style={styles.muted}>
                Write a note
              </label>
              <input
                id="note-input"
                data-testid="note-input"
                style={styles.input}
                value={noteDraft}
                disabled={isPlaying}
                onChange={(event) => setNoteDraft(event.target.value)}
                placeholder="Enter a workspace note"
              />
              <button
                type="button"
                data-testid="save-note"
                style={buttonStyle(isPlaying || !noteDraft.trim())}
                disabled={isPlaying || !noteDraft.trim()}
                onClick={saveNote}
              >
                Save note
              </button>
            </div>
          </section>

          <section style={styles.panel}>
            <h2 style={styles.panelTitle}>Recorded events</h2>
            <div data-testid="event-list">
              {events.length === 0 ? (
                <p style={styles.muted}>No events recorded yet.</p>
              ) : (
                events.map((event, index) => (
                  <button
                    type="button"
                    key={event.id}
                    data-testid={`event-row-${event.id}`}
                    aria-pressed={timelinePosition === index + 1}
                    style={{
                      ...styles.eventButton,
                      ...(timelinePosition === index + 1
                        ? styles.selectedEvent
                        : {}),
                    }}
                    onClick={() => selectTimelinePosition(index + 1)}
                  >
                    <span>
                      <strong>{event.description}</strong>
                      <br />
                      <small style={styles.muted}>{event.type}</small>
                    </span>
                    <small style={styles.muted}>#{index + 1}</small>
                  </button>
                ))
              )}
            </div>
          </section>
        </div>

        <section style={{ ...styles.panel, marginTop: 18 }}>
          <h2 style={styles.panelTitle}>Replay timeline</h2>

          <div style={styles.row}>
            <span style={styles.muted}>Position</span>
            <strong data-testid="timeline-position">
              {timelinePosition} / {events.length}
            </strong>
          </div>

          <input
            type="range"
            data-testid="timeline-scrubber"
            aria-label="Replay timeline"
            min="0"
            max={events.length}
            step="1"
            value={timelinePosition}
            disabled={events.length === 0}
            onChange={(event) => selectTimelinePosition(event.target.value)}
            style={{ width: "100%", margin: "18px 0" }}
          />

          <div style={styles.row}>
            <button
              type="button"
              data-testid="play-replay"
              style={{
                ...styles.primaryButton,
                ...(events.length === 0 || isPlaying
                  ? styles.disabledButton
                  : {}),
              }}
              disabled={events.length === 0 || isPlaying}
              onClick={startReplay}
            >
              Play
            </button>

            <button
              type="button"
              data-testid="pause-replay"
              style={buttonStyle(!isPlaying)}
              disabled={!isPlaying}
              onClick={() => setIsPlaying(false)}
            >
              Pause
            </button>

            <button
              type="button"
              data-testid="reset-replay"
              style={buttonStyle(events.length === 0)}
              disabled={events.length === 0}
              onClick={resetReplay}
            >
              Reset
            </button>

            <span style={styles.muted}>
              {isPlaying ? "Playing session" : "Playback paused"}
            </span>
          </div>
        </section>

        <section
          style={{ ...styles.panel, marginTop: 18 }}
          data-testid="event-inspector"
        >
          <h2 style={styles.panelTitle}>Event inspector</h2>

          {!selectedEvent ? (
            <p style={styles.muted}>
              Select an event or move the timeline to inspect recorded activity.
            </p>
          ) : (
            <div>
              <p>
                <span style={styles.muted}>Event type</span>
                <br />
                <strong data-testid="selected-event-type">
                  {selectedEvent.type}
                </strong>
              </p>

              <p>
                <span style={styles.muted}>Description</span>
                <br />
                <span data-testid="selected-event-description">
                  {selectedEvent.description}
                </span>
              </p>

              <p>
                <span style={styles.muted}>Timestamp</span>
                <br />
                <span data-testid="selected-event-timestamp">
                  {selectedEvent.timestamp}
                </span>
              </p>

              <p>
                <span style={styles.muted}>Payload</span>
              </p>
              <pre data-testid="selected-event-payload" style={styles.code}>
                {JSON.stringify(selectedEvent.payload, null, 2)}
              </pre>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
