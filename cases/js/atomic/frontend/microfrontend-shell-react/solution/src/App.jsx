import { useCallback, useEffect, useMemo, useRef, useState } from "react";

const styles = {
  page: {
    minHeight: "100vh",
    padding: 24,
    background: "#f3f5f9",
    color: "#1e293b",
    fontFamily: "Inter, system-ui, sans-serif",
    boxSizing: "border-box",
  },
  panel: {
    background: "#fff",
    border: "1px solid #e2e8f0",
    borderRadius: 10,
    padding: 16,
    minWidth: 0,
  },
  button: {
    border: "1px solid #cbd5e1",
    borderRadius: 6,
    padding: "8px 12px",
    background: "#fff",
    color: "#1e293b",
    cursor: "pointer",
    fontSize: 13,
  },
  primary: {
    border: "1px solid #334e80",
    borderRadius: 6,
    padding: "8px 12px",
    background: "#334e80",
    color: "#fff",
    cursor: "pointer",
    fontSize: 13,
  },
  muted: {
    color: "#64748b",
    fontSize: 13,
  },
};

const eventValidators = {
  "navigation:changed": (payload) =>
    payload !== null &&
    typeof payload === "object" &&
    typeof payload.path === "string" &&
    payload.path.startsWith("/"),

  "cart:item-added": (payload) =>
    payload !== null &&
    typeof payload === "object" &&
    typeof payload.moduleId === "string" &&
    typeof payload.itemName === "string" &&
    payload.itemName.trim().length > 0,

  "notification:show": (payload) =>
    payload !== null &&
    typeof payload === "object" &&
    ["info", "success", "error"].includes(payload.level) &&
    typeof payload.message === "string" &&
    payload.message.trim().length > 0,

  "module:lifecycle": (payload) =>
    payload !== null &&
    typeof payload === "object" &&
    typeof payload.moduleId === "string" &&
    ["mounted", "unmounted", "loaded", "failed"].includes(payload.action),
};

function OverviewModule({ onEmit }) {
  return (
    <div>
      <p>Welcome to the Overview module.</p>
      <button
        style={styles.button}
        onClick={() =>
          onEmit("notification:show", {
            level: "success",
            message: "Overview module is working.",
          })
        }
      >
        Send notification
      </button>
    </div>
  );
}

function OrdersModule({ onEmit }) {
  return (
    <div>
      <p>Manage orders and add items to the shared cart.</p>
      <button
        style={styles.primary}
        onClick={() =>
          onEmit("cart:item-added", {
            moduleId: "orders",
            itemName: "Sample order item",
          })
        }
      >
        Add sample item
      </button>
    </div>
  );
}

function InventoryModule({ onEmit }) {
  return (
    <div>
      <p>Inventory module is connected to the host event bus.</p>
      <button
        style={styles.button}
        onClick={() =>
          onEmit("notification:show", {
            level: "info",
            message: "Inventory update requested.",
          })
        }
      >
        Request inventory update
      </button>
    </div>
  );
}

function ReportsModule({ onEmit }) {
  return (
    <div>
      <p>Reports module loaded successfully.</p>
      <button
        style={styles.button}
        onClick={() =>
          onEmit("notification:show", {
            level: "success",
            message: "Reports module is ready.",
          })
        }
      >
        Confirm reports ready
      </button>
    </div>
  );
}

const moduleRegistry = [
  {
    id: "overview",
    name: "Overview",
    description: "Application overview and notifications.",
    load: async () => ({ Component: OverviewModule }),
  },
  {
    id: "orders",
    name: "Orders",
    description: "Order management and shared cart events.",
    load: async () => ({ Component: OrdersModule }),
  },
  {
    id: "inventory",
    name: "Inventory",
    description: "Inventory management module.",
    load: async () => ({ Component: InventoryModule }),
  },
  {
    id: "reports",
    name: "Reports",
    description: "Reporting module with retryable loading.",
    load: async (attempt) => {
      if (attempt === 1) {
        throw new Error("Reports module could not be loaded. Please retry.");
      }

      return { Component: ReportsModule };
    },
  },
];

