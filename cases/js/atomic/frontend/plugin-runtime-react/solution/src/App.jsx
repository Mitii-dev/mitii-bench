import React, { useRef, useState } from "react";

const INITIAL_CAPABILITIES = {
  storage: true,
  analytics: true,
  "file-export": true,
  "calendar-sync": true,
};

const createPlugin = ({
  id,
  name,
  requiredCapabilities,
  onActivate = async () => {},
  onDeactivate = async () => {},
}) => ({
  id,
  name,
  requiredCapabilities,
  onActivate,
  onDeactivate,
});

const INITIAL_PLUGINS = [
  createPlugin({
    id: "notes-plugin",
    name: "Notes",
    requiredCapabilities: ["storage"],
  }),
  createPlugin({
    id: "analytics-plugin",
    name: "Analytics",
    requiredCapabilities: ["analytics"],
  }),
  createPlugin({
    id: "export-plugin",
    name: "Export",
    requiredCapabilities: ["file-export"],
  }),
  createPlugin({
    id: "faulty-plugin",
    name: "Faulty Plugin",
    requiredCapabilities: ["storage"],
    onActivate: async () => {
      await Promise.resolve();
      throw new Error("Faulty Plugin activation failed intentionally.");
    },
  }),
];

const CALENDAR_PLUGIN = createPlugin({
  id: "calendar-plugin",
  name: "Calendar",
  requiredCapabilities: ["calendar-sync"],
});

const CAPABILITY_LABELS = {
  storage: "Storage",
  analytics: "Analytics",
  "file-export": "File Export",
  "calendar-sync": "Calendar Sync",
};

const STATUS_LABELS = {
  registered: "Registered",
  activating: "Activating",
  active: "Active",
  deactivating: "Deactivating",
  error: "Error",
  blocked: "Blocked",
};

class PluginRegistry {
  constructor(plugins = []) {
    this.plugins = new Map();

    plugins.forEach((plugin) => this.register(plugin));
  }

  register(plugin) {
    if (!plugin || typeof plugin !== "object") {
      throw new Error("Plugin definition must be an object.");
    }

    if (typeof plugin.id !== "string" || !plugin.id.trim()) {
      throw new Error("Plugin ID must be a non-empty string.");
    }

    if (typeof plugin.name !== "string" || !plugin.name.trim()) {
      throw new Error("Plugin name must be a non-empty string.");
    }

    if (
      !Array.isArray(plugin.requiredCapabilities) ||
      !plugin.requiredCapabilities.every(
        (capability) =>
          typeof capability === "string" && capability.trim().length > 0,
      )
    ) {
      throw new Error("Plugin requiredCapabilities must be an array of names.");
    }

    if (typeof plugin.onActivate !== "function") {
      throw new Error("Plugin must provide an onActivate hook.");
    }

    if (typeof plugin.onDeactivate !== "function") {
      throw new Error("Plugin must provide an onDeactivate hook.");
    }

    if (this.plugins.has(plugin.id)) {
      throw new Error(`Plugin "${plugin.id}" is already registered.`);
    }

    this.plugins.set(plugin.id, plugin);
    return plugin;
  }

  get(id) {
    return this.plugins.get(id);
  }

  list() {
    return Array.from(this.plugins.values());
  }

  unregister(id) {
    if (!this.plugins.has(id)) {
      throw new Error(`Plugin "${id}" is not registered.`);
    }

    this.plugins.delete(id);
  }
}

function formatError(error) {
  return error instanceof Error ? error.message : String(error);
}

