import React, { useEffect, useRef, useState } from "react";

/**
 * @typedef {{
 *   "notification:created": {
 *     id: number;
 *     message: string;
 *     createdAt: string;
 *   };
 *   "theme:changed": {
 *     theme: "light" | "dark";
 *   };
 *   "task:completed": {
 *     taskId: number;
 *     title: string;
 *   };
 * }} EventPayloadMap
 */

/**
 * @typedef {{
 *   sequence: number;
 *   type: keyof EventPayloadMap;
 *   payload: EventPayloadMap[keyof EventPayloadMap];
 * }} BusEvent
 */

export const EVENT_TYPES = [
  "notification:created",
  "theme:changed",
  "task:completed",
];

const HISTORY_LIMIT = 10;

function isNonEmptyString(value) {
  return typeof value === "string" && value.trim().length > 0;
}

function validatePayload(eventName, payload) {
  if (!EVENT_TYPES.includes(eventName)) {
    throw new TypeError(`Unknown event: ${eventName}`);
  }

  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw new TypeError(`Invalid payload for ${eventName}`);
  }

  if (eventName === "notification:created") {
    const validTimestamp =
      typeof payload.createdAt === "string" &&
      payload.createdAt.trim().length > 0 &&
      Number.isFinite(Date.parse(payload.createdAt));

    if (
      !Number.isInteger(payload.id) ||
      payload.id <= 0 ||
      !isNonEmptyString(payload.message) ||
      !validTimestamp
    ) {
      throw new TypeError("Invalid notification:created payload");
    }
  }

  if (eventName === "theme:changed") {
    if (payload.theme !== "light" && payload.theme !== "dark") {
      throw new TypeError("Invalid theme:changed payload");
    }
  }

  if (eventName === "task:completed") {
    if (
      !Number.isInteger(payload.taskId) ||
      payload.taskId <= 0 ||
      !isNonEmptyString(payload.title)
    ) {
      throw new TypeError("Invalid task:completed payload");
    }
  }
}

/**
 * Creates a typed, runtime-validated event bus.
 *
 * @returns {{
 *   on: Function,
 *   once: Function,
 *   emit: Function,
 *   off: Function,
 *   getHistory: Function,
 *   clearHistory: Function
 * }}
 */
export function createEventBus() {
  const listeners = new Map(
    EVENT_TYPES.map((eventName) => [eventName, new Set()]),
  );

  let history = [];
  let nextSequence = 1;

  function assertEventName(eventName) {
    if (!EVENT_TYPES.includes(eventName)) {
      throw new TypeError(`Unknown event: ${eventName}`);
    }
  }

  function getLatestEvent(eventName) {
    for (let index = history.length - 1; index >= 0; index -= 1) {
      if (history[index].type === eventName) {
        return history[index];
      }
    }

    return null;
  }

  function on(eventName, listener, options = {}) {
    assertEventName(eventName);

    if (typeof listener !== "function") {
      throw new TypeError("Listener must be a function");
    }

    const eventListeners = listeners.get(eventName);
    eventListeners.add(listener);

    let active = true;

    const unsubscribe = () => {
      if (!active) return false;

      active = false;
      eventListeners.delete(listener);
      return true;
    };

    if (options.replay === true) {
      const latest = getLatestEvent(eventName);

      if (latest) {
        listener(latest);
      }
    }

    return unsubscribe;
  }

  function once(eventName, listener, options = {}) {
    assertEventName(eventName);

    if (typeof listener !== "function") {
      throw new TypeError("Listener must be a function");
    }

    if (options.replay === true) {
      const latest = getLatestEvent(eventName);

      if (latest) {
        listener(latest);
        return () => false;
      }
    }

    let unsubscribe = () => false;

    const wrappedListener = (event) => {
      unsubscribe();
      listener(event);
    };

    unsubscribe = on(eventName, wrappedListener);

    return unsubscribe;
  }

  function emit(eventName, payload) {
    validatePayload(eventName, payload);

    const event = {
      sequence: nextSequence,
      type: eventName,
      payload: { ...payload },
    };

    nextSequence += 1;

    history = [...history, event].slice(-HISTORY_LIMIT);

    const eventListeners = listeners.get(eventName);

    for (const listener of [...eventListeners]) {
      if (eventListeners.has(listener)) {
        listener(event);
      }
    }

    return event;
  }

  function off(eventName, listener) {
    assertEventName(eventName);
    return listeners.get(eventName).delete(listener);
  }

  function getHistory(eventName) {
    if (eventName !== undefined) {
      assertEventName(eventName);
      return history.filter((event) => event.type === eventName);
    }

    return [...history];
  }

  function clearHistory() {
    history = [];
  }

  return {
    on,
    once,
    emit,
    off,
    getHistory,
    clearHistory,
  };
}

