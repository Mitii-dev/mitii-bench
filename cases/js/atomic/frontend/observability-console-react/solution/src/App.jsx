import React, { useMemo, useState } from "react";

const initialLogs = [
  {
    id: "LOG-901",
    timestamp: "2026-12-02 14:32:08",
    severity: "ERROR",
    service: "checkout-api",
    message: "Payment provider request timed out",
    traceId: "trc-a81f",
    metadata: { provider: "payments", timeoutMs: 5000, retryable: true },
  },
  {
    id: "LOG-902",
    timestamp: "2026-12-02 14:31:54",
    severity: "WARN",
    service: "checkout-api",
    message: "Retrying payment authorization",
    traceId: "trc-a81f",
    metadata: { attempt: 2, maxAttempts: 3 },
  },
  {
    id: "LOG-903",
    timestamp: "2026-12-02 14:31:41",
    severity: "INFO",
    service: "orders-api",
    message: "Order validation completed",
    traceId: "trc-b207",
    metadata: { orderId: "ORD-4812", items: 3 },
  },
  {
    id: "LOG-904",
    timestamp: "2026-12-02 14:30:12",
    severity: "DEBUG",
    service: "catalog-api",
    message: "Cache lookup completed",
    traceId: "trc-c330",
    metadata: { cache: "product-catalog", hit: true },
  },
  {
    id: "LOG-905",
    timestamp: "2026-12-02 14:29:58",
    severity: "ERROR",
    service: "orders-api",
    message: "Database connection pool exhausted",
    traceId: "trc-d412",
    metadata: { poolSize: 20, waiting: 14 },
  },
  {
    id: "LOG-906",
    timestamp: "2026-12-02 14:28:33",
    severity: "INFO",
    service: "identity-api",
    message: "User session validated",
    traceId: "trc-e519",
    metadata: { sessionType: "access-token" },
  },
];

const traces = [
  {
    id: "trc-a81f",
    operation: "POST /api/checkout",
    service: "checkout-api",
    duration: 520,
    status: "Error",
    spans: [
      {
        id: "sp-1",
        name: "HTTP POST /checkout",
        service: "gateway",
        start: 0,
        duration: 520,
      },
      {
        id: "sp-2",
        name: "Validate cart",
        service: "checkout-api",
        start: 18,
        duration: 72,
      },
      {
        id: "sp-3",
        name: "Load customer",
        service: "identity-api",
        start: 100,
        duration: 95,
      },
      {
        id: "sp-4",
        name: "Create order",
        service: "orders-api",
        start: 205,
        duration: 115,
      },
      {
        id: "sp-5",
        name: "Authorize payment",
        service: "payments-api",
        start: 330,
        duration: 180,
      },
    ],
  },
  {
    id: "trc-b207",
    operation: "POST /api/orders",
    service: "orders-api",
    duration: 245,
    status: "Success",
    spans: [
      {
        id: "sp-6",
        name: "HTTP POST /orders",
        service: "gateway",
        start: 0,
        duration: 245,
      },
      {
        id: "sp-7",
        name: "Validate order",
        service: "orders-api",
        start: 15,
        duration: 60,
      },
      {
        id: "sp-8",
        name: "Reserve inventory",
        service: "inventory-api",
        start: 82,
        duration: 105,
      },
      {
        id: "sp-9",
        name: "Persist order",
        service: "orders-api",
        start: 194,
        duration: 42,
      },
    ],
  },
  {
    id: "trc-c330",
    operation: "GET /api/products",
    service: "catalog-api",
    duration: 86,
    status: "Success",
    spans: [
      {
        id: "sp-10",
        name: "HTTP GET /products",
        service: "gateway",
        start: 0,
        duration: 86,
      },
      {
        id: "sp-11",
        name: "Read product cache",
        service: "catalog-api",
        start: 10,
        duration: 18,
      },
      {
        id: "sp-12",
        name: "Serialize response",
        service: "catalog-api",
        start: 35,
        duration: 32,
      },
    ],
  },
];

const metricSeries = {
  throughput: {
    label: "Request throughput",
    value: "1,284",
    unit: "req/min",
    change: "+8.4%",
    points: [34, 42, 38, 55, 48, 63, 58, 72, 68, 82, 76, 90],
  },
  errors: {
    label: "Error rate",
    value: "2.4",
    unit: "%",
    change: "+0.6%",
    points: [18, 22, 19, 28, 24, 35, 31, 42, 38, 48, 54, 62],
  },
  latency: {
    label: "P95 latency",
    value: "284",
    unit: "ms",
    change: "-12 ms",
    points: [72, 68, 74, 62, 65, 58, 54, 60, 49, 52, 46, 43],
  },
};