function createEventBus(listenersRef) {
  return {
    subscribe(type, listener) {
      if (!eventValidators[type]) {
        throw new Error(`Unknown event type: ${type}`);
      }

      let listeners = listenersRef.current.get(type);

      if (!listeners) {
        listeners = new Set();
        listenersRef.current.set(type, listeners);
      }

      listeners.add(listener);

      return () => {
        listeners.delete(listener);

        if (listeners.size === 0) {
          listenersRef.current.delete(type);
        }
      };
    },

    emit(type, payload) {
      const validate = eventValidators[type];

      if (!validate || !validate(payload)) {
        return false;
      }

      const listeners = listenersRef.current.get(type);

      if (listeners) {
        [...listeners].forEach((listener) => listener(payload));
      }

      return true;
    },

    count() {
      let total = 0;

      listenersRef.current.forEach((listeners) => {
        total += listeners.size;
      });

      return total;
    },
  };
}

function ModuleFrame({
  definition,
  Component,
  eventBus,
  currentPath,
  onEmit,
  onLifecycle,
  onSubscriptionChange,
  onUnmount,
}) {
  const [modulePath, setModulePath] = useState(currentPath);

  useEffect(() => {
    const unsubscribe = eventBus.subscribe("navigation:changed", ({ path }) =>
      setModulePath(path),
    );

    onSubscriptionChange();
    onLifecycle(definition.id, "mounted");

    return () => {
      unsubscribe();
      onSubscriptionChange();
      onLifecycle(definition.id, "unmounted");
    };
  }, [definition.id, eventBus, onLifecycle, onSubscriptionChange]);

  return (
    <section
      data-testid={`module-${definition.id}`}
      style={{
        ...styles.panel,
        display: "grid",
        gap: 12,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
          flexWrap: "wrap",
        }}
      >
        <div>
          <h3 style={{ margin: 0 }}>{definition.name}</h3>
          <span style={styles.muted}>Active route: {modulePath}</span>
        </div>

        <button style={styles.button} onClick={() => onUnmount(definition.id)}>
          Unmount {definition.name}
        </button>
      </div>

      <Component onEmit={onEmit} />
    </section>
  );
}