function LiveSubscriber({ bus, replay }) {
  const [received, setReceived] = useState([]);

  useEffect(() => {
    const unsubscribers = EVENT_TYPES.map((eventName) =>
      bus.on(
        eventName,
        (event) => {
          setReceived((current) => [...current, event].slice(-10));
        },
        { replay },
      ),
    );

    return () => {
      unsubscribers.forEach((unsubscribe) => unsubscribe());
    };
  }, [bus, replay]);

  return (
    <div>
      <ul data-testid="listener-event-log" style={styles.eventList}>
        {received.length === 0 ? (
          <li>No events received yet.</li>
        ) : (
          received.map((event, index) => (
            <li key={`${event.sequence}-${index}`} style={styles.eventItem}>
              <strong>
                #{event.sequence} {event.type}
              </strong>
              <div>{JSON.stringify(event.payload)}</div>
            </li>
          ))
        )}
      </ul>
    </div>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    padding: 32,
    fontFamily: "Arial, sans-serif",
    background: "#f3f4f6",
    color: "#172033",
  },
  container: {
    maxWidth: 900,
    margin: "0 auto",
  },
  header: {
    marginBottom: 24,
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
    gap: 16,
  },
  panel: {
    padding: 18,
    background: "#ffffff",
    border: "1px solid #e5e7eb",
    borderRadius: 10,
    marginBottom: 16,
  },
  heading: {
    marginTop: 0,
    fontSize: 18,
  },
  label: {
    display: "block",
    marginBottom: 7,
    fontSize: 14,
    fontWeight: 600,
  },
  input: {
    width: "100%",
    boxSizing: "border-box",
    padding: 10,
    border: "1px solid #9ca3af",
    borderRadius: 6,
    marginBottom: 10,
  },
  select: {
    width: "100%",
    padding: 10,
    border: "1px solid #9ca3af",
    borderRadius: 6,
    background: "#ffffff",
  },
  button: {
    padding: "9px 13px",
    border: "1px solid #172033",
    borderRadius: 6,
    background: "#172033",
    color: "#ffffff",
    cursor: "pointer",
    fontSize: 14,
  },
  secondaryButton: {
    padding: "9px 13px",
    border: "1px solid #9ca3af",
    borderRadius: 6,
    background: "#ffffff",
    color: "#172033",
    cursor: "pointer",
    fontSize: 14,
  },
  checkboxRow: {
    display: "flex",
    alignItems: "center",
    gap: 8,
    margin: "12px 0",
    fontSize: 14,
  },
  eventList: {
    display: "grid",
    gap: 8,
    paddingLeft: 20,
  },
  eventItem: {
    padding: 10,
    border: "1px solid #e5e7eb",
    borderRadius: 6,
    overflowWrap: "anywhere",
    fontSize: 13,
  },
  status: {
    padding: 12,
    borderRadius: 7,
    background: "#e5e7eb",
    fontSize: 14,
  },
};

