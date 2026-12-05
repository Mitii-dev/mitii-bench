import React, { useMemo, useState } from "react";

const SAMPLE_LOGS = [
  {
    timestamp: "2026-11-29T10:00:00.000Z",
    trace_id: "trace-001",
    span_id: "span-001",
    parent_span_id: null,
    service_name: "api-gateway",
    name: "GET /orders",
    duration_ms: 120,
    level: "INFO",
    message: "Incoming order request",
  },
  {
    timestamp: "2026-11-29T10:00:00.015Z",
    trace_id: "trace-001",
    span_id: "span-002",
    parent_span_id: "span-001",
    service_name: "order-service",
    name: "fetch-orders",
    duration_ms: 75,
    level: "INFO",
    message: "Fetching customer orders",
  },
  {
    timestamp: "2026-11-29T10:00:00.030Z",
    trace_id: "trace-001",
    span_id: "span-003",
    parent_span_id: "span-002",
    service_name: "database",
    name: "SELECT orders",
    duration_ms: 35,
    level: "DEBUG",
    message: "Database query completed",
  },
  {
    timestamp: "2026-11-29T10:00:00.080Z",
    trace_id: "trace-001",
    span_id: "span-004",
    parent_span_id: "span-001",
    service_name: "payment-service",
    name: "check-payment",
    duration_ms: 25,
    level: "WARN",
    message: "Payment verification delayed",
  },
  {
    timestamp: "2026-11-29T10:01:00.000Z",
    trace_id: "trace-002",
    span_id: "span-001",
    parent_span_id: null,
    service_name: "api-gateway",
    name: "POST /users",
    duration_ms: 90,
    level: "INFO",
    message: "Incoming user registration",
  },
  {
    timestamp: "2026-11-29T10:01:00.020Z",
    trace_id: "trace-002",
    span_id: "span-002",
    parent_span_id: "span-001",
    service_name: "user-service",
    name: "create-user",
    duration_ms: 55,
    level: "INFO",
    message: "User record created",
  },
];

const SAMPLE_TEXT = SAMPLE_LOGS.map((record) => JSON.stringify(record)).join(
  "\n",
);

function validateRecord(record, lineNumber) {
  if (!record || typeof record !== "object" || Array.isArray(record)) {
    throw new Error(`Line ${lineNumber}: expected a JSON object.`);
  }

  const requiredStrings = [
    "trace_id",
    "span_id",
    "service_name",
    "name",
    "level",
    "message",
  ];

  for (const field of requiredStrings) {
    if (typeof record[field] !== "string" || !record[field].trim()) {
      throw new Error(
        `Line ${lineNumber}: "${field}" must be a non-empty string.`,
      );
    }
  }

  if (
    typeof record.timestamp !== "string" ||
    !record.timestamp.trim() ||
    !Number.isFinite(Date.parse(record.timestamp))
  ) {
    throw new Error(
      `Line ${lineNumber}: "timestamp" must be a valid date string.`,
    );
  }

  if (
    typeof record.duration_ms !== "number" ||
    !Number.isFinite(record.duration_ms) ||
    record.duration_ms < 0
  ) {
    throw new Error(
      `Line ${lineNumber}: "duration_ms" must be a non-negative number.`,
    );
  }

  if (
    record.parent_span_id !== undefined &&
    record.parent_span_id !== null &&
    (typeof record.parent_span_id !== "string" || !record.parent_span_id.trim())
  ) {
    throw new Error(
      `Line ${lineNumber}: "parent_span_id" must be a string or null.`,
    );
  }

  return {
    ...record,
    parent_span_id: record.parent_span_id || null,
    timestamp_ms: Date.parse(record.timestamp),
  };
}

function parseRecords(input) {
  const lines = input.split(/\r?\n/);
  const records = [];
  const seen = new Set();

  lines.forEach((line, index) => {
    if (!line.trim()) return;

    let parsed;
    try {
      parsed = JSON.parse(line);
    } catch {
      throw new Error(`Line ${index + 1}: invalid JSON.`);
    }

    const record = validateRecord(parsed, index + 1);
    const key = `${record.trace_id}:${record.span_id}`;

    if (seen.has(key)) {
      throw new Error(
        `Line ${index + 1}: duplicate span_id "${record.span_id}" in trace "${record.trace_id}".`,
      );
    }

    seen.add(key);
    records.push(record);
  });

  if (records.length === 0) {
    throw new Error("Enter at least one valid trace record.");
  }

  return records;
}