export function App() {
  const registryRef = useRef(null);
  const pendingRef = useRef(new Set());

  if (!registryRef.current) {
    registryRef.current = new PluginRegistry(INITIAL_PLUGINS);
  }

  const [plugins, setPlugins] = useState(() =>
    INITIAL_PLUGINS.map((plugin) => ({
      id: plugin.id,
      name: plugin.name,
      requiredCapabilities: plugin.requiredCapabilities,
      status: "registered",
      error: null,
    })),
  );

  const [capabilities, setCapabilities] = useState(INITIAL_CAPABILITIES);
  const [logs, setLogs] = useState([
    "Plugin registry initialized with 4 plugins.",
  ]);
  const [registryMessage, setRegistryMessage] = useState("");

  const addLog = (message) => {
    setLogs((current) => [message, ...current]);
  };

  const updatePlugin = (id, updates) => {
    setPlugins((current) =>
      current.map((plugin) =>
        plugin.id === id ? { ...plugin, ...updates } : plugin,
      ),
    );
  };

  const activatePlugin = async (id) => {
    if (pendingRef.current.has(id)) return;

    const plugin = registryRef.current.get(id);
    if (!plugin) return;

    const missingCapabilities = plugin.requiredCapabilities.filter(
      (capability) => !capabilities[capability],
    );

    if (missingCapabilities.length > 0) {
      const message = `Missing capabilities: ${missingCapabilities.join(", ")}`;

      updatePlugin(id, {
        status: "blocked",
        error: message,
      });

      addLog(`${plugin.name} activation blocked. ${message}`);
      return;
    }

    pendingRef.current.add(id);
    updatePlugin(id, { status: "activating", error: null });
    addLog(`${plugin.name} activation started.`);

    try {
      await plugin.onActivate({
        capabilities: { ...capabilities },
      });

      updatePlugin(id, {
        status: "active",
        error: null,
      });

      addLog(`${plugin.name} activated successfully.`);
    } catch (error) {
      const message = formatError(error);

      updatePlugin(id, {
        status: "error",
        error: message,
      });

      addLog(`${plugin.name} activation failed: ${message}`);
    } finally {
      pendingRef.current.delete(id);
    }
  };

  const deactivatePlugin = async (id) => {
    if (pendingRef.current.has(id)) return;

    const plugin = registryRef.current.get(id);
    if (!plugin) return;

    const currentPlugin = plugins.find((item) => item.id === id);
    if (!currentPlugin || currentPlugin.status !== "active") return;

    pendingRef.current.add(id);
    updatePlugin(id, { status: "deactivating", error: null });
    addLog(`${plugin.name} deactivation started.`);

    try {
      await plugin.onDeactivate({
        capabilities: { ...capabilities },
      });

      updatePlugin(id, {
        status: "registered",
        error: null,
      });

      addLog(`${plugin.name} deactivated successfully.`);
    } catch (error) {
      const message = formatError(error);

      updatePlugin(id, {
        status: "error",
        error: message,
      });

      addLog(`${plugin.name} deactivation failed: ${message}`);
    } finally {
      pendingRef.current.delete(id);
    }
  };

  const registerCalendarPlugin = () => {
    setRegistryMessage("");

    try {
      registryRef.current.register(CALENDAR_PLUGIN);

      setPlugins((current) => [
        ...current,
        {
          id: CALENDAR_PLUGIN.id,
          name: CALENDAR_PLUGIN.name,
          requiredCapabilities: CALENDAR_PLUGIN.requiredCapabilities,
          status: "registered",
          error: null,
        },
      ]);

      addLog("Calendar plugin registered.");
      setRegistryMessage("Calendar plugin registered successfully.");
    } catch (error) {
      const message = formatError(error);
      addLog(`Registration failed: ${message}`);
      setRegistryMessage(message);
    }
  };

  const unregisterPlugin = (id) => {
    if (pendingRef.current.has(id)) return;

    const currentPlugin = plugins.find((plugin) => plugin.id === id);
    if (!currentPlugin) return;

    if (currentPlugin.status === "active") {
      setRegistryMessage("Deactivate the plugin before unregistering it.");
      return;
    }

    try {
      registryRef.current.unregister(id);
      setPlugins((current) => current.filter((plugin) => plugin.id !== id));
      addLog(`${currentPlugin.name} unregistered.`);
      setRegistryMessage(`${currentPlugin.name} plugin unregistered.`);
    } catch (error) {
      const message = formatError(error);
      addLog(`Unregistration failed: ${message}`);
      setRegistryMessage(message);
    }
  };

  const toggleCapability = (capability) => {
    setCapabilities((current) => {
      const nextValue = !current[capability];

      addLog(
        `${CAPABILITY_LABELS[capability]} capability ${
          nextValue ? "granted" : "revoked"
        }.`,
      );

      return {
        ...current,
        [capability]: nextValue,
      };
    });
  };

  const styles = {
    page: {
      minHeight: "100vh",
      padding: "32px 20px",
      background: "#f4f6fa",
      color: "#172033",
      fontFamily: "Inter, system-ui, sans-serif",
    },
    container: {
      maxWidth: 1100,
      margin: "0 auto",
    },
    heading: {
      margin: "0 0 8px",
      fontSize: 30,
      fontWeight: 750,
    },
    subtitle: {
      color: "#64748b",
      margin: "0 0 28px",
    },
    panel: {
      background: "#ffffff",
      border: "1px solid #e2e8f0",
      borderRadius: 14,
      padding: 22,
      marginBottom: 20,
      boxShadow: "0 2px 8px rgba(15, 23, 42, 0.04)",
    },
    sectionTitle: {
      fontSize: 18,
      margin: "0 0 16px",
    },
    grid: {
      display: "grid",
      gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))",
      gap: 14,
    },
    pluginCard: {
      border: "1px solid #e2e8f0",
      borderRadius: 12,
      padding: 16,
      minWidth: 0,
    },
    button: {
      border: 0,
      borderRadius: 8,
      padding: "9px 13px",
      background: "#263b80",
      color: "#ffffff",
      fontWeight: 650,
      cursor: "pointer",
      margin: "8px 6px 0 0",
    },
    secondaryButton: {
      border: "1px solid #cbd5e1",
      borderRadius: 8,
      padding: "8px 12px",
      background: "#ffffff",
      color: "#334155",
      fontWeight: 600,
      cursor: "pointer",
      margin: "8px 6px 0 0",
    },
    capabilityRow: {
      display: "flex",
      flexWrap: "wrap",
      gap: 12,
    },
    capability: {
      display: "flex",
      alignItems: "center",
      gap: 8,
      padding: "10px 12px",
      border: "1px solid #e2e8f0",
      borderRadius: 9,
      background: "#f8fafc",
    },
    muted: {
      color: "#64748b",
      fontSize: 13,
    },
    log: {
      padding: "9px 0",
      borderBottom: "1px solid #edf0f5",
      fontSize: 13,
      color: "#475569",
    },
    error: {
      color: "#b42318",
      background: "#fff1f0",
      borderRadius: 7,
      padding: 9,
      fontSize: 13,
      marginTop: 10,
    },
    status: {
      display: "inline-block",
      borderRadius: 20,
      background: "#eef2ff",
      color: "#3730a3",
      padding: "4px 9px",
      fontSize: 12,
      fontWeight: 700,
    },
  };

  return (
    <main style={styles.page}>
      <div style={styles.container}>
        <header>
          <h1 style={styles.heading}>Workspace Plugin Manager</h1>
          <p style={styles.subtitle}>
            Manage runtime plugins, lifecycle operations, and capabilities.
          </p>
        </header>

        <section style={styles.panel} aria-labelledby="registry-heading">
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 12,
              flexWrap: "wrap",
            }}
          >
            <h2 id="registry-heading" style={styles.sectionTitle}>
              Plugin Registry
            </h2>
            <strong data-testid="plugin-count">
              {plugins.length} registered
            </strong>
          </div>

          <div data-testid="plugin-list" style={styles.grid}>
            {plugins.map((plugin) => {
              const isPending = pendingRef.current.has(plugin.id);
              const isActive = plugin.status === "active";

              return (
                <article
                  key={plugin.id}
                  data-testid={`plugin-card-${plugin.id}`}
                  style={styles.pluginCard}
                >
                  <h3 style={{ margin: "0 0 5px" }}>{plugin.name}</h3>
                  <p style={styles.muted}>{plugin.id}</p>

                  <p style={{ margin: "12px 0 8px" }}>
                    Status:{" "}
                    <span
                      data-testid={`plugin-status-${plugin.id}`}
                      style={styles.status}
                      aria-live="polite"
                    >
                      {STATUS_LABELS[plugin.status]}
                    </span>
                  </p>

                  <p style={styles.muted}>
                    Required:{" "}
                    {plugin.requiredCapabilities
                      .map(
                        (capability) =>
                          CAPABILITY_LABELS[capability] || capability,
                      )
                      .join(", ") || "None"}
                  </p>

                  {plugin.error && (
                    <p
                      role="alert"
                      data-testid={`plugin-error-${plugin.id}`}
                      style={styles.error}
                    >
                      {plugin.error}
                    </p>
                  )}

                  <div>
                    <button
                      type="button"
                      style={styles.button}
                      data-testid={`activate-plugin-${plugin.id}`}
                      disabled={isActive || isPending}
                      onClick={() => activatePlugin(plugin.id)}
                    >
                      Activate
                    </button>

                    <button
                      type="button"
                      style={styles.secondaryButton}
                      data-testid={`deactivate-plugin-${plugin.id}`}
                      disabled={!isActive || isPending}
                      onClick={() => deactivatePlugin(plugin.id)}
                    >
                      Deactivate
                    </button>

                    <button
                      type="button"
                      style={styles.secondaryButton}
                      data-testid={`unregister-plugin-${plugin.id}`}
                      disabled={isActive || isPending}
                      onClick={() => unregisterPlugin(plugin.id)}
                    >
                      Unregister
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          {plugins.length === 0 && <p>No plugins are currently registered.</p>}
        </section>

        <section style={styles.panel} aria-labelledby="capabilities-heading">
          <h2 id="capabilities-heading" style={styles.sectionTitle}>
            Capability Permissions
          </h2>

          <div style={styles.capabilityRow}>
            {Object.entries(CAPABILITY_LABELS).map(([id, label]) => (
              <label key={id} style={styles.capability}>
                <input
                  type="checkbox"
                  checked={Boolean(capabilities[id])}
                  data-testid={`capability-toggle-${id}`}
                  onChange={() => toggleCapability(id)}
                />
                <span>{label}</span>
                <span style={styles.muted}>
                  {capabilities[id] ? "Granted" : "Revoked"}
                </span>
              </label>
            ))}
          </div>
        </section>

        <section style={styles.panel} aria-labelledby="catalog-heading">
          <h2 id="catalog-heading" style={styles.sectionTitle}>
            Plugin Catalog
          </h2>

          <div style={styles.pluginCard}>
            <h3 style={{ margin: "0 0 5px" }}>Calendar</h3>
            <p style={styles.muted}>calendar-plugin</p>
            <p style={styles.muted}>Requires Calendar Sync capability</p>

            <button
              type="button"
              style={styles.button}
              data-testid="register-plugin-calendar-plugin"
              disabled={plugins.some(
                (plugin) => plugin.id === CALENDAR_PLUGIN.id,
              )}
              onClick={registerCalendarPlugin}
            >
              Register Calendar
            </button>
          </div>

          {registryMessage && (
            <p role="status" aria-live="polite" style={{ marginBottom: 0 }}>
              {registryMessage}
            </p>
          )}
        </section>

        <section style={styles.panel} aria-labelledby="logs-heading">
          <h2 id="logs-heading" style={styles.sectionTitle}>
            Lifecycle Event Log
          </h2>

          <ol
            data-testid="lifecycle-log"
            aria-live="polite"
            style={{ paddingLeft: 20, margin: 0 }}
          >
            {logs.map((message, index) => (
              <li key={`${index}-${message}`} style={styles.log}>
                {message}
              </li>
            ))}
          </ol>
        </section>
      </div>
    </main>
  );
}
