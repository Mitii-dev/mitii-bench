import { useRef, useState } from "react";

const EVENT_TYPES = [
  "customer.created",
  "customer.updated",
  "order.created",
  "order.updated",
  "invoice.paid",
];

const INITIAL_EVENTS = [
  {
    id: "evt-1001",
    type: "customer.created",
    status: "Failed",
    attempts: 1,
    permanentFailure: false,
    message: "Temporary delivery failure",
  },
  {
    id: "evt-1002",
    type: "order.updated",
    status: "Failed",
    attempts: 3,
    permanentFailure: true,
    message: "Destination rejected the event",
  },
  {
    id: "evt-1003",
    type: "invoice.paid",
    status: "Succeeded",
    attempts: 1,
    permanentFailure: false,
    message: "Delivered successfully",
  },
];

const INITIAL_MAPPINGS = [
  { id: 1, source: "customer_id", destination: "externalCustomerId" },
  { id: 2, source: "email", destination: "contactEmail" },
  { id: 3, source: "created_at", destination: "createdAt" },
];

const styles = {
  page: {
    minHeight: "100vh",
    padding: 24,
    boxSizing: "border-box",
    background: "#f3f5f9",
    color: "#1c2738",
    fontFamily: "Arial, sans-serif",
  },
  container: { maxWidth: 1120, margin: "0 auto" },
  header: { marginBottom: 24 },
  title: { fontSize: 28, margin: "0 0 7px" },
  subtitle: { color: "#667085", margin: 0, lineHeight: 1.5 },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 460px), 1fr))",
    gap: 18,
    alignItems: "start",
  },
  card: {
    background: "#fff",
    border: "1px solid #e1e6ef",
    borderRadius: 12,
    padding: 20,
    minWidth: 0,
    boxShadow: "0 3px 12px rgba(20, 35, 60, 0.035)",
  },
  cardTitle: { fontSize: 18, margin: "0 0 5px" },
  description: {
    color: "#697586",
    fontSize: 13,
    lineHeight: 1.5,
    margin: "0 0 17px",
  },
  field: {
    display: "flex",
    flexDirection: "column",
    gap: 6,
    marginBottom: 13,
    minWidth: 0,
  },
  label: { fontSize: 13, fontWeight: 700 },
  input: {
    width: "100%",
    minWidth: 0,
    boxSizing: "border-box",
    border: "1px solid #cbd3df",
    borderRadius: 7,
    padding: "10px 11px",
    fontSize: 14,
    background: "#fff",
    color: "#1c2738",
  },
  button: {
    border: 0,
    borderRadius: 7,
    padding: "10px 13px",
    fontSize: 13,
    fontWeight: 700,
    cursor: "pointer",
  },
  primary: { background: "#3659d9", color: "#fff" },
  secondary: { background: "#edf0f6", color: "#29364a" },
  danger: { background: "#fff0ee", color: "#a52c23" },
  disabled: { opacity: 0.45, cursor: "not-allowed" },
  row: {
    display: "flex",
    gap: 9,
    alignItems: "center",
    flexWrap: "wrap",
  },
  status: {
    display: "inline-flex",
    borderRadius: 20,
    padding: "4px 9px",
    background: "#edf0f6",
    color: "#475467",
    fontSize: 11,
    fontWeight: 700,
  },
  success: { background: "#e7f6ed", color: "#167044" },
  error: { background: "#fff0ee", color: "#a52c23" },
  warning: { background: "#fff5df", color: "#8a5a00" },
  message: {
    padding: 10,
    borderRadius: 7,
    fontSize: 13,
    lineHeight: 1.5,
    marginTop: 12,
  },
  table: {
    width: "100%",
    borderCollapse: "collapse",
    fontSize: 12,
    textAlign: "left",
  },
  cell: {
    borderBottom: "1px solid #edf0f5",
    padding: "10px 7px",
    verticalAlign: "middle",
    overflowWrap: "anywhere",
  },
  tableWrap: { width: "100%", overflowX: "auto" },
  divider: { border: 0, borderTop: "1px solid #edf0f5", margin: "16px 0" },
  code: {
    display: "block",
    whiteSpace: "pre-wrap",
    overflowWrap: "anywhere",
    background: "#f4f6fa",
    borderRadius: 7,
    padding: 12,
    fontSize: 12,
    lineHeight: 1.5,
    maxHeight: 180,
    overflow: "auto",
  },
};

function validHttpUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