function groupTraces(records) {
  const groups = new Map();

  for (const record of records) {
    if (!groups.has(record.trace_id)) groups.set(record.trace_id, []);
    groups.get(record.trace_id).push(record);
  }

  return [...groups.entries()]
    .map(([traceId, spans]) => {
      const services = [...new Set(spans.map((span) => span.service_name))];
      const earliest = Math.min(...spans.map((span) => span.timestamp_ms));
      const latest = Math.max(...spans.map((span) => span.timestamp_ms));

      return {
        traceId,
        spans: [...spans].sort((a, b) => a.timestamp_ms - b.timestamp_ms),
        services,
        earliest,
        totalDuration: latest - earliest,
      };
    })
    .sort((a, b) => b.earliest - a.earliest);
}

function buildFlow(spans) {
  const byId = new Map(spans.map((span) => [span.span_id, span]));
  const children = new Map();
  const unlinked = [];
  const linked = new Set();

  for (const span of spans) {
    if (!span.parent_span_id) continue;

    const parent = byId.get(span.parent_span_id);

    if (!parent || parent === span) {
      unlinked.push(span);
      continue;
    }

    if (!children.has(parent.span_id)) children.set(parent.span_id, []);
    children.get(parent.span_id).push(span);
    linked.add(span.span_id);
  }

  for (const list of children.values()) {
    list.sort((a, b) => a.timestamp_ms - b.timestamp_ms);
  }

  const roots = spans
    .filter((span) => !span.parent_span_id)
    .sort((a, b) => a.timestamp_ms - b.timestamp_ms);

  // Detect cycles and detach cycle members from the tree.
  const cyclic = new Set();
  const visit = (span, path, visited) => {
    if (path.has(span.span_id)) {
      cyclic.add(span.span_id);
      return;
    }
    if (visited.has(span.span_id)) return;

    const nextPath = new Set(path);
    nextPath.add(span.span_id);
    visited.add(span.span_id);

    for (const child of children.get(span.span_id) || []) {
      if (nextPath.has(child.span_id)) {
        cyclic.add(child.span_id);
      } else {
        visit(child, nextPath, visited);
      }
    }
  };

  const visited = new Set();
  for (const root of roots) visit(root, new Set(), visited);

  // Also inspect disconnected components, including cycles without roots.
  for (const span of spans) {
    if (!visited.has(span.span_id)) {
      visit(span, new Set(), visited);
    }
  }

  const unlinkedIds = new Set(unlinked.map((span) => span.span_id));
  for (const span of spans) {
    if (cyclic.has(span.span_id)) unlinkedIds.add(span.span_id);
  }

  const renderable = new Set(spans.map((span) => span.span_id));
  const buildNode = (span, path = new Set()) => {
    if (path.has(span.span_id)) return null;

    const nextPath = new Set(path);
    nextPath.add(span.span_id);

    return {
      span,
      children: (children.get(span.span_id) || [])
        .filter((child) => !unlinkedIds.has(child.span_id))
        .map((child) => buildNode(child, nextPath))
        .filter(Boolean),
    };
  };

  const tree = roots
    .filter((root) => !unlinkedIds.has(root.span_id))
    .map((root) => buildNode(root))
    .filter(Boolean);

  const treeIds = new Set();
  const collectIds = (nodes) => {
    for (const node of nodes) {
      treeIds.add(node.span.span_id);
      collectIds(node.children);
    }
  };
  collectIds(tree);

  for (const span of spans) {
    if (!treeIds.has(span.span_id)) unlinkedIds.add(span.span_id);
  }

  return {
    tree,
    unlinked: spans.filter((span) => unlinkedIds.has(span.span_id)),
  };
}

function formatTime(timestamp) {
  return new Date(timestamp).toLocaleTimeString();
}

function TraceNode({ node, depth = 0 }) {
  const { span } = node;

  return (
    <>
      <div
        data-testid="trace-flow-node"
        style={{
          marginLeft: depth * 22,
          borderLeft: "3px solid #9aaed0",
          padding: "10px 12px",
          marginTop: 9,
          background: "#f7f9fc",
          borderRadius: 6,
        }}
      >
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 8,
            alignItems: "center",
          }}
        >
          <strong>{span.name}</strong>
          <span style={pillStyle}>{span.service_name}</span>
          <span style={levelStyle(span.level)}>{span.level}</span>
          <span style={mutedStyle}>{span.duration_ms} ms</span>
        </div>
        <div style={mutedStyle}>
          Span: {span.span_id}
          {span.parent_span_id
            ? ` · Parent: ${span.parent_span_id}`
            : " · Root span"}
          {" · "}
          {formatTime(span.timestamp_ms)}
        </div>
        <div>{span.message}</div>
      </div>
      {node.children.map((child) => (
        <TraceNode key={child.span.span_id} node={child} depth={depth + 1} />
      ))}
    </>
  );
}

