import { useEffect, useState } from "react";

export const PRESENCE_TTL_MS = 30_000;
const CLEANUP_INTERVAL_MS = 1_000;

const initialParticipants = [
  {
    id: "local",
    name: "You",
    connectionStatus: "connected",
    cursor: { x: 48, y: 38 },
    activeSelection: null,
    lastSeen: Date.now(),
    isLocal: true,
  },
  {
    id: "maya",
    name: "Maya Chen",
    connectionStatus: "connected",
    cursor: { x: 25, y: 30 },
    activeSelection: "api",
    lastSeen: Date.now(),
    isLocal: false,
  },
  {
    id: "noah",
    name: "Noah Williams",
    connectionStatus: "reconnecting",
    cursor: { x: 72, y: 65 },
    activeSelection: "database",
    lastSeen: Date.now(),
    isLocal: false,
  },
  {
    id: "ava",
    name: "Ava Patel",
    connectionStatus: "connected",
    cursor: { x: 85, y: 25 },
    activeSelection: "client",
    lastSeen: Date.now() - PRESENCE_TTL_MS - 1_000,
    isLocal: false,
  },
];

const nodes = [
  { id: "client", label: "Client Application", type: "Frontend" },
  { id: "api", label: "API Gateway", type: "Service" },
  { id: "database", label: "Database", type: "Storage" },
];

const statusColors = {
  connected: "#16a34a",
  reconnecting: "#d97706",
  disconnected: "#dc2626",
};

const buttonStyle = {
  border: "1px solid #cbd5e1",
  borderRadius: 8,
  padding: "9px 12px",
  background: "#ffffff",
  color: "#0f172a",
  cursor: "pointer",
  fontSize: 13,
};

function cleanupStalePresence(participants, now = Date.now()) {
  return participants.filter(
    (participant) =>
      participant.isLocal || now - participant.lastSeen <= PRESENCE_TTL_MS,
  );
}

function StatusIndicator({ status }) {
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        fontSize: 12,
        color: "#475569",
      }}
    >
      <span
        aria-hidden="true"
        style={{
          width: 8,
          height: 8,
          borderRadius: "50%",
          background: statusColors[status],
          display: "inline-block",
        }}
      />
      {status}
    </span>
  );
}

