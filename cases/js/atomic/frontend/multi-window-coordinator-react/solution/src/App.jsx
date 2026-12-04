import React, { useEffect, useMemo, useRef, useState } from "react";

const CHANNEL_NAME = "multi-window-coordinator";
const SELECTION_KEY = "multi-window-coordinator-selection";
const PEER_STORAGE_PREFIX = "multi-window-coordinator-peer:";
const HEARTBEAT_INTERVAL = 1000;
const HEARTBEAT_TIMEOUT = 3500;

const ITEMS = [
  { id: "overview", label: "Overview" },
  { id: "projects", label: "Projects" },
  { id: "activity", label: "Activity" },
  { id: "settings", label: "Settings" },
];

function createWindowId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }

  return `window-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function readStoredSelection() {
  try {
    const stored = localStorage.getItem(SELECTION_KEY);
    if (!stored) return null;

    const parsed = JSON.parse(stored);

    if (
      !parsed ||
      !ITEMS.some((item) => item.id === parsed.value) ||
      !Number.isFinite(parsed.updatedAt) ||
      typeof parsed.source !== "string"
    ) {
      return null;
    }

    return parsed;
  } catch {
    return null;
  }
}

function isNewerSelection(next, current) {
  if (!current) return true;
  if (next.updatedAt !== current.updatedAt) {
    return next.updatedAt > current.updatedAt;
  }

  return next.source > current.source;
}

function getPeerStorageKey(id) {
  return `${PEER_STORAGE_PREFIX}${id}`;
}

function readPeerFromStorage(key) {
  try {
    const peer = JSON.parse(localStorage.getItem(key) || "null");

    if (
      !peer ||
      typeof peer.id !== "string" ||
      !Number.isFinite(peer.startedAt) ||
      !Number.isFinite(peer.lastSeen)
    ) {
      return null;
    }

    return peer;
  } catch {
    return null;
  }
}

function electCoordinator(peers) {
  return (
    [...peers.values()].sort(
      (a, b) => a.startedAt - b.startedAt || a.id.localeCompare(b.id),
    )[0]?.id ?? null
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    padding: 28,
    background: "#101827",
    color: "#e5edf7",
    fontFamily: "Inter, system-ui, sans-serif",
    boxSizing: "border-box",
  },
  container: {
    maxWidth: 900,
    margin: "0 auto",
  },
  card: {
    background: "#182438",
    border: "1px solid #2d3d54",
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
  },
  muted: {
    color: "#9eafc4",
    fontSize: 13,
  },
  selection: {
    fontSize: 28,
    fontWeight: 700,
    margin: "12px 0 18px",
  },
  buttonRow: {
    display: "flex",
    flexWrap: "wrap",
    gap: 10,
  },
  button: {
    border: "1px solid #526985",
    background: "#233750",
    color: "#e5edf7",
    borderRadius: 8,
    padding: "10px 14px",
    cursor: "pointer",
    fontSize: 14,
  },
  selectedButton: {
    background: "#245c83",
    borderColor: "#66b8ed",
  },
  peer: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
    padding: "12px 0",
    borderBottom: "1px solid #2d3d54",
    fontSize: 14,
  },
  status: {
    padding: "10px 12px",
    background: "#20364a",
    borderRadius: 8,
    color: "#b9dcf4",
    fontSize: 13,
  },
};

export function App() {
  const [windowId] = useState(createWindowId);
  const [selection, setSelection] = useState(
    () => readStoredSelection()?.value ?? "overview",
  );
  const [peers, setPeers] = useState(() => new Map());
  const [syncStatus, setSyncStatus] = useState("Starting coordinator...");
  const [lastCoordinator, setLastCoordinator] = useState(null);

  const channelRef = useRef(null);
  const selectionRef = useRef(readStoredSelection());
  const peersRef = useRef(new Map());
  const startedAtRef = useRef(Date.now());

  const coordinatorId = useMemo(() => electCoordinator(peers), [peers]);

  const isCoordinator = coordinatorId === windowId;

  useEffect(() => {
    let active = true;
    let heartbeatTimer;
    let channel = null;

    const startedAt = startedAtRef.current;

    function publish(message) {
      if (!active) return;

      try {
        channel?.postMessage(message);
      } catch {
        // The storage fallback remains available.
      }
    }

    function updatePeers(nextPeers) {
      if (!active) return;

      peersRef.current = nextPeers;
      setPeers(new Map(nextPeers));
    }

    function upsertPeer(peer) {
      if (!peer || peer.id === windowId || !active) return;

      const next = new Map(peersRef.current);
      next.set(peer.id, peer);
      updatePeers(next);
    }

    function removePeer(id) {
      if (!active || !id) return;

      const next = new Map(peersRef.current);
      next.delete(id);
      updatePeers(next);
    }

    function handleSelection(message) {
      if (
        !message ||
        message.type !== "selection" ||
        message.source === windowId ||
        !ITEMS.some((item) => item.id === message.value) ||
        !Number.isFinite(message.updatedAt)
      ) {
        return;
      }

      const next = {
        value: message.value,
        updatedAt: message.updatedAt,
        source: message.source,
      };

      if (!isNewerSelection(next, selectionRef.current)) return;

      selectionRef.current = next;
      setSelection(next.value);
      setSyncStatus("Shared selection received from another window.");
    }

    function handleMessage(event) {
      const message = event?.data;
      if (!message || typeof message !== "object") return;

      if (message.type === "heartbeat") {
        if (
          typeof message.id !== "string" ||
          !Number.isFinite(message.startedAt) ||
          !Number.isFinite(message.lastSeen)
        ) {
          return;
        }

        upsertPeer(message);
        return;
      }

      if (message.type === "goodbye" && message.id !== windowId) {
        removePeer(message.id);
        setSyncStatus("A window closed. Coordinator election updated.");
        return;
      }

      handleSelection(message);
    }

    function writeHeartbeat() {
      const now = Date.now();
      const peer = {
        id: windowId,
        startedAt,
        lastSeen: now,
      };

      const next = new Map(peersRef.current);
      next.set(windowId, peer);
      updatePeers(next);

      try {
        localStorage.setItem(getPeerStorageKey(windowId), JSON.stringify(peer));
      } catch {
        // Storage may be unavailable or full.
      }

      publish({ type: "heartbeat", ...peer });
    }

    function pruneInactivePeers() {
      const now = Date.now();
      const next = new Map(peersRef.current);

      for (const [id, peer] of next.entries()) {
        if (id !== windowId && now - peer.lastSeen > HEARTBEAT_TIMEOUT) {
          next.delete(id);

          try {
            localStorage.removeItem(getPeerStorageKey(id));
          } catch {
            // Ignore storage cleanup failures.
          }
        }
      }

      updatePeers(next);

      if (next.size !== peersRef.current.size) {
        setSyncStatus(
          "Inactive windows removed. Coordinator election updated.",
        );
      }
    }

    function handleStorage(event) {
      if (!event.key) return;

      if (event.key === SELECTION_KEY && event.newValue) {
        try {
          const message = JSON.parse(event.newValue);
          handleSelection({
            type: "selection",
            ...message,
          });
        } catch {
          // Ignore malformed storage updates.
        }
        return;
      }

      if (event.key.startsWith(PEER_STORAGE_PREFIX)) {
        const id = event.key.slice(PEER_STORAGE_PREFIX.length);

        if (!event.newValue) {
          removePeer(id);
          return;
        }

        const peer = readPeerFromStorage(event.key);
        if (peer) upsertPeer(peer);
      }
    }

    function handleBeforeUnload() {
      publish({ type: "goodbye", id: windowId });

      try {
        localStorage.removeItem(getPeerStorageKey(windowId));
      } catch {
        // Ignore storage cleanup failures.
      }
    }

    const ownPeer = {
      id: windowId,
      startedAt,
      lastSeen: Date.now(),
    };

    peersRef.current = new Map([[windowId, ownPeer]]);
    setPeers(new Map([[windowId, ownPeer]]));

    try {
      if ("BroadcastChannel" in window) {
        channel = new BroadcastChannel(CHANNEL_NAME);
        channelRef.current = channel;
        channel.addEventListener("message", handleMessage);
      }
    } catch {
      channel = null;
      channelRef.current = null;
    }

    window.addEventListener("storage", handleStorage);
    window.addEventListener("beforeunload", handleBeforeUnload);

    // Discover peers already present in local storage.
    try {
      for (let index = 0; index < localStorage.length; index += 1) {
        const key = localStorage.key(index);

        if (key?.startsWith(PEER_STORAGE_PREFIX)) {
          const peer = readPeerFromStorage(key);

          if (peer && Date.now() - peer.lastSeen <= HEARTBEAT_TIMEOUT) {
            upsertPeer(peer);
          }
        }
      }
    } catch {
      // Continue with BroadcastChannel if storage is unavailable.
    }

    writeHeartbeat();

    publish({
      type: "hello",
      id: windowId,
      startedAt,
      lastSeen: Date.now(),
    });

    heartbeatTimer = window.setInterval(() => {
      writeHeartbeat();
      pruneInactivePeers();
    }, HEARTBEAT_INTERVAL);

    // Restore a selection that may have changed before this window opened.
    const storedSelection = readStoredSelection();

    if (
      storedSelection &&
      isNewerSelection(storedSelection, selectionRef.current)
    ) {
      selectionRef.current = storedSelection;
      setSelection(storedSelection.value);
    }

    setSyncStatus(
      channel
        ? "Connected. Waiting for window heartbeats."
        : "BroadcastChannel unavailable. Using storage synchronization.",
    );

    return () => {
      active = false;
      window.clearInterval(heartbeatTimer);

      try {
        channel?.postMessage({ type: "goodbye", id: windowId });
      } catch {
        // Ignore channel shutdown errors.
      }

      channel?.removeEventListener("message", handleMessage);
      channel?.close();

      window.removeEventListener("storage", handleStorage);
      window.removeEventListener("beforeunload", handleBeforeUnload);

      try {
        localStorage.removeItem(getPeerStorageKey(windowId));
      } catch {
        // Ignore storage cleanup failures.
      }

      channelRef.current = null;
    };
  }, [windowId]);

  useEffect(() => {
    if (!lastCoordinator && coordinatorId) {
      setLastCoordinator(coordinatorId);
      return;
    }

    if (lastCoordinator && coordinatorId && lastCoordinator !== coordinatorId) {
      setSyncStatus("Coordinator changed. Remaining windows are synchronized.");
      setLastCoordinator(coordinatorId);
    }
  }, [coordinatorId, lastCoordinator]);

  function changeSelection(value) {
    if (!ITEMS.some((item) => item.id === value)) return;

    const next = {
      value,
      updatedAt: Date.now(),
      source: windowId,
    };

    selectionRef.current = next;
    setSelection(value);

    try {
      localStorage.setItem(SELECTION_KEY, JSON.stringify(next));
    } catch {
      setSyncStatus("Selection changed locally; storage persistence failed.");
    }

    try {
      channelRef.current?.postMessage({
        type: "selection",
        ...next,
      });
    } catch {
      // Storage events provide the fallback path.
    }

    setSyncStatus("Selection synchronized with other active windows.");
  }

  const sortedPeers = [...peers.values()].sort(
    (a, b) => a.startedAt - b.startedAt || a.id.localeCompare(b.id),
  );

  return (
    <main style={styles.page} data-testid="window-coordinator">
      <div style={styles.container}>
        <header style={{ marginBottom: 24 }}>
          <p style={styles.muted}>MULTI-WINDOW COORDINATION</p>
          <h1 style={{ fontSize: 30, margin: "6px 0" }}>Shared Workspace</h1>
          <p style={styles.muted}>
            State is synchronized across browser windows on this origin.
          </p>
        </header>

        <section style={styles.card}>
          <p style={styles.muted}>CURRENT WINDOW</p>
          <div
            data-testid="window-id"
            style={{ fontFamily: "monospace", overflowWrap: "anywhere" }}
          >
            {windowId}
          </div>

          <div
            data-testid="coordinator-status"
            style={{ marginTop: 16, fontSize: 14 }}
          >
            Coordinator: <strong>{coordinatorId ?? "Electing..."}</strong>
            <span
              style={{
                marginLeft: 8,
                color: isCoordinator ? "#7ee0ad" : "#9eafc4",
              }}
            >
              {isCoordinator ? "You are the coordinator" : "Follower window"}
            </span>
          </div>
        </section>

        <section style={styles.card}>
          <p style={styles.muted}>SHARED SELECTION</p>
          <div style={styles.selection} data-testid="shared-selection">
            {ITEMS.find((item) => item.id === selection)?.label ?? "Overview"}
          </div>

          <div style={styles.buttonRow}>
            {ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                data-testid={`select-${item.id}`}
                aria-pressed={selection === item.id}
                onClick={() => changeSelection(item.id)}
                style={{
                  ...styles.button,
                  ...(selection === item.id ? styles.selectedButton : {}),
                }}
              >
                {item.label}
              </button>
            ))}
          </div>
        </section>

        <section style={styles.card}>
          <h2 style={{ fontSize: 18, marginTop: 0 }}>Active windows</h2>
          <p style={styles.muted}>
            Windows send a heartbeat every second. A peer is considered inactive
            after 3.5 seconds without a heartbeat.
          </p>

          <div data-testid="active-windows">
            {sortedPeers.map((peer) => (
              <div key={peer.id} data-testid="window-peer" style={styles.peer}>
                <div>
                  <div
                    style={{
                      fontFamily: "monospace",
                      overflowWrap: "anywhere",
                    }}
                  >
                    {peer.id}
                  </div>
                  <div style={styles.muted}>
                    {peer.id === windowId ? "This window" : "Connected window"}
                  </div>
                </div>
                <span
                  style={{
                    color: peer.id === coordinatorId ? "#7ee0ad" : "#9eafc4",
                  }}
                >
                  {peer.id === coordinatorId ? "Coordinator" : "Follower"}
                </span>
              </div>
            ))}
          </div>
        </section>

        <div style={styles.status} data-testid="sync-status" role="status">
          {syncStatus}
        </div>
      </div>
    </main>
  );
}