function normalizeUrl(value) {
  try {
    const url = new URL(value);
    return `${url.protocol}//${url.host}${url.pathname.replace(/\/+$/, "")}`;
  } catch {
    return value.trim();
  }
}

function Status({ children, kind = "neutral" }) {
  const colorStyle =
    kind === "success"
      ? styles.success
      : kind === "error"
        ? styles.error
        : kind === "warning"
          ? styles.warning
          : {};

  return <span style={{ ...styles.status, ...colorStyle }}>{children}</span>;
}

function App() {
  const [config, setConfig] = useState({
    name: "Customer Platform",
    baseUrl: "https://api.example.com",
    apiKey: "",
  });
  const [connectionStatus, setConnectionStatus] = useState("Not configured");
  const [configMessage, setConfigMessage] = useState("");
  const [showApiKey, setShowApiKey] = useState(false);

  const [method, setMethod] = useState("GET");
  const [requestPath, setRequestPath] = useState("/customers");
  const [requestBody, setRequestBody] = useState('{\n  "limit": 10\n}');
  const [requestResult, setRequestResult] = useState(null);
  const [requestError, setRequestError] = useState("");
  const [requestCount, setRequestCount] = useState(0);

  const [webhookUrl, setWebhookUrl] = useState("");
  const [selectedEventType, setSelectedEventType] = useState(EVENT_TYPES[0]);
  const [selectedWebhookEvents, setSelectedWebhookEvents] = useState([
    EVENT_TYPES[0],
  ]);
  const [webhooks, setWebhooks] = useState([]);
  const [webhookError, setWebhookError] = useState("");

  const [events, setEvents] = useState(INITIAL_EVENTS);
  const replayLocks = useRef(new Set());

  const [mappings, setMappings] = useState(INITIAL_MAPPINGS);
  const [sourceField, setSourceField] = useState("");
  const [destinationField, setDestinationField] = useState("");
  const [mappingError, setMappingError] = useState("");

  const [syncState, setSyncState] = useState("Idle");
  const [syncMessage, setSyncMessage] = useState("No synchronization has run.");
  const [lastSync, setLastSync] = useState(null);
  const syncLock = useRef(false);

  function updateConfig(field, value) {
    setConfig((current) => ({ ...current, [field]: value }));
    setConnectionStatus("Not configured");
    setConfigMessage("Configuration changed. Save and test the connection.");
  }

  function saveConfiguration() {
    if (!config.name.trim()) {
      setConnectionStatus("Error");
      setConfigMessage("Integration name is required.");
      return;
    }

    if (!validHttpUrl(config.baseUrl)) {
      setConnectionStatus("Error");
      setConfigMessage("Enter a valid HTTP or HTTPS base URL.");
      return;
    }

    if (!config.apiKey.trim()) {
      setConnectionStatus("Error");
      setConfigMessage("API key is required.");
      return;
    }

    setConnectionStatus("Not configured");
    setConfigMessage("Configuration saved. Test the connection to connect.");
  }

  function testConnection() {
    if (!config.name.trim()) {
      setConnectionStatus("Error");
      setConfigMessage("Integration name is required.");
      return;
    }

    if (!validHttpUrl(config.baseUrl)) {
      setConnectionStatus("Error");
      setConfigMessage("Enter a valid HTTP or HTTPS base URL.");
      return;
    }

    if (!config.apiKey.trim()) {
      setConnectionStatus("Error");
      setConfigMessage("API key is required.");
      return;
    }

    setConnectionStatus("Connected");
    setConfigMessage("Connection test succeeded. Credentials are valid.");
  }

  function sendRequest() {
    setRequestError("");
    setRequestResult(null);

    if (connectionStatus !== "Connected") {
      setRequestError("Connect the integration before sending a request.");
      return;
    }

    const path = requestPath.trim();

    if (
      !path.startsWith("/") ||
      path.startsWith("//") ||
      path.includes("://")
    ) {
      setRequestError("Enter a relative API path beginning with one slash.");
      return;
    }

    let parsedBody = null;

    if (["POST", "PUT"].includes(method)) {
      try {
        parsedBody = JSON.parse(requestBody);
      } catch {
        setRequestError("Request body must contain valid JSON.");
        return;
      }

      if (
        parsedBody === null ||
        typeof parsedBody !== "object" ||
        Array.isArray(parsedBody)
      ) {
        setRequestError("Request body must be a JSON object.");
        return;
      }
    }

    const nextCount = requestCount + 1;
    setRequestCount(nextCount);

    const response = {
      status: method === "DELETE" ? 204 : method === "POST" ? 201 : 200,
      statusText: "Success",
      method,
      path,
      data:
        method === "DELETE"
          ? null
          : method === "POST"
            ? { id: `created-${nextCount}`, ...parsedBody }
            : method === "PUT"
              ? { id: path.split("/").filter(Boolean).pop(), ...parsedBody }
              : {
                  data: [
                    { id: "cus-101", name: "Jordan Lee" },
                    { id: "cus-102", name: "Taylor Morgan" },
                  ],
                  total: 2,
                },
      durationMs: 24 + nextCount * 3,
    };

    setRequestResult(response);
  }

  function toggleWebhookEvent(eventType) {
    setSelectedWebhookEvents((current) =>
      current.includes(eventType)
        ? current.filter((item) => item !== eventType)
        : [...current, eventType],
    );
  }

  function subscribeWebhook() {
    setWebhookError("");

    if (!validHttpUrl(webhookUrl)) {
      setWebhookError("Enter a valid HTTP or HTTPS webhook URL.");
      return;
    }

    if (selectedWebhookEvents.length === 0) {
      setWebhookError("Select at least one event type.");
      return;
    }

    const normalized = normalizeUrl(webhookUrl);

    if (webhooks.some((webhook) => normalizeUrl(webhook.url) === normalized)) {
      setWebhookError("This webhook URL is already subscribed.");
      return;
    }

    setWebhooks((current) => [
      ...current,
      {
        id: `wh-${Date.now()}-${current.length}`,
        url: webhookUrl.trim(),
        events: [...selectedWebhookEvents],
        active: true,
      },
    ]);
    setWebhookUrl("");
    setSelectedWebhookEvents([EVENT_TYPES[0]]);
  }

  function toggleWebhook(id) {
    setWebhooks((current) =>
      current.map((webhook) =>
        webhook.id === id ? { ...webhook, active: !webhook.active } : webhook,
      ),
    );
  }

  function removeWebhook(id) {
    setWebhooks((current) => current.filter((webhook) => webhook.id !== id));
  }

  function replayEvent(eventId) {
    if (replayLocks.current.has(eventId)) return;

    const event = events.find((item) => item.id === eventId);
    if (!event || event.status !== "Failed" || event.attempts >= 3) {
      return;
    }

    replayLocks.current.add(eventId);

    setEvents((current) =>
      current.map((item) =>
        item.id === eventId
          ? {
              ...item,
              status: "Processing",
              attempts: item.attempts + 1,
              message: "Replay in progress",
            }
          : item,
      ),
    );

    const succeeds = !event.permanentFailure;

    setEvents((current) =>
      current.map((item) =>
        item.id === eventId
          ? {
              ...item,
              status: succeeds ? "Succeeded" : "Failed",
              message: succeeds
                ? "Event replay delivered successfully."
                : "Permanent delivery failure. Replay was unsuccessful.",
            }
          : item,
      ),
    );

    replayLocks.current.delete(eventId);
  }

  function addMapping() {
    setMappingError("");

    const source = sourceField.trim();
    const destination = destinationField.trim();

    if (!source || !destination) {
      setMappingError("Both source and destination fields are required.");
      return;
    }

    const duplicate = mappings.some(
      (mapping) =>
        mapping.source.toLowerCase() === source.toLowerCase() &&
        mapping.destination.toLowerCase() === destination.toLowerCase(),
    );

    if (duplicate) {
      setMappingError("This source-to-destination mapping already exists.");
      return;
    }

    setMappings((current) => [
      ...current,
      {
        id: Math.max(0, ...current.map((mapping) => mapping.id)) + 1,
        source,
        destination,
      },
    ]);
    setSourceField("");
    setDestinationField("");
  }

  function removeMapping(id) {
    setMappings((current) => current.filter((mapping) => mapping.id !== id));
  }

  function runSync() {
    if (syncLock.current || syncState === "Syncing") return;

    if (connectionStatus !== "Connected") {
      setSyncState("Failed");
      setSyncMessage(
        "Connect the integration before starting synchronization.",
      );
      return;
    }

    syncLock.current = true;
    setSyncState("Syncing");
    setSyncMessage("Synchronization is running.");

    const timestamp = new Date().toLocaleString();

    setSyncState("Success");
    setSyncMessage("Synchronization completed successfully.");
    setLastSync(timestamp);
    syncLock.current = false;
  }

  const connectionKind =
    connectionStatus === "Connected"
      ? "success"
      : connectionStatus === "Error"
        ? "error"
        : "warning";

  return (
    <main style={styles.page}>
      <div style={styles.container} data-testid="integration-console">
        <header style={styles.header}>
          <div style={styles.row}>
            <div style={{ flex: 1 }}>
              <h1 style={styles.title}>Integration Console</h1>
              <p style={styles.subtitle}>
                Configure connections, test API requests, manage webhooks,
                replay events, and monitor synchronization.
              </p>
            </div>
            <Status kind={connectionKind}>{connectionStatus}</Status>
          </div>
        </header>

        <div style={styles.grid}>
          <section style={styles.card}>
            <h2 style={styles.cardTitle}>Integration configuration</h2>
            <p style={styles.description}>
              Manage the endpoint and credentials used by this integration.
            </p>

            <div style={styles.field}>
              <label style={styles.label} htmlFor="integration-name">
                Integration name
              </label>
              <input
                id="integration-name"
                data-testid="integration-name"
                style={styles.input}
                value={config.name}
                onChange={(event) => updateConfig("name", event.target.value)}
              />
            </div>

            <div style={styles.field}>
              <label style={styles.label} htmlFor="base-url">
                Base API URL
              </label>
              <input
                id="base-url"
                data-testid="base-url"
                style={styles.input}
                value={config.baseUrl}
                onChange={(event) =>
                  updateConfig("baseUrl", event.target.value)
                }
                placeholder="https://api.example.com"
              />
            </div>

            <div style={styles.field}>
              <label style={styles.label} htmlFor="api-key">
                API key
              </label>
              <div style={styles.row}>
                <input
                  id="api-key"
                  data-testid="api-key"
                  type={showApiKey ? "text" : "password"}
                  style={{ ...styles.input, flex: 1 }}
                  value={config.apiKey}
                  onChange={(event) =>
                    updateConfig("apiKey", event.target.value)
                  }
                  placeholder="Enter API key"
                  autoComplete="off"
                />
                <button
                  type="button"
                  data-testid="toggle-api-key"
                  style={{ ...styles.button, ...styles.secondary }}
                  onClick={() => setShowApiKey((value) => !value)}
                  aria-label={showApiKey ? "Hide API key" : "Show API key"}
                >
                  {showApiKey ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            <div style={styles.row}>
              <button
                type="button"
                data-testid="save-configuration"
                style={{ ...styles.button, ...styles.secondary }}
                onClick={saveConfiguration}
              >
                Save configuration
              </button>
              <button
                type="button"
                data-testid="test-connection"
                style={{ ...styles.button, ...styles.primary }}
                onClick={testConnection}
              >
                Test connection
              </button>
            </div>

            <div data-testid="connection-status" aria-live="polite">
              <div style={{ marginBottom: 8 }}>
                <Status kind={connectionKind}>{connectionStatus}</Status>
              </div>

              <p
                style={{
                  ...styles.message,
                  background:
                    connectionStatus === "Connected"
                      ? "#e7f6ed"
                      : connectionStatus === "Error"
                        ? "#fff0ee"
                        : "#fff5df",
                  color:
                    connectionStatus === "Connected"
                      ? "#167044"
                      : connectionStatus === "Error"
                        ? "#a52c23"
                        : "#8a5a00",
                }}
              >
                {configMessage ||
                  "Configure and test the integration connection."}
              </p>
            </div>
          </section>

          <section style={styles.card} data-testid="request-tester">
            <h2 style={styles.cardTitle}>API request tester</h2>
            <p style={styles.description}>
              Send a simulated request using the configured integration.
            </p>

            <div style={styles.field}>
              <label style={styles.label} htmlFor="request-method">
                Method
              </label>
              <select
                id="request-method"
                data-testid="request-method"
                style={styles.input}
                value={method}
                onChange={(event) => setMethod(event.target.value)}
              >
                {["GET", "POST", "PUT", "DELETE"].map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </div>

            <div style={styles.field}>
              <label style={styles.label} htmlFor="request-path">
                Relative endpoint
              </label>
              <input
                id="request-path"
                data-testid="request-path"
                style={styles.input}
                value={requestPath}
                onChange={(event) => setRequestPath(event.target.value)}
                placeholder="/customers"
              />
            </div>

            {["POST", "PUT"].includes(method) && (
              <div style={styles.field}>
                <label style={styles.label} htmlFor="request-body">
                  JSON body
                </label>
                <textarea
                  id="request-body"
                  data-testid="request-body"
                  style={{
                    ...styles.input,
                    minHeight: 90,
                    fontFamily: "monospace",
                  }}
                  value={requestBody}
                  onChange={(event) => setRequestBody(event.target.value)}
                />
              </div>
            )}

            <button
              type="button"
              data-testid="send-request"
              style={{ ...styles.button, ...styles.primary }}
              onClick={sendRequest}
            >
              Send request
            </button>

            <div data-testid="request-result" aria-live="polite">
              {requestError && (
                <p style={{ ...styles.message, ...styles.error }}>
                  {requestError}
                </p>
              )}

              {requestResult && (
                <div style={{ marginTop: 15 }}>
                  <div style={styles.row}>
                    <Status kind="success">
                      {requestResult.status} {requestResult.statusText}
                    </Status>
                    <span style={{ fontSize: 12, color: "#697586" }}>
                      {requestResult.durationMs} ms
                    </span>
                  </div>
                  <pre style={styles.code}>
                    {JSON.stringify(requestResult.data, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          </section>

          <section style={styles.card} data-testid="webhook-subscriptions">
            <h2 style={styles.cardTitle}>Webhook subscriptions</h2>
            <p style={styles.description}>
              Subscribe endpoints to integration events.
            </p>

            <div style={styles.field}>
              <label style={styles.label} htmlFor="webhook-url">
                Webhook URL
              </label>
              <input
                id="webhook-url"
                data-testid="webhook-url"
                style={styles.input}
                value={webhookUrl}
                onChange={(event) => setWebhookUrl(event.target.value)}
                placeholder="https://your-app.example.com/webhooks"
              />
            </div>

            <div style={styles.field}>
              <span style={styles.label}>Event types</span>
              <div style={{ display: "grid", gap: 8 }}>
                {EVENT_TYPES.map((eventType) => (
                  <label
                    key={eventType}
                    style={{ display: "flex", gap: 8, fontSize: 13 }}
                  >
                    <input
                      type="checkbox"
                      checked={selectedWebhookEvents.includes(eventType)}
                      onChange={() => toggleWebhookEvent(eventType)}
                    />
                    {eventType}
                  </label>
                ))}
              </div>
              <select
                aria-label="Webhook event type"
                data-testid="webhook-event-type"
                style={styles.input}
                value={selectedEventType}
                onChange={(event) => {
                  setSelectedEventType(event.target.value);
                  setSelectedWebhookEvents([event.target.value]);
                }}
              >
                {EVENT_TYPES.map((eventType) => (
                  <option key={eventType} value={eventType}>
                    {eventType}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              data-testid="subscribe-webhook"
              style={{ ...styles.button, ...styles.primary }}
              onClick={subscribeWebhook}
            >
              Subscribe webhook
            </button>

            {webhookError && (
              <p style={{ ...styles.message, ...styles.error }}>
                {webhookError}
              </p>
            )}

            <hr style={styles.divider} />

            <div data-testid="webhook-list">
              {webhooks.length === 0 ? (
                <p style={styles.description}>No webhook subscriptions yet.</p>
              ) : (
                webhooks.map((webhook) => (
                  <div
                    key={webhook.id}
                    style={{
                      borderBottom: "1px solid #edf0f5",
                      padding: "10px 0",
                    }}
                  >
                    <div style={styles.row}>
                      <strong
                        style={{ fontSize: 13, overflowWrap: "anywhere" }}
                      >
                        {webhook.url}
                      </strong>
                      <Status kind={webhook.active ? "success" : "warning"}>
                        {webhook.active ? "Active" : "Inactive"}
                      </Status>
                    </div>
                    <p style={{ fontSize: 12, color: "#697586" }}>
                      {webhook.events.join(", ")}
                    </p>
                    <div style={styles.row}>
                      <button
                        type="button"
                        style={{ ...styles.button, ...styles.secondary }}
                        onClick={() => toggleWebhook(webhook.id)}
                      >
                        {webhook.active ? "Unsubscribe" : "Reactivate"}
                      </button>
                      <button
                        type="button"
                        style={{ ...styles.button, ...styles.danger }}
                        onClick={() => removeWebhook(webhook.id)}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>

          <section style={styles.card} data-testid="event-replay">
            <h2 style={styles.cardTitle}>Webhook event replay</h2>
            <p style={styles.description}>
              Inspect delivery attempts and safely replay failed events. Each
              event allows up to three attempts.
            </p>

            <div data-testid="event-list" style={styles.tableWrap}>
              <table style={styles.table}>
                <thead>
                  <tr>
                    {["Event", "Type", "Status", "Attempts", "Action"].map(
                      (heading) => (
                        <th key={heading} style={styles.cell}>
                          {heading}
                        </th>
                      ),
                    )}
                  </tr>
                </thead>
                <tbody>
                  {events.map((event) => {
                    const canReplay =
                      event.status === "Failed" && event.attempts < 3;

                    return (
                      <tr key={event.id}>
                        <td style={styles.cell}>
                          <strong>{event.id}</strong>
                          <div style={{ color: "#697586", marginTop: 4 }}>
                            {event.message}
                          </div>
                        </td>
                        <td style={styles.cell}>{event.type}</td>
                        <td style={styles.cell}>
                          <Status
                            kind={
                              event.status === "Succeeded"
                                ? "success"
                                : event.status === "Failed"
                                  ? "error"
                                  : "warning"
                            }
                          >
                            {event.status}
                          </Status>
                        </td>
                        <td style={styles.cell}>{event.attempts}/3</td>
                        <td style={styles.cell}>
                          <button
                            type="button"
                            disabled={!canReplay}
                            style={{
                              ...styles.button,
                              ...(canReplay ? styles.primary : styles.disabled),
                            }}
                            onClick={() => replayEvent(event.id)}
                            aria-label={`Replay ${event.id}`}
                          >
                            Replay
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          <section style={styles.card} data-testid="field-mapping">
            <h2 style={styles.cardTitle}>Field mapping</h2>
            <p style={styles.description}>
              Map fields from the source payload to the destination schema.
            </p>

            <div style={styles.field}>
              <label style={styles.label} htmlFor="source-field">
                Source field
              </label>
              <input
                id="source-field"
                data-testid="source-field"
                style={styles.input}
                value={sourceField}
                onChange={(event) => setSourceField(event.target.value)}
                placeholder="source_field"
              />
            </div>

            <div style={styles.field}>
              <label style={styles.label} htmlFor="destination-field">
                Destination field
              </label>
              <input
                id="destination-field"
                data-testid="destination-field"
                style={styles.input}
                value={destinationField}
                onChange={(event) => setDestinationField(event.target.value)}
                placeholder="destinationField"
              />
            </div>

            <button
              type="button"
              data-testid="add-mapping"
              style={{ ...styles.button, ...styles.primary }}
              onClick={addMapping}
            >
              Add mapping
            </button>

            {mappingError && (
              <p style={{ ...styles.message, ...styles.error }}>
                {mappingError}
              </p>
            )}

            <div
              data-testid="mapping-list"
              style={{ ...styles.tableWrap, marginTop: 15 }}
            >
              <table style={styles.table}>
                <thead>
                  <tr>
                    <th style={styles.cell}>Source</th>
                    <th style={styles.cell}>Destination</th>
                    <th style={styles.cell}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {mappings.map((mapping) => (
                    <tr key={mapping.id}>
                      <td style={styles.cell}>{mapping.source}</td>
                      <td style={styles.cell}>{mapping.destination}</td>
                      <td style={styles.cell}>
                        <button
                          type="button"
                          style={{ ...styles.button, ...styles.danger }}
                          onClick={() => removeMapping(mapping.id)}
                          aria-label={`Remove mapping ${mapping.source}`}
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))}
                  {mappings.length === 0 && (
                    <tr>
                      <td colSpan={3} style={styles.cell}>
                        No field mappings configured.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

          <section style={styles.card} data-testid="sync-status">
            <h2 style={styles.cardTitle}>Synchronization status</h2>
            <p style={styles.description}>
              Run a local synchronization and review its latest result.
            </p>

            <div style={styles.row}>
              <strong>Current status</strong>
              <Status
                kind={
                  syncState === "Success"
                    ? "success"
                    : syncState === "Failed"
                      ? "error"
                      : syncState === "Syncing"
                        ? "warning"
                        : "neutral"
                }
              >
                {syncState}
              </Status>
            </div>

            <p style={{ fontSize: 13, lineHeight: 1.5 }}>{syncMessage}</p>

            <p style={{ fontSize: 12, color: "#697586" }}>
              Last sync: {lastSync || "Never"}
            </p>

            <button
              type="button"
              data-testid="run-sync"
              disabled={syncState === "Syncing"}
              style={{
                ...styles.button,
                ...styles.primary,
                ...(syncState === "Syncing" ? styles.disabled : {}),
              }}
              onClick={runSync}
            >
              Run synchronization
            </button>
          </section>
        </div>
      </div>
    </main>
  );
}

export { App };