const panelStyle = {
  border: "1px solid #dce2eb",
  borderRadius: 12,
  padding: 16,
  marginTop: 16,
  background: "#fff",
};

const mutedStyle = { color: "#64748b", fontSize: 12, marginTop: 5 };
const pillStyle = {
  background: "#e9eef8",
  borderRadius: 20,
  padding: "3px 9px",
  fontSize: 12,
};

function levelStyle(level) {
  const normalized = level.toUpperCase();
  const color =
    normalized === "ERROR" || normalized === "FATAL"
      ? "#b42318"
      : normalized === "WARN" || normalized === "WARNING"
        ? "#9a6700"
        : "#2563a6";

  return {
    color,
    background: `${color}14`,
    borderRadius: 20,
    padding: "3px 9px",
    fontSize: 11,
  };
}

function App() {
  const [input, setInput] = useState(SAMPLE_TEXT);
  const [traces, setTraces] = useState(() =>
    groupTraces(parseRecords(SAMPLE_TEXT)),
  );
  const [selectedTraceId, setSelectedTraceId] = useState("trace-001");
  const [parseError, setParseError] = useState("");
  const [filter, setFilter] = useState("");

  const selectedTrace = useMemo(
    () => traces.find((trace) => trace.traceId === selectedTraceId) || null,
    [traces, selectedTraceId],
  );

  const flow = useMemo(
    () =>
      selectedTrace
        ? buildFlow(selectedTrace.spans)
        : { tree: [], unlinked: [] },
    [selectedTrace],
  );

  const filteredLogs = useMemo(() => {
    if (!selectedTrace) return [];

    const query = filter.trim().toLowerCase();
    if (!query) return selectedTrace.spans;

    return selectedTrace.spans.filter((span) =>
      [
        span.service_name,
        span.name,
        span.span_id,
        span.level,
        span.message,
      ].some((value) => value.toLowerCase().includes(query)),
    );
  }, [selectedTrace, filter]);

  const analyze = () => {
    try {
      const nextTraces = groupTraces(parseRecords(input));
      setTraces(nextTraces);
      setSelectedTraceId(nextTraces[0].traceId);
      setFilter("");
      setParseError("");
    } catch (error) {
      setTraces([]);
      setSelectedTraceId("");
      setParseError(error.message);
    }
  };

  const loadSample = () => {
    setInput(SAMPLE_TEXT);
    const nextTraces = groupTraces(parseRecords(SAMPLE_TEXT));
    setTraces(nextTraces);
    setSelectedTraceId("trace-001");
    setFilter("");
    setParseError("");
  };

  return (
    <main
      data-testid="distributed-trace-inspector"
      style={{
        maxWidth: 1100,
        margin: "30px auto",
        padding: 20,
        color: "#172033",
        fontFamily: "system-ui, sans-serif",
      }}
    >
      <h1>Distributed Trace Correlation</h1>
      <p style={{ color: "#64748b" }}>
        Group spans by trace ID, follow parent-child relationships, and inspect
        service request flows.
      </p>

      <section style={panelStyle}>
        <h2>Trace records</h2>
        <label htmlFor="trace-input">
          JSONL input — one span record per line
        </label>
        <textarea
          id="trace-input"
          data-testid="trace-input"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          spellCheck="false"
          style={{
            display: "block",
            width: "100%",
            minHeight: 220,
            boxSizing: "border-box",
            marginTop: 8,
            padding: 12,
            border: "1px solid #cbd5e1",
            borderRadius: 8,
            fontFamily: "monospace",
            fontSize: 12,
          }}
        />
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          <button
            type="button"
            data-testid="analyze-traces"
            onClick={analyze}
            style={buttonStyle}
          >
            Analyze traces
          </button>
          <button
            type="button"
            data-testid="load-sample"
            onClick={loadSample}
            style={{ ...buttonStyle, background: "#475569" }}
          >
            Load sample
          </button>
        </div>
        {parseError && (
          <p role="alert" data-testid="parse-error" style={errorStyle}>
            {parseError}
          </p>
        )}
      </section>

      <section style={panelStyle}>
        <h2>Traces</h2>
        <p data-testid="trace-count" style={mutedStyle}>
          {traces.length} trace(s) found
        </p>
        <div data-testid="trace-list" style={{ display: "grid", gap: 8 }}>
          {traces.map((trace) => (
            <button
              type="button"
              key={trace.traceId}
              onClick={() => {
                setSelectedTraceId(trace.traceId);
                setFilter("");
              }}
              aria-pressed={selectedTraceId === trace.traceId}
              style={{
                textAlign: "left",
                padding: 12,
                borderRadius: 8,
                border:
                  selectedTraceId === trace.traceId
                    ? "2px solid #345b9b"
                    : "1px solid #dce2eb",
                background:
                  selectedTraceId === trace.traceId ? "#eff5ff" : "#fff",
                cursor: "pointer",
              }}
            >
              <strong>{trace.traceId}</strong>
              <div style={mutedStyle}>
                {trace.spans.length} spans · {trace.services.join(", ")} ·{" "}
                {trace.totalDuration} ms
              </div>
            </button>
          ))}
          {traces.length === 0 && (
            <p style={mutedStyle}>
              No traces available. Analyze valid records to begin.
            </p>
          )}
        </div>
      </section>

      {selectedTrace && (
        <>
          <section style={panelStyle}>
            <h2>Request flow</h2>
            <p data-testid="selected-trace-id" style={mutedStyle}>
              Selected trace: {selectedTrace.traceId}
            </p>
            <div data-testid="trace-flow">
              {flow.tree.length ? (
                flow.tree.map((node) => (
                  <TraceNode key={node.span.span_id} node={node} />
                ))
              ) : (
                <p style={mutedStyle}>
                  No linked root flow is available for this trace.
                </p>
              )}
            </div>

            {flow.unlinked.length > 0 && (
              <div data-testid="unlinked-spans" style={{ marginTop: 18 }}>
                <h3>Unlinked spans</h3>
                <p style={mutedStyle}>
                  These spans have missing parents or unresolved cyclic
                  relationships.
                </p>
                {flow.unlinked.map((span) => (
                  <div key={span.span_id} style={{ ...unlinkedStyle }}>
                    <strong>{span.name}</strong> — {span.service_name}
                    <div style={mutedStyle}>
                      Span: {span.span_id} · Parent:{" "}
                      {span.parent_span_id || "none"}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section style={panelStyle}>
            <h2>Correlated logs</h2>
            <label htmlFor="log-filter">Filter selected trace</label>
            <input
              id="log-filter"
              data-testid="log-filter"
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
              placeholder="Search service, span, level, or message..."
              style={{
                display: "block",
                width: "100%",
                boxSizing: "border-box",
                padding: 10,
                marginTop: 8,
                border: "1px solid #cbd5e1",
                borderRadius: 8,
              }}
            />
            <div data-testid="correlated-logs" style={{ marginTop: 12 }}>
              {filteredLogs.map((span) => (
                <article
                  key={span.span_id}
                  data-testid="log-entry"
                  style={{
                    padding: 12,
                    borderBottom: "1px solid #e8edf4",
                  }}
                >
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                    <strong>{span.service_name}</strong>
                    <span style={levelStyle(span.level)}>{span.level}</span>
                    <span style={mutedStyle}>
                      {formatTime(span.timestamp_ms)}
                    </span>
                  </div>
                  <div>{span.message}</div>
                  <div style={mutedStyle}>
                    {span.name} · span {span.span_id}
                  </div>
                </article>
              ))}
              {filteredLogs.length === 0 && (
                <p style={mutedStyle}>No correlated logs match this filter.</p>
              )}
            </div>
          </section>
        </>
      )}
    </main>
  );
}

const buttonStyle = {
  marginTop: 10,
  padding: "10px 14px",
  border: 0,
  borderRadius: 8,
  background: "#253b65",
  color: "#fff",
  cursor: "pointer",
};

const errorStyle = {
  padding: 10,
  borderRadius: 8,
  background: "#fff1f0",
  color: "#b42318",
};

const unlinkedStyle = {
  padding: 10,
  marginTop: 8,
  border: "1px solid #f0d7a5",
  borderRadius: 8,
  background: "#fffaf0",
};

export { App };