export function App() {
  const [moduleStates, setModuleStates] = useState({});
  const [currentPath, setCurrentPath] = useState("/");
  const [eventLog, setEventLog] = useState([]);
  const [eventError, setEventError] = useState("");
  const [notification, setNotification] = useState(null);
  const [lifecycleLog, setLifecycleLog] = useState([]);
  const [activeSubscriptions, setActiveSubscriptions] = useState(0);

  const listenersRef = useRef(new Map());
  const attemptsRef = useRef({});
  const requestTokensRef = useRef(new Map());
  const eventSequenceRef = useRef(0);

  const eventBus = useMemo(() => createEventBus(listenersRef), []);

  const dispatchEvent = useCallback(
    (type, payload) => {
      const validate = eventValidators[type];

      if (!validate || !validate(payload)) {
        setEventError(`Rejected invalid event: ${type}`);
        return false;
      }

      setEventError("");
      eventBus.emit(type, payload);

      const eventId = ++eventSequenceRef.current;

      setEventLog((current) =>
        [
          {
            id: eventId,
            type,
            payload,
          },
          ...current,
        ].slice(0, 8),
      );

      if (type === "notification:show") {
        setNotification(payload);
      }

      return true;
    },
    [eventBus],
  );

  const updateSubscriptionCount = useCallback(() => {
    setActiveSubscriptions(eventBus.count());
  }, [eventBus]);

  const recordLifecycle = useCallback(
    (moduleId, action) => {
      setLifecycleLog((current) =>
        [`${moduleId}: ${action}`, ...current].slice(0, 10),
      );

      dispatchEvent("module:lifecycle", {
        moduleId,
        action,
      });
    },
    [dispatchEvent],
  );

  const navigate = useCallback(
    (path) => {
      setCurrentPath(path);
      dispatchEvent("navigation:changed", { path });
    },
    [dispatchEvent],
  );

  const mountModule = useCallback(
    async (moduleId) => {
      const definition = moduleRegistry.find(
        (module) => module.id === moduleId,
      );

      if (!definition) return;

      const existing = moduleStates[moduleId];

      if (existing?.status === "loading" || existing?.status === "mounted") {
        return;
      }

      const attempt = (attemptsRef.current[moduleId] || 0) + 1;
      attemptsRef.current[moduleId] = attempt;

      const requestToken = Symbol(moduleId);
      requestTokensRef.current.set(moduleId, requestToken);

      setModuleStates((current) => ({
        ...current,
        [moduleId]: { status: "loading" },
      }));

      try {
        const loadedModule = await definition.load(attempt);

        if (requestTokensRef.current.get(moduleId) !== requestToken) {
          return;
        }

        requestTokensRef.current.delete(moduleId);

        setModuleStates((current) => ({
          ...current,
          [moduleId]: {
            status: "mounted",
            Component: loadedModule.Component,
          },
        }));

        recordLifecycle(moduleId, "loaded");
      } catch (error) {
        if (requestTokensRef.current.get(moduleId) !== requestToken) {
          return;
        }

        requestTokensRef.current.delete(moduleId);

        setModuleStates((current) => ({
          ...current,
          [moduleId]: {
            status: "error",
            error:
              error instanceof Error ? error.message : "Module loading failed.",
          },
        }));

        recordLifecycle(moduleId, "failed");
      }
    },
    [moduleStates, recordLifecycle],
  );

  const unmountModule = useCallback((moduleId) => {
    requestTokensRef.current.delete(moduleId);

    setModuleStates((current) => {
      const next = { ...current };
      delete next[moduleId];
      return next;
    });
  }, []);

  const sendInvalidEvent = () => {
    dispatchEvent("navigation:changed", {
      path: 42,
    });
  };

  return (
    <main data-testid="microfrontend-shell" style={styles.page}>
      <header
        style={{
          maxWidth: 1200,
          margin: "0 auto 20px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 12,
        }}
      >
        <div>
          <div
            style={{
              color: "#64748b",
              fontSize: 12,
              fontWeight: 700,
              letterSpacing: 1,
            }}
          >
            PLATFORM / HOST APPLICATION
          </div>
          <h1 style={{ margin: "5px 0" }}>Microfrontend Shell</h1>
          <p style={{ ...styles.muted, margin: 0 }}>
            Independent modules, shared events, coordinated navigation.
          </p>
        </div>

        <div style={styles.panel}>
          <strong>{activeSubscriptions}</strong>
          <span style={styles.muted}> active subscriptions</span>
        </div>
      </header>

      <div
        style={{
          maxWidth: 1200,
          margin: "0 auto",
          display: "grid",
          gap: 16,
        }}
      >
        <section data-testid="shared-navigation" style={styles.panel}>
          <h2 style={{ marginTop: 0, fontSize: 17 }}>Shared navigation</h2>

          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {[
              { label: "Home", path: "/" },
              { label: "Orders", path: "/orders" },
              { label: "Inventory", path: "/inventory" },
            ].map((item) => (
              <button
                key={item.path}
                type="button"
                style={
                  currentPath === item.path ? styles.primary : styles.button
                }
                aria-current={currentPath === item.path ? "page" : undefined}
                onClick={() => navigate(item.path)}
              >
                {item.label}
              </button>
            ))}
          </div>

          <p style={styles.muted}>
            Current host route: <strong>{currentPath}</strong>
          </p>
        </section>

        <section data-testid="module-registry" style={styles.panel}>
          <h2 style={{ marginTop: 0, fontSize: 17 }}>Module registry</h2>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
              gap: 10,
            }}
          >
            {moduleRegistry.map((definition) => {
              const state = moduleStates[definition.id];
              const status = state?.status || "not mounted";

              return (
                <div
                  key={definition.id}
                  style={{
                    border: "1px solid #e2e8f0",
                    borderRadius: 8,
                    padding: 12,
                  }}
                >
                  <strong>{definition.name}</strong>
                  <p style={styles.muted}>{definition.description}</p>
                  <p style={{ fontSize: 12 }}>
                    Status: <strong>{status}</strong>
                  </p>

                  {state?.status === "loading" ? (
                    <span style={styles.muted}>Loading module…</span>
                  ) : state?.status === "error" ? (
                    <button
                      type="button"
                      style={styles.primary}
                      onClick={() => mountModule(definition.id)}
                    >
                      Retry {definition.name}
                    </button>
                  ) : state?.status === "mounted" ? (
                    <button
                      type="button"
                      style={styles.button}
                      onClick={() => unmountModule(definition.id)}
                    >
                      Unmount {definition.name}
                    </button>
                  ) : (
                    <button
                      type="button"
                      style={styles.primary}
                      onClick={() => mountModule(definition.id)}
                    >
                      Mount {definition.name}
                    </button>
                  )}

                  {state?.status === "error" && (
                    <p
                      data-testid="module-error"
                      role="alert"
                      style={{
                        color: "#b91c1c",
                        fontSize: 12,
                      }}
                    >
                      {state.error}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        <section
          data-testid="module-slot"
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
            gap: 12,
            alignItems: "start",
          }}
        >
          {moduleRegistry.map((definition) => {
            const state = moduleStates[definition.id];

            if (state?.status !== "mounted") {
              return null;
            }

            return (
              <ModuleFrame
                key={definition.id}
                definition={definition}
                Component={state.Component}
                eventBus={eventBus}
                currentPath={currentPath}
                onEmit={dispatchEvent}
                onLifecycle={recordLifecycle}
                onSubscriptionChange={updateSubscriptionCount}
                onUnmount={unmountModule}
              />
            );
          })}

          {Object.values(moduleStates).every(
            (state) => state.status !== "mounted",
          ) && (
            <div
              style={{
                ...styles.panel,
                gridColumn: "1 / -1",
                color: "#64748b",
              }}
            >
              No modules are mounted. Select a module from the registry.
            </div>
          )}
        </section>

        <section data-testid="event-console" style={styles.panel}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 10,
            }}
          >
            <h2 style={{ margin: 0, fontSize: 17 }}>Shared event console</h2>

            <button
              type="button"
              style={styles.button}
              onClick={sendInvalidEvent}
            >
              Test invalid event
            </button>
          </div>

          {eventError && (
            <p role="alert" style={{ color: "#b91c1c" }}>
              {eventError}
            </p>
          )}

          {notification && (
            <p
              role="status"
              style={{
                padding: 10,
                borderRadius: 6,
                background: "#eff6ff",
                color: "#1d4ed8",
              }}
            >
              {notification.level.toUpperCase()}: {notification.message}
            </p>
          )}

          <div style={{ display: "grid", gap: 8, marginTop: 12 }}>
            {eventLog.length === 0 ? (
              <p style={styles.muted}>No events received yet.</p>
            ) : (
              eventLog.map((event) => (
                <div
                  key={event.id}
                  style={{
                    borderTop: "1px solid #e2e8f0",
                    paddingTop: 8,
                    fontSize: 13,
                  }}
                >
                  <strong>{event.type}</strong>
                  <pre
                    style={{
                      whiteSpace: "pre-wrap",
                      overflowWrap: "anywhere",
                      color: "#64748b",
                      fontSize: 12,
                    }}
                  >
                    {JSON.stringify(event.payload)}
                  </pre>
                </div>
              ))
            )}
          </div>
        </section>

        <section data-testid="lifecycle-log" style={styles.panel}>
          <h2 style={{ marginTop: 0, fontSize: 17 }}>Module lifecycle</h2>

          {lifecycleLog.length === 0 ? (
            <p style={styles.muted}>No lifecycle events recorded.</p>
          ) : (
            <ul style={{ marginBottom: 0, paddingLeft: 20 }}>
              {lifecycleLog.map((entry, index) => (
                <li key={`${entry}-${index}`} style={{ fontSize: 13 }}>
                  {entry}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}