export function App() {
  const [bus] = useState(() => createEventBus());
  const [history, setHistory] = useState([]);
  const [notificationMessage, setNotificationMessage] = useState("");
  const [nextNotificationId, setNextNotificationId] = useState(1);
  const [theme, setTheme] = useState("light");
  const [replayOnConnect, setReplayOnConnect] = useState(false);
  const [replayOnce, setReplayOnce] = useState(false);
  const [connected, setConnected] = useState(false);
  const [connectedReplay, setConnectedReplay] = useState(false);
  const [onceEventType, setOnceEventType] = useState("theme:changed");
  const [onceStatus, setOnceStatus] = useState("Not armed");
  const [onceEvent, setOnceEvent] = useState(null);
  const [busStatus, setBusStatus] = useState(
    "Event bus ready. Emit an event to begin.",
  );

  const onceUnsubscribeRef = useRef(null);
  const onceEventTypeRef = useRef("theme:changed");

  useEffect(() => {
    return () => {
      onceUnsubscribeRef.current?.();
    };
  }, []);

  function refreshHistory() {
    setHistory(bus.getHistory());
  }

  function emitEvent(eventName, payload) {
    try {
      const event = bus.emit(eventName, payload);
      refreshHistory();
      setBusStatus(`Emitted ${event.type} as event #${event.sequence}.`);
      return event;
    } catch (error) {
      setBusStatus(error.message);
      return null;
    }
  }

  function emitNotification(event) {
    event.preventDefault();

    const message = notificationMessage.trim();

    if (!message) {
      setBusStatus("Enter a notification message first.");
      return;
    }

    const emitted = emitEvent("notification:created", {
      id: nextNotificationId,
      message,
      createdAt: new Date().toISOString(),
    });

    if (emitted) {
      setNextNotificationId((current) => current + 1);
      setNotificationMessage("");
    }
  }

  function toggleTheme() {
    const nextTheme = theme === "light" ? "dark" : "light";
    setTheme(nextTheme);

    emitEvent("theme:changed", {
      theme: nextTheme,
    });
  }

  function completeTask() {
    emitEvent("task:completed", {
      taskId: 42,
      title: "Prepare release",
    });
  }

  const armOnceListener = () => {
    // Remove any previously armed listener.
    onceUnsubscribeRef.current?.();
    onceUnsubscribeRef.current = null;

    const selectedEventType = onceEventTypeRef.current;

    setOnceEvent(null);
    setOnceStatus(`Listening once for ${selectedEventType}.`);

    const unsubscribe = bus.once(
      selectedEventType,
      (event) => {
        setOnceEvent(event);
        setOnceStatus("Fired once.");
        onceUnsubscribeRef.current = null;
      },
      { replay: replayOnce },
    );

    onceUnsubscribeRef.current = unsubscribe;
  };

  const pageStyle = {
    ...styles.page,
    background: theme === "dark" ? "#111827" : "#f3f4f6",
    color: theme === "dark" ? "#f9fafb" : "#172033",
  };

  const panelStyle = {
    ...styles.panel,
    background: theme === "dark" ? "#1f2937" : "#ffffff",
    borderColor: theme === "dark" ? "#374151" : "#e5e7eb",
  };

  return (
    <main style={pageStyle}>
      <div style={styles.container}>
        <header style={styles.header}>
          <h1>Workspace Event Monitor</h1>
          <p>
            Publish typed events and inspect subscriptions, replay, and event
            history.
          </p>
        </header>

        <div style={styles.grid}>
          <section style={panelStyle}>
            <h2 style={styles.heading}>Notification Composer</h2>

            <form onSubmit={emitNotification}>
              <label htmlFor="notification-message" style={styles.label}>
                Notification message
              </label>
              <input
                id="notification-message"
                data-testid="notification-input"
                value={notificationMessage}
                onChange={(event) => setNotificationMessage(event.target.value)}
                placeholder="Enter a message"
                style={styles.input}
              />
              <button
                type="submit"
                data-testid="emit-notification"
                style={styles.button}
              >
                Emit notification
              </button>
            </form>
          </section>

          <section style={panelStyle}>
            <h2 style={styles.heading}>Theme Controller</h2>
            <p>
              Current theme: <strong>{theme}</strong>
            </p>
            <button
              type="button"
              data-testid="emit-theme"
              onClick={toggleTheme}
              style={styles.button}
            >
              Switch to {theme === "light" ? "dark" : "light"}
            </button>
          </section>

          <section style={panelStyle}>
            <h2 style={styles.heading}>Task Controller</h2>
            <p>Task #42: Prepare release</p>
            <button
              type="button"
              data-testid="emit-task-completed"
              onClick={completeTask}
              style={styles.button}
            >
              Emit task completed
            </button>
          </section>
        </div>

        <section style={panelStyle}>
          <h2 style={styles.heading}>Persistent Subscriber</h2>

          <label style={styles.checkboxRow}>
            <input
              type="checkbox"
              data-testid="replay-on-connect"
              checked={replayOnConnect}
              onChange={(event) => setReplayOnConnect(event.target.checked)}
            />
            Replay latest event of each type when connecting
          </label>

          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {!connected ? (
              <button
                type="button"
                data-testid="connect-listener"
                onClick={() => {
                  setConnectedReplay(replayOnConnect);
                  setConnected(true);
                }}
                style={styles.button}
              >
                Connect listener
              </button>
            ) : (
              <button
                type="button"
                data-testid="disconnect-listener"
                onClick={() => setConnected(false)}
                style={styles.secondaryButton}
              >
                Disconnect listener
              </button>
            )}
          </div>

          <p data-testid="listener-status" role="status" aria-live="polite">
            {connected ? "Connected" : "Disconnected"}
          </p>

          {connected && <LiveSubscriber bus={bus} replay={connectedReplay} />}

          {!connected && <p>No active persistent subscription.</p>}
        </section>

        <section style={panelStyle}>
          <h2 style={styles.heading}>One-Time Subscriber</h2>

          <label htmlFor="once-event-type" style={styles.label}>
            Event type
          </label>
          <select
            id="once-event-type"
            data-testid="once-event-type"
            value={onceEventType}
            onChange={(event) => {
              const selectedType = event.target.value;
              onceEventTypeRef.current = selectedType;
              setOnceEventType(selectedType);
            }}
            style={styles.select}
          >
            {EVENT_TYPES.map((eventType) => (
              <option key={eventType} value={eventType}>
                {eventType}
              </option>
            ))}
          </select>

          <label style={styles.checkboxRow}>
            <input
              type="checkbox"
              data-testid="replay-once"
              checked={replayOnce}
              onChange={(event) => setReplayOnce(event.target.checked)}
            />
            Replay latest matching event when armed
          </label>

          <button
            type="button"
            data-testid="arm-once-listener"
            onClick={armOnceListener}
            style={styles.button}
          >
            Arm one-time listener
          </button>

          <p data-testid="once-status" role="status" aria-live="polite">
            {onceStatus}
          </p>

          <div data-testid="once-event">
            {onceEvent ? (
              <>
                <strong>
                  #{onceEvent.sequence} {onceEvent.type}
                </strong>
                <p>{JSON.stringify(onceEvent.payload)}</p>
              </>
            ) : (
              "No event received."
            )}
          </div>
        </section>

        <section style={panelStyle}>
          <h2 style={styles.heading}>Event History</h2>

          <ol data-testid="event-history" style={styles.eventList}>
            {history.length === 0 ? (
              <li>No events recorded.</li>
            ) : (
              history.map((event) => (
                <li
                  key={event.sequence}
                  data-testid={`event-history-item-${event.sequence}`}
                  style={styles.eventItem}
                >
                  <strong>
                    #{event.sequence} — {event.type}
                  </strong>
                  <div>{JSON.stringify(event.payload)}</div>
                </li>
              ))
            )}
          </ol>
        </section>

        <section
          data-testid="bus-status"
          role="status"
          aria-live="polite"
          style={styles.status}
        >
          {busStatus}
        </section>
      </div>
    </main>
  );
}