const initialLongTasks = [
  { id: "lt-1", duration: 82, source: "checkout-page", time: "14:31:12" },
  { id: "lt-2", duration: 46, source: "dashboard", time: "14:29:08" },
];

const initialLayoutShifts = [
  { id: "ls-1", value: 0.16, source: "checkout-page", time: "14:30:44" },
  { id: "ls-2", value: 0.04, source: "product-page", time: "14:28:20" },
];

const initialAlerts = [
  {
    id: "ALT-301",
    title: "Payment provider error rate elevated",
    service: "payments-api",
    severity: "Critical",
    time: "14:32:08",
    status: "Firing",
  },
  {
    id: "ALT-302",
    title: "P95 latency above threshold",
    service: "checkout-api",
    severity: "Warning",
    time: "14:28:42",
    status: "Acknowledged",
  },
  {
    id: "ALT-303",
    title: "Database connection pool pressure",
    service: "orders-api",
    severity: "Warning",
    time: "14:21:16",
    status: "Firing",
  },
];

const initialTimeline = [
  {
    id: "tl-1",
    time: "14:18:04",
    type: "alert",
    text: "Critical payment error-rate alert triggered.",
  },
  {
    id: "tl-2",
    time: "14:20:11",
    type: "status",
    text: "Incident created and assigned to Platform Operations.",
  },
  {
    id: "tl-3",
    time: "14:24:36",
    type: "note",
    text: "Initial investigation points to payment provider timeouts.",
  },
];

const colors = {
  ink: "#17243a",
  muted: "#64748b",
  line: "#e5eaf1",
  surface: "#ffffff",
  background: "#f4f7fb",
  blue: "#3867d6",
  green: "#16845b",
  red: "#c43d46",
  amber: "#ad7213",
};

const panel = {
  background: colors.surface,
  border: `1px solid ${colors.line}`,
  borderRadius: 12,
  padding: 18,
  minWidth: 0,
};

const buttonStyle = {
  border: `1px solid ${colors.line}`,
  background: "#fff",
  color: colors.ink,
  borderRadius: 7,
  padding: "7px 10px",
  cursor: "pointer",
  fontSize: 12,
  fontWeight: 600,
};

const inputStyle = {
  border: `1px solid ${colors.line}`,
  background: "#fff",
  borderRadius: 7,
  padding: "9px 10px",
  color: colors.ink,
  fontSize: 13,
  minWidth: 0,
};

function Status({ children, tone = "neutral" }) {
  const palette = {
    neutral: { color: "#526176", background: "#edf1f6" },
    success: { color: "#13734f", background: "#e5f5ed" },
    danger: { color: "#ad3039", background: "#fdebed" },
    warning: { color: "#93600c", background: "#fff3d9" },
    info: { color: "#2856b3", background: "#eaf0ff" },
  };

  return (
    <span
      style={{
        ...palette[tone],
        display: "inline-flex",
        alignItems: "center",
        borderRadius: 20,
        padding: "4px 8px",
        fontSize: 10,
        fontWeight: 700,
        whiteSpace: "nowrap",
      }}
    >
      {children}
    </span>
  );
}

function SectionTitle({ eyebrow, title, description, right }) {
  return (
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        gap: 12,
        alignItems: "flex-start",
        marginBottom: 14,
      }}
    >
      <div>
        {eyebrow && (
          <div
            style={{
              color: colors.muted,
              fontSize: 10,
              fontWeight: 800,
              letterSpacing: 1.2,
              textTransform: "uppercase",
              marginBottom: 5,
            }}
          >
            {eyebrow}
          </div>
        )}
        <h2 style={{ margin: 0, color: colors.ink, fontSize: 16 }}>{title}</h2>
        {description && (
          <p style={{ color: colors.muted, fontSize: 12, margin: "5px 0 0" }}>
            {description}
          </p>
        )}
      </div>
      {right}
    </div>
  );
}

function MetricBars({ points }) {
  return (
    <div
      aria-label="Recent metric values"
      style={{
        height: 76,
        display: "flex",
        alignItems: "flex-end",
        gap: 5,
        paddingTop: 8,
      }}
    >
      {points.map((point, index) => (
        <div
          key={index}
          title={`Value ${point}`}
          style={{
            flex: 1,
            height: `${point}%`,
            minWidth: 4,
            background: index === points.length - 1 ? colors.blue : "#cbd8f5",
            borderRadius: "3px 3px 0 0",
          }}
        />
      ))}
    </div>
  );
}