export function App() {
  const [participants, setParticipants] = useState(initialParticipants);
  const [localConnection, setLocalConnection] = useState("connected");

  useEffect(() => {
    const cleanup = () => {
      setParticipants((current) => cleanupStalePresence(current, Date.now()));
    };

    cleanup();

    const timer = window.setInterval(cleanup, CLEANUP_INTERVAL_MS);

    return () => window.clearInterval(timer);
  }, []);

  const updateLocalParticipant = (updates) => {
    setParticipants((current) =>
      current.map((participant) =>
        participant.id === "local"
          ? {
              ...participant,
              ...updates,
              lastSeen: Date.now(),
            }
          : participant,
      ),
    );
  };

  const selectNode = (nodeId) => {
    updateLocalParticipant({ activeSelection: nodeId });
  };

  const clearSelection = () => {
    updateLocalParticipant({ activeSelection: null });
  };

  const moveLocalCursor = (event) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    const width = bounds.width || 600;
    const height = bounds.height || 320;

    const x = Math.max(
      0,
      Math.min(100, ((event.clientX - bounds.left) / width) * 100),
    );
    const y = Math.max(
      0,
      Math.min(100, ((event.clientY - bounds.top) / height) * 100),
    );

    updateLocalParticipant({ cursor: { x, y } });
  };

  const cycleConnectionStatus = () => {
    const states = ["connected", "reconnecting", "disconnected"];
    const nextIndex = (states.indexOf(localConnection) + 1) % states.length;
    const nextStatus = states[nextIndex];

    setLocalConnection(nextStatus);
    updateLocalParticipant({ connectionStatus: nextStatus });
  };

  const localParticipant = participants.find(
    (participant) => participant.id === "local",
  );

  const visibleCursors = participants.filter(
    (participant) =>
      participant.cursor && participant.connectionStatus === "connected",
  );

  return (
    <main
      data-testid="presence-layer"
      style={{
        minHeight: "100vh",
        padding: 24,
        background: "#f1f5f9",
        color: "#0f172a",
        fontFamily: "Arial, sans-serif",
        boxSizing: "border-box",
      }}
    >
      <div style={{ maxWidth: 1100, margin: "0 auto" }}>
        <header
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 16,
            marginBottom: 22,
          }}
        >
          <div>
            <h1 style={{ margin: 0, fontSize: 25 }}>Collaborative Workspace</h1>
            <p style={{ margin: "7px 0 0", color: "#64748b" }}>
              Shared diagram · Live participant presence
            </p>
          </div>

          <button
            type="button"
            data-testid="connection-toggle"
            onClick={cycleConnectionStatus}
            style={{
              ...buttonStyle,
              display: "flex",
              alignItems: "center",
              gap: 9,
            }}
          >
            My connection: <strong>{localConnection}</strong>
            <span aria-hidden="true">↻</span>
          </button>
        </header>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "minmax(0, 1fr) 280px",
            gap: 18,
            alignItems: "start",
          }}
        >
          <section
            aria-label="Shared diagram workspace"
            data-testid="workspace"
            onMouseMove={moveLocalCursor}
            style={{
              position: "relative",
              minHeight: 390,
              overflow: "hidden",
              border: "1px solid #cbd5e1",
              borderRadius: 14,
              backgroundColor: "#ffffff",
              backgroundImage: "radial-gradient(#cbd5e1 1px, transparent 1px)",
              backgroundSize: "20px 20px",
              padding: 24,
              boxSizing: "border-box",
            }}
          >
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
              {nodes.map((node) => {
                const selected = localParticipant?.activeSelection === node.id;

                return (
                  <button
                    key={node.id}
                    type="button"
                    data-testid={`workspace-node-${node.id}`}
                    aria-pressed={selected}
                    onClick={() => selectNode(node.id)}
                    style={{
                      ...buttonStyle,
                      width: 150,
                      minHeight: 92,
                      textAlign: "left",
                      border: selected
                        ? "2px solid #2563eb"
                        : "1px solid #cbd5e1",
                      background: selected ? "#eff6ff" : "#ffffff",
                      zIndex: 1,
                    }}
                  >
                    <strong style={{ display: "block", marginBottom: 8 }}>
                      {node.label}
                    </strong>
                    <span style={{ color: "#64748b", fontSize: 12 }}>
                      {node.type}
                    </span>
                    {selected && (
                      <span
                        style={{
                          display: "block",
                          color: "#2563eb",
                          fontSize: 11,
                          marginTop: 7,
                        }}
                      >
                        Your selection
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {visibleCursors.map((participant) => (
              <div
                key={participant.id}
                data-testid={`cursor-${participant.id}`}
                aria-label={`${participant.name} cursor`}
                style={{
                  position: "absolute",
                  left: `${participant.cursor.x}%`,
                  top: `${participant.cursor.y}%`,
                  transform: "translate(-2px, -2px)",
                  pointerEvents: "none",
                  zIndex: 2,
                }}
              >
                <span
                  aria-hidden="true"
                  style={{
                    display: "block",
                    width: 0,
                    height: 0,
                    borderLeft: "7px solid transparent",
                    borderRight: "3px solid transparent",
                    borderTop: `13px solid ${
                      participant.id === "local" ? "#2563eb" : "#9333ea"
                    }`,
                  }}
                />
                <span
                  style={{
                    display: "block",
                    marginTop: 3,
                    padding: "3px 6px",
                    borderRadius: 4,
                    background:
                      participant.id === "local" ? "#2563eb" : "#9333ea",
                    color: "#ffffff",
                    fontSize: 10,
                    whiteSpace: "nowrap",
                  }}
                >
                  {participant.name}
                </span>
              </div>
            ))}
          </section>

          <aside
            aria-label="Workspace participants"
            data-testid="participant-list"
            style={{
              border: "1px solid #cbd5e1",
              borderRadius: 14,
              background: "#ffffff",
              padding: 16,
            }}
          >
            <h2 style={{ margin: "0 0 14px", fontSize: 17 }}>
              Participants ({participants.length})
            </h2>

            <div style={{ display: "grid", gap: 14 }}>
              {participants.map((participant) => {
                const selectedNode = nodes.find(
                  (node) => node.id === participant.activeSelection,
                );

                return (
                  <article
                    key={participant.id}
                    data-testid={`participant-${participant.id}`}
                    style={{
                      paddingBottom: 12,
                      borderBottom: "1px solid #e2e8f0",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: 8,
                      }}
                    >
                      <strong style={{ fontSize: 13 }}>
                        {participant.name}
                      </strong>
                      {participant.isLocal && (
                        <span style={{ color: "#64748b", fontSize: 11 }}>
                          You
                        </span>
                      )}
                    </div>

                    <div
                      data-testid={`connection-status-${participant.id}`}
                      style={{ marginTop: 6 }}
                    >
                      <StatusIndicator status={participant.connectionStatus} />
                    </div>

                    <div
                      data-testid={`selection-${participant.id}`}
                      style={{
                        marginTop: 6,
                        color: "#64748b",
                        fontSize: 12,
                      }}
                    >
                      {selectedNode
                        ? `Selected: ${selectedNode.label}`
                        : "No active selection"}
                    </div>
                  </article>
                );
              })}
            </div>

            <button
              type="button"
              data-testid="clear-selection"
              onClick={clearSelection}
              disabled={!localParticipant?.activeSelection}
              style={{
                ...buttonStyle,
                width: "100%",
                marginTop: 16,
                opacity: localParticipant?.activeSelection ? 1 : 0.5,
                cursor: localParticipant?.activeSelection
                  ? "pointer"
                  : "not-allowed",
              }}
            >
              Clear my selection
            </button>
          </aside>
        </div>
      </div>
    </main>
  );
}

export { cleanupStalePresence };