export function App() {
  const [logs] = useState(initialLogs);
  const [logQuery, setLogQuery] = useState("");
  const [severityFilter, setSeverityFilter] = useState("All");
  const [serviceFilter, setServiceFilter] = useState("All");
  const [selectedLogId, setSelectedLogId] = useState("LOG-901");
  const [selectedTraceId, setSelectedTraceId] = useState("trc-a81f");
  const [selectedMetric, setSelectedMetric] = useState("throughput");
  const [longTasks, setLongTasks] = useState(initialLongTasks);
  const [layoutShifts, setLayoutShifts] = useState(initialLayoutShifts);
  const [alerts, setAlerts] = useState(initialAlerts);
  const [incidentStatus, setIncidentStatus] = useState("Investigating");
  const [timeline, setTimeline] = useState(initialTimeline);
  const [incidentNote, setIncidentNote] = useState("");

  const filteredLogs = useMemo(() => {
    const query = logQuery.trim().toLowerCase();

    return logs.filter((log) => {
      const matchesQuery =
        !query ||
        [log.id, log.message, log.service, log.traceId]
          .join(" ")
          .toLowerCase()
          .includes(query);
      const matchesSeverity =
        severityFilter === "All" ||
        log.severity === severityFilter.toUpperCase();
      const matchesService =
        serviceFilter === "All" || log.service === serviceFilter;
      return matchesQuery && matchesSeverity && matchesService;
    });
  }, [logs, logQuery, severityFilter, serviceFilter]);

  const selectedLog = logs.find((log) => log.id === selectedLogId);
  const selectedTrace =
    traces.find((trace) => trace.id === selectedTraceId) || traces[0];
  const currentMetric = metricSeries[selectedMetric];
  const longTaskWarnings = longTasks.filter(
    (task) => task.duration > 50,
  ).length;
  const layoutShiftWarnings = layoutShifts.filter(
    (shift) => shift.value > 0.1,
  ).length;

  function addLongTask() {
    setLongTasks((current) => [
      {
        id: `lt-${current.length + 1}`,
        duration: 96,
        source: "checkout-page",
        time: "14:33:00",
      },
      ...current,
    ]);
  }

  function addLayoutShift() {
    setLayoutShifts((current) => [
      {
        id: `ls-${current.length + 1}`,
        value: 0.18,
        source: "checkout-page",
        time: "14:33:05",
      },
      ...current,
    ]);
  }

  function updateAlert(id, status) {
    setAlerts((current) =>
      current.map((alert) => (alert.id === id ? { ...alert, status } : alert)),
    );
  }

  function addIncidentNote() {
    const note = incidentNote.trim();
    if (!note) return;

    setTimeline((current) => [
      ...current,
      {
        id: `tl-${current.length + 1}`,
        time: "14:33:10",
        type: "note",
        text: note,
      },
    ]);
    setIncidentNote("");
  }

  function resolveIncident() {
    if (incidentStatus === "Resolved") return;
    setIncidentStatus("Resolved");
    setTimeline((current) => [
      ...current,
      {
        id: `tl-${current.length + 1}`,
        time: "14:34:00",
        type: "status",
        text: "Incident marked as resolved.",
      },
    ]);
  }

  const activeAlerts = alerts.filter(
    (alert) => alert.status !== "Resolved",
  ).length;

  return (
    <main
      data-testid="observability-console"
      style={{
        minHeight: "100vh",
        background: colors.background,
        color: colors.ink,
        fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif",
        padding: "24px clamp(14px, 3vw, 38px) 40px",
        boxSizing: "border-box",
      }}
    >
      <div style={{ maxWidth: 1440, margin: "0 auto" }}>
        <header
          style={{
            display: "flex",
            justifyContent: "space-between",
            gap: 16,
            alignItems: "center",
            marginBottom: 22,
            flexWrap: "wrap",
          }}
        >
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
              <span
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: "50%",
                  background: colors.green,
                  boxShadow: "0 0 0 4px #dff3e9",
                }}
              />
              <span
                style={{
                  color: colors.muted,
                  fontSize: 10,
                  fontWeight: 800,
                  letterSpacing: 1.4,
                }}
              >
                PLATFORM OPERATIONS
              </span>
            </div>
            <h1
              style={{
                margin: "8px 0 4px",
                fontSize: "clamp(24px, 3vw, 32px)",
                letterSpacing: "-1px",
              }}
            >
              Observability Console
            </h1>
            <p style={{ margin: 0, color: colors.muted, fontSize: 13 }}>
              Service health, application performance, and incident response
            </p>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
            <Status tone="success">All systems operational</Status>
            <span style={{ color: colors.muted, fontSize: 11 }}>
              Production · us-east-1
            </span>
          </div>
        </header>

        <section
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
            gap: 12,
            marginBottom: 18,
          }}
        >
          {[
            {
              label: "Active alerts",
              value: activeAlerts,
              detail: "Across all services",
              tone: "danger",
            },
            {
              label: "Availability SLO",
              value: "99.92%",
              detail: "Target 99.90%",
              tone: "success",
            },
            {
              label: "P95 latency",
              value: "284 ms",
              detail: "12 ms lower than prior",
              tone: "info",
            },
            {
              label: "Error rate",
              value: "2.4%",
              detail: "Last 30 minutes",
              tone: "warning",
            },
          ].map((item) => (
            <div key={item.label} style={{ ...panel, padding: 15 }}>
              <div style={{ color: colors.muted, fontSize: 11 }}>
                {item.label}
              </div>
              <div
                style={{ fontSize: 25, fontWeight: 750, margin: "7px 0 4px" }}
              >
                {item.value}
              </div>
              <Status tone={item.tone}>{item.detail}</Status>
            </div>
          ))}
        </section>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "minmax(0, 1.15fr) minmax(300px, 0.85fr)",
            gap: 16,
            alignItems: "start",
          }}
        >
          <section style={panel}>
            <SectionTitle
              eyebrow="Logs"
              title="Structured log search"
              description="Search and inspect application events."
              right={<Status tone="info">{filteredLogs.length} results</Status>}
            />
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "minmax(130px, 1fr) 120px 140px",
                gap: 8,
                marginBottom: 12,
              }}
            >
              <input
                data-testid="log-search"
                aria-label="Search logs"
                placeholder="Search message, service, trace ID..."
                value={logQuery}
                onChange={(event) => setLogQuery(event.target.value)}
                style={inputStyle}
              />
              <select
                aria-label="Filter by severity"
                value={severityFilter}
                onChange={(event) => setSeverityFilter(event.target.value)}
                style={inputStyle}
              >
                {["All", "Debug", "Info", "Warn", "Error"].map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
              <select
                aria-label="Filter by service"
                value={serviceFilter}
                onChange={(event) => setServiceFilter(event.target.value)}
                style={inputStyle}
              >
                {["All", ...new Set(logs.map((log) => log.service))].map(
                  (item) => (
                    <option key={item}>{item}</option>
                  ),
                )}
              </select>
            </div>
            <div data-testid="log-results" style={{ overflowX: "auto" }}>
              <table
                style={{
                  width: "100%",
                  borderCollapse: "collapse",
                  fontSize: 11,
                  textAlign: "left",
                }}
              >
                <thead>
                  <tr
                    style={{
                      color: colors.muted,
                      borderBottom: `1px solid ${colors.line}`,
                    }}
                  >
                    {["Time", "Level", "Service", "Message"].map((heading) => (
                      <th
                        key={heading}
                        style={{ padding: "9px 7px", fontWeight: 700 }}
                      >
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filteredLogs.map((log) => (
                    <tr
                      key={log.id}
                      onClick={() => setSelectedLogId(log.id)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter") setSelectedLogId(log.id);
                      }}
                      tabIndex={0}
                      aria-label={`View ${log.id}`}
                      style={{
                        borderBottom: `1px solid ${colors.line}`,
                        cursor: "pointer",
                        background:
                          selectedLogId === log.id ? "#f0f4ff" : "#fff",
                      }}
                    >
                      <td
                        style={{
                          padding: "10px 7px",
                          color: colors.muted,
                          whiteSpace: "nowrap",
                        }}
                      >
                        {log.timestamp.slice(11)}
                      </td>
                      <td style={{ padding: "10px 7px" }}>
                        <Status
                          tone={
                            log.severity === "ERROR"
                              ? "danger"
                              : log.severity === "WARN"
                                ? "warning"
                                : log.severity === "INFO"
                                  ? "info"
                                  : "neutral"
                          }
                        >
                          {log.severity}
                        </Status>
                      </td>
                      <td style={{ padding: "10px 7px", whiteSpace: "nowrap" }}>
                        {log.service}
                      </td>
                      <td style={{ padding: "10px 7px", minWidth: 150 }}>
                        {log.message}
                      </td>
                    </tr>
                  ))}
                  {filteredLogs.length === 0 && (
                    <tr>
                      <td
                        colSpan={4}
                        style={{
                          padding: 20,
                          color: colors.muted,
                          textAlign: "center",
                        }}
                      >
                        No logs match the selected filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            {selectedLog && (
              <div
                style={{
                  background: "#f7f9fc",
                  borderRadius: 8,
                  padding: 12,
                  marginTop: 12,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    gap: 8,
                    flexWrap: "wrap",
                  }}
                >
                  <strong style={{ fontSize: 12 }}>
                    {selectedLog.id} · {selectedLog.service}
                  </strong>
                  <span style={{ color: colors.muted, fontSize: 11 }}>
                    Trace: {selectedLog.traceId}
                  </span>
                </div>
                <pre
                  style={{
                    margin: "8px 0 0",
                    fontSize: 11,
                    whiteSpace: "pre-wrap",
                    color: "#43516a",
                  }}
                >
                  {JSON.stringify(selectedLog.metadata, null, 2)}
                </pre>
              </div>
            )}
          </section>

          <section style={panel}>
            <SectionTitle
              eyebrow="Distributed tracing"
              title="Trace explorer"
              description="Inspect request execution across services."
            />
            <select
              data-testid="trace-select"
              aria-label="Select trace"
              value={selectedTraceId}
              onChange={(event) => setSelectedTraceId(event.target.value)}
              style={{ ...inputStyle, width: "100%", marginBottom: 12 }}
            >
              {traces.map((trace) => (
                <option key={trace.id} value={trace.id}>
                  {trace.id} · {trace.operation}
                </option>
              ))}
            </select>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                gap: 10,
                flexWrap: "wrap",
                marginBottom: 14,
              }}
            >
              <div>
                <div style={{ fontSize: 12, fontWeight: 700 }}>
                  {selectedTrace.operation}
                </div>
                <div
                  style={{ color: colors.muted, fontSize: 10, marginTop: 4 }}
                >
                  {selectedTrace.id} · {selectedTrace.service}
                </div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div style={{ fontSize: 19, fontWeight: 750 }}>
                  {selectedTrace.duration} ms
                </div>
                <Status
                  tone={selectedTrace.status === "Error" ? "danger" : "success"}
                >
                  {selectedTrace.status}
                </Status>
              </div>
            </div>
            <div data-testid="trace-waterfall">
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns:
                    "minmax(110px, 1fr) minmax(100px, 1.2fr) 48px",
                  gap: 7,
                  color: colors.muted,
                  fontSize: 10,
                  borderBottom: `1px solid ${colors.line}`,
                  paddingBottom: 7,
                }}
              >
                <span>Span / service</span>
                <span>Timeline</span>
                <span style={{ textAlign: "right" }}>Time</span>
              </div>
              {selectedTrace.spans.map((span, index) => (
                <div
                  key={span.id}
                  style={{
                    display: "grid",
                    gridTemplateColumns:
                      "minmax(110px, 1fr) minmax(100px, 1.2fr) 48px",
                    gap: 7,
                    alignItems: "center",
                    padding: "10px 0",
                    borderBottom: `1px solid ${colors.line}`,
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div
                      style={{
                        fontSize: 10,
                        fontWeight: 700,
                        overflowWrap: "anywhere",
                      }}
                    >
                      {span.name}
                    </div>
                    <div
                      style={{ fontSize: 9, color: colors.muted, marginTop: 3 }}
                    >
                      {span.service}
                    </div>
                  </div>
                  <div
                    style={{
                      height: 13,
                      background: "#f0f3f8",
                      borderRadius: 4,
                      position: "relative",
                      overflow: "hidden",
                    }}
                  >
                    <div
                      title={`${span.duration} ms`}
                      style={{
                        position: "absolute",
                        left: `${(span.start / selectedTrace.duration) * 100}%`,
                        width: `${Math.max(2, (span.duration / selectedTrace.duration) * 100)}%`,
                        height: "100%",
                        borderRadius: 4,
                        background:
                          index === selectedTrace.spans.length - 1 &&
                          selectedTrace.status === "Error"
                            ? colors.red
                            : "#6487df",
                      }}
                    />
                  </div>
                  <span
                    style={{
                      textAlign: "right",
                      fontSize: 10,
                      color: colors.muted,
                    }}
                  >
                    {span.duration} ms
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "minmax(0, 1.1fr) minmax(280px, 0.9fr)",
            gap: 16,
            alignItems: "start",
            marginTop: 16,
          }}
        >
          <section data-testid="performance-metrics" style={panel}>
            <SectionTitle
              eyebrow="Application performance"
              title="Performance metrics"
              description="Recent service-level measurements."
            />
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
                gap: 7,
                marginBottom: 14,
              }}
            >
              {Object.entries(metricSeries).map(([key, metric]) => (
                <button
                  key={key}
                  onClick={() => setSelectedMetric(key)}
                  aria-pressed={selectedMetric === key}
                  style={{
                    ...buttonStyle,
                    textAlign: "left",
                    borderColor:
                      selectedMetric === key ? colors.blue : colors.line,
                    background: selectedMetric === key ? "#eef3ff" : "#fff",
                  }}
                >
                  <span
                    style={{
                      display: "block",
                      color: colors.muted,
                      fontSize: 10,
                    }}
                  >
                    {metric.label}
                  </span>
                  <strong
                    style={{ display: "block", fontSize: 17, marginTop: 5 }}
                  >
                    {metric.value}{" "}
                    <small style={{ fontSize: 10, fontWeight: 500 }}>
                      {metric.unit}
                    </small>
                  </strong>
                </button>
              ))}
            </div>
            <label
              htmlFor="metric-selector"
              style={{ fontSize: 11, color: colors.muted }}
            >
              Selected metric
            </label>
            <select
              id="metric-selector"
              data-testid="metric-selector"
              aria-label="Select performance metric"
              value={selectedMetric}
              onChange={(event) => setSelectedMetric(event.target.value)}
              style={{ ...inputStyle, width: "100%", marginTop: 5 }}
            >
              <option value="throughput">Request throughput</option>
              <option value="errors">Error rate</option>
              <option value="latency">P95 latency</option>
            </select>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                marginTop: 13,
                alignItems: "baseline",
              }}
            >
              <strong style={{ fontSize: 13 }}>{currentMetric.label}</strong>
              <span
                style={{
                  fontSize: 11,
                  color:
                    currentMetric.change.startsWith("+") &&
                    selectedMetric === "errors"
                      ? colors.red
                      : colors.green,
                }}
              >
                {currentMetric.change} vs previous period
              </span>
            </div>
            <MetricBars points={currentMetric.points} />
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                color: colors.muted,
                fontSize: 9,
                marginTop: 5,
              }}
            >
              <span>30 min ago</span>
              <span>Now</span>
            </div>
          </section>

          <section data-testid="web-vitals-monitor" style={panel}>
            <SectionTitle
              eyebrow="Real user monitoring"
              title="Long tasks & layout shifts"
              description="Browser responsiveness and visual stability."
            />
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 9,
                marginBottom: 14,
              }}
            >
              <div
                style={{ background: "#f7f9fc", padding: 11, borderRadius: 8 }}
              >
                <div style={{ color: colors.muted, fontSize: 10 }}>
                  Long tasks over 50 ms
                </div>
                <div
                  data-testid="long-task-warning-count"
                  style={{ fontSize: 23, fontWeight: 750, marginTop: 4 }}
                >
                  {longTaskWarnings}
                </div>
                <Status tone={longTaskWarnings ? "warning" : "success"}>
                  {longTaskWarnings ? "Needs attention" : "Within threshold"}
                </Status>
              </div>
              <div
                style={{ background: "#f7f9fc", padding: 11, borderRadius: 8 }}
              >
                <div style={{ color: colors.muted, fontSize: 10 }}>
                  Layout shifts over 0.1
                </div>
                <div
                  data-testid="layout-shift-warning-count"
                  style={{ fontSize: 23, fontWeight: 750, marginTop: 4 }}
                >
                  {layoutShiftWarnings}
                </div>
                <Status tone={layoutShiftWarnings ? "warning" : "success"}>
                  {layoutShiftWarnings ? "Needs attention" : "Within threshold"}
                </Status>
              </div>
            </div>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 8,
              }}
            >
              <strong style={{ fontSize: 11 }}>Long task observations</strong>
              <button onClick={addLongTask} style={buttonStyle}>
                + Simulate long task
              </button>
            </div>
            <div data-testid="long-task-list" style={{ marginTop: 7 }}>
              {longTasks.map((task) => (
                <div
                  key={task.id}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    gap: 8,
                    padding: "7px 0",
                    borderBottom: `1px solid ${colors.line}`,
                    fontSize: 10,
                  }}
                >
                  <span>
                    {task.source}{" "}
                    <span style={{ color: colors.muted }}>· {task.time}</span>
                  </span>
                  <Status tone={task.duration > 50 ? "warning" : "success"}>
                    {task.duration} ms
                  </Status>
                </div>
              ))}
            </div>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 8,
                marginTop: 14,
              }}
            >
              <strong style={{ fontSize: 11 }}>
                Layout shift observations
              </strong>
              <button onClick={addLayoutShift} style={buttonStyle}>
                + Record layout shift
              </button>
            </div>
            <div data-testid="layout-shift-list" style={{ marginTop: 7 }}>
              {layoutShifts.map((shift) => (
                <div
                  key={shift.id}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    gap: 8,
                    padding: "7px 0",
                    borderBottom: `1px solid ${colors.line}`,
                    fontSize: 10,
                  }}
                >
                  <span>
                    {shift.source}{" "}
                    <span style={{ color: colors.muted }}>· {shift.time}</span>
                  </span>
                  <Status tone={shift.value > 0.1 ? "warning" : "success"}>
                    CLS {shift.value.toFixed(2)}
                  </Status>
                </div>
              ))}
            </div>
          </section>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "minmax(260px, 0.8fr) minmax(300px, 1.2fr)",
            gap: 16,
            alignItems: "start",
            marginTop: 16,
          }}
        >
          <section data-testid="slo-error-budget" style={panel}>
            <SectionTitle
              eyebrow="Reliability"
              title="SLO & error budget"
              description="Checkout API · rolling 30-day window."
              right={<Status tone="success">On target</Status>}
            />
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "baseline",
              }}
            >
              <span style={{ color: colors.muted, fontSize: 11 }}>
                Availability target
              </span>
              <strong style={{ fontSize: 20 }}>99.90%</strong>
            </div>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "baseline",
                marginTop: 12,
              }}
            >
              <span style={{ color: colors.muted, fontSize: 11 }}>
                Measured availability
              </span>
              <strong style={{ fontSize: 20, color: colors.green }}>
                99.92%
              </strong>
            </div>
            <div
              style={{
                height: 9,
                background: "#edf1f6",
                borderRadius: 20,
                overflow: "hidden",
                margin: "16px 0 8px",
              }}
            >
              <div
                style={{
                  width: "38%",
                  height: "100%",
                  background: colors.green,
                  borderRadius: 20,
                }}
              />
            </div>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                fontSize: 10,
                color: colors.muted,
              }}
            >
              <span>38% consumed</span>
              <span>62% remaining</span>
            </div>
            <div
              style={{
                borderTop: `1px solid ${colors.line}`,
                marginTop: 15,
                paddingTop: 13,
              }}
            >
              <div style={{ color: colors.muted, fontSize: 11 }}>
                Remaining error budget
              </div>
              <div
                data-testid="error-budget-remaining"
                style={{ fontSize: 28, fontWeight: 800, marginTop: 4 }}
              >
                62%
              </div>
              <Status tone="success">
                Healthy · 18 days remaining in window
              </Status>
            </div>
          </section>

          <section data-testid="alerts-panel" style={panel}>
            <SectionTitle
              eyebrow="Alert management"
              title="Active alerts"
              description="Acknowledge alerts and resolve them after investigation."
              right={
                <Status tone={activeAlerts ? "danger" : "success"}>
                  {activeAlerts} active
                </Status>
              }
            />
            <div data-testid="alert-list">
              {alerts.map((alert) => (
                <div
                  key={alert.id}
                  style={{
                    padding: "12px 0",
                    borderBottom: `1px solid ${colors.line}`,
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      gap: 8,
                      alignItems: "flex-start",
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div
                        style={{
                          display: "flex",
                          gap: 7,
                          alignItems: "center",
                          flexWrap: "wrap",
                        }}
                      >
                        <Status
                          tone={
                            alert.severity === "Critical" ? "danger" : "warning"
                          }
                        >
                          {alert.severity}
                        </Status>
                        <strong style={{ fontSize: 12 }}>{alert.title}</strong>
                      </div>
                      <div
                        style={{
                          color: colors.muted,
                          fontSize: 10,
                          marginTop: 5,
                        }}
                      >
                        {alert.id} · {alert.service} · {alert.time}
                      </div>
                    </div>
                    <Status
                      tone={
                        alert.status === "Firing"
                          ? "danger"
                          : alert.status === "Acknowledged"
                            ? "info"
                            : "success"
                      }
                    >
                      {alert.status}
                    </Status>
                  </div>
                  {alert.status !== "Resolved" && (
                    <div style={{ display: "flex", gap: 7, marginTop: 9 }}>
                      {alert.status === "Firing" && (
                        <button
                          onClick={() => updateAlert(alert.id, "Acknowledged")}
                          style={buttonStyle}
                        >
                          Acknowledge
                        </button>
                      )}
                      <button
                        onClick={() => updateAlert(alert.id, "Resolved")}
                        style={buttonStyle}
                      >
                        Resolve
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>
        </div>

        <section
          data-testid="incident-timeline"
          style={{ ...panel, marginTop: 16 }}
        >
          <SectionTitle
            eyebrow="Incident response"
            title="Incident timeline"
            description="INC-2041 · Elevated payment failures"
            right={
              <Status
                tone={incidentStatus === "Resolved" ? "success" : "warning"}
              >
                {incidentStatus}
              </Status>
            }
          />
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              gap: 12,
              flexWrap: "wrap",
              marginBottom: 14,
            }}
          >
            <div>
              <strong style={{ fontSize: 13 }}>
                Payment authorization degradation
              </strong>
              <div style={{ color: colors.muted, fontSize: 11, marginTop: 4 }}>
                Critical · payments-api · Started 14:18
              </div>
            </div>
            {incidentStatus !== "Resolved" && (
              <button
                onClick={resolveIncident}
                style={{
                  ...buttonStyle,
                  color: colors.red,
                  borderColor: "#f0c6c9",
                }}
              >
                Resolve incident
              </button>
            )}
          </div>
          <div
            style={{
              borderLeft: "2px solid #dce4f1",
              marginLeft: 6,
              paddingLeft: 17,
            }}
          >
            {timeline.map((entry) => (
              <div
                key={entry.id}
                style={{ position: "relative", paddingBottom: 14 }}
              >
                <span
                  style={{
                    position: "absolute",
                    left: -23,
                    top: 3,
                    width: 9,
                    height: 9,
                    borderRadius: "50%",
                    background:
                      entry.type === "alert"
                        ? colors.red
                        : entry.type === "status"
                          ? colors.blue
                          : "#8292a9",
                    border: "2px solid #fff",
                  }}
                />
                <div
                  style={{
                    display: "flex",
                    gap: 9,
                    flexWrap: "wrap",
                    alignItems: "baseline",
                  }}
                >
                  <span style={{ color: colors.muted, fontSize: 10 }}>
                    {entry.time}
                  </span>
                  <strong style={{ fontSize: 11 }}>
                    {entry.type === "alert"
                      ? "Alert"
                      : entry.type === "status"
                        ? "Status update"
                        : "Operator note"}
                  </strong>
                </div>
                <p
                  style={{ margin: "4px 0 0", fontSize: 12, color: "#46546a" }}
                >
                  {entry.text}
                </p>
              </div>
            ))}
          </div>
          <div
            style={{
              display: "flex",
              gap: 8,
              marginTop: 6,
              alignItems: "flex-start",
            }}
          >
            <input
              data-testid="incident-note"
              aria-label="Incident note"
              placeholder="Add an investigation update..."
              value={incidentNote}
              onChange={(event) => setIncidentNote(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") addIncidentNote();
              }}
              style={{ ...inputStyle, flex: 1 }}
              disabled={incidentStatus === "Resolved"}
            />
            <button
              data-testid="add-incident-note"
              onClick={addIncidentNote}
              disabled={!incidentNote.trim() || incidentStatus === "Resolved"}
              style={{
                ...buttonStyle,
                background: colors.blue,
                color: "#fff",
                borderColor: colors.blue,
                opacity:
                  !incidentNote.trim() || incidentStatus === "Resolved"
                    ? 0.5
                    : 1,
              }}
            >
              Add note
            </button>
          </div>
          {incidentStatus === "Resolved" && (
            <p style={{ color: colors.green, fontSize: 11, marginBottom: 0 }}>
              This incident is resolved. New notes are disabled.
            </p>
          )}
        </section>

        <footer
          style={{
            textAlign: "center",
            color: colors.muted,
            fontSize: 10,
            marginTop: 20,
          }}
        >
          Observability Console · Sample production telemetry · All actions are
          simulated locally
        </footer>
      </div>
    </main>
  );
}
