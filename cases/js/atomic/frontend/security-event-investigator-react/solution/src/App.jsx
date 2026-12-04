import React, { useMemo, useState } from "react";

export const securityEvents = [
  {
    id: "evt-001",
    timestamp: "2026-11-20T08:00:00Z",
    type: "Login",
    user: "alex.morgan",
    sourceIp: "10.0.0.12",
    sessionId: "sess-1001",
    outcome: "Success",
    severity: "Low",
    resource: "Identity Portal",
    description: "User authenticated successfully using MFA.",
  },
  {
    id: "evt-002",
    timestamp: "2026-11-20T08:04:00Z",
    type: "Access",
    user: "alex.morgan",
    sourceIp: "10.0.0.12",
    sessionId: "sess-1001",
    outcome: "Success",
    severity: "Low",
    resource: "Engineering Dashboard",
    description: "User accessed the Engineering Dashboard.",
  },
  {
    id: "evt-003",
    timestamp: "2026-11-20T08:12:00Z",
    type: "Access",
    user: "alex.morgan",
    sourceIp: "10.0.0.12",
    sessionId: "sess-1001",
    outcome: "Failure",
    severity: "High",
    resource: "Payroll Records",
    description:
      "Access denied because the user lacks the required permission.",
  },
  {
    id: "evt-004",
    timestamp: "2026-11-20T08:20:00Z",
    type: "Logout",
    user: "alex.morgan",
    sourceIp: "10.0.0.12",
    sessionId: "sess-1001",
    outcome: "Success",
    severity: "Low",
    resource: "Identity Portal",
    description: "User session ended.",
  },
  {
    id: "evt-005",
    timestamp: "2026-11-20T09:15:00Z",
    type: "Login",
    user: "jordan.lee",
    sourceIp: "203.0.113.45",
    sessionId: "sess-1002",
    outcome: "Failure",
    severity: "Medium",
    resource: "Identity Portal",
    description: "Authentication failed because the password was incorrect.",
  },
  {
    id: "evt-006",
    timestamp: "2026-11-20T09:17:00Z",
    type: "Login",
    user: "jordan.lee",
    sourceIp: "203.0.113.45",
    sessionId: "sess-1002",
    outcome: "Failure",
    severity: "High",
    resource: "Identity Portal",
    description: "Repeated authentication failure detected.",
  },
  {
    id: "evt-007",
    timestamp: "2026-11-20T09:25:00Z",
    type: "Login",
    user: "jordan.lee",
    sourceIp: "203.0.113.45",
    sessionId: "sess-1002",
    outcome: "Success",
    severity: "Medium",
    resource: "Identity Portal",
    description: "Authentication succeeded after a password reset.",
  },
  {
    id: "evt-008",
    timestamp: "2026-11-20T09:31:00Z",
    type: "Access",
    user: "jordan.lee",
    sourceIp: "203.0.113.45",
    sessionId: "sess-1002",
    outcome: "Success",
    severity: "Medium",
    resource: "Customer Database",
    description: "User accessed the Customer Database.",
  },
  {
    id: "evt-009",
    timestamp: "2026-11-20T10:05:00Z",
    type: "Login",
    user: "sam.taylor",
    sourceIp: "198.51.100.22",
    sessionId: "sess-1003",
    outcome: "Success",
    severity: "Low",
    resource: "Identity Portal",
    description: "User authenticated successfully.",
  },
  {
    id: "evt-010",
    timestamp: "2026-11-20T10:10:00Z",
    type: "Access",
    user: "sam.taylor",
    sourceIp: "198.51.100.22",
    sessionId: "sess-1003",
    outcome: "Failure",
    severity: "Critical",
    resource: "Admin Console",
    description:
      "Privileged resource access was denied and flagged for investigation.",
  },
  {
    id: "evt-011",
    timestamp: "2026-11-20T10:18:00Z",
    type: "Logout",
    user: "sam.taylor",
    sourceIp: "198.51.100.22",
    sessionId: "sess-1003",
    outcome: "Success",
    severity: "Low",
    resource: "Identity Portal",
    description: "User session ended.",
  },
  {
    id: "evt-012",
    timestamp: "2026-11-20T11:00:00Z",
    type: "Access",
    user: "alex.morgan",
    sourceIp: "10.0.0.12",
    sessionId: "sess-1004",
    outcome: "Success",
    severity: "Medium",
    resource: "Source Code Repository",
    description:
      "User accessed the Source Code Repository in a separate session.",
  },
];

export function filterEvents(events, filters = {}) {
  const {
    search = "",
    type = "All",
    outcome = "All",
    severity = "All",
  } = filters;

  const query = search.trim().toLowerCase();

  return events.filter((event) => {
    const matchesType = type === "All" || event.type === type;
    const matchesOutcome = outcome === "All" || event.outcome === outcome;
    const matchesSeverity = severity === "All" || event.severity === severity;

    const searchableText = [
      event.id,
      event.user,
      event.sourceIp,
      event.sessionId,
      event.resource,
      event.description,
    ]
      .join(" ")
      .toLowerCase();

    const matchesSearch = !query || searchableText.includes(query);

    return matchesType && matchesOutcome && matchesSeverity && matchesSearch;
  });
}

export function getCorrelatedEvents(events, sessionId) {
  if (!sessionId) return [];

  return events
    .filter((event) => event.sessionId === sessionId)
    .sort(
      (a, b) =>
        new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime(),
    );
}

const initialFilters = {
  search: "",
  type: "All",
  outcome: "All",
  severity: "All",
};

const palette = {
  Low: { color: "#166534", background: "#dcfce7" },
  Medium: { color: "#92400e", background: "#fef3c7" },
  High: { color: "#c2410c", background: "#ffedd5" },
  Critical: { color: "#b91c1c", background: "#fee2e2" },
};

const baseInputStyle = {
  width: "100%",
  boxSizing: "border-box",
  padding: "9px 10px",
  border: "1px solid #cbd5e1",
  borderRadius: "7px",
  background: "#fff",
  color: "#172033",
  fontSize: "13px",
};

const panelStyle = {
  background: "#fff",
  border: "1px solid #e2e8f0",
  borderRadius: "10px",
  padding: "16px",
};

function formatTimestamp(timestamp) {
  return (
    new Date(timestamp).toLocaleString("en-GB", {
      dateStyle: "medium",
      timeStyle: "medium",
      timeZone: "UTC",
    }) + " UTC"
  );
}

function Severity({ value }) {
  const style = palette[value] || palette.Low;

  return (
    <span
      style={{
        display: "inline-block",
        padding: "4px 8px",
        borderRadius: "20px",
        fontSize: "11px",
        fontWeight: 700,
        color: style.color,
        background: style.background,
      }}
    >
      {value}
    </span>
  );
}

function FilterField({ label, value, onChange, options, testId }) {
  return (
    <label
      style={{ display: "grid", gap: "6px", fontSize: "12px", fontWeight: 700 }}
    >
      {label}
      <select
        aria-label={label}
        data-testid={testId}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        style={baseInputStyle}
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </label>
  );
}

export function App() {
  const [filters, setFilters] = useState(initialFilters);
  const [selectedEventId, setSelectedEventId] = useState(null);

  const filteredEvents = useMemo(
    () => filterEvents(securityEvents, filters),
    [filters],
  );

  const selectedEvent =
    securityEvents.find((event) => event.id === selectedEventId) || null;

  const correlatedEvents = useMemo(
    () => getCorrelatedEvents(securityEvents, selectedEvent?.sessionId),
    [selectedEvent],
  );

  const updateFilter = (key, value) => {
    setFilters((current) => ({ ...current, [key]: value }));
  };

  const clearFilters = () => {
    setFilters(initialFilters);
  };

  const resetInvestigation = () => {
    setFilters(initialFilters);
    setSelectedEventId(null);
  };

  return (
    <main
      data-testid="security-investigation-console"
      style={{
        minHeight: "100vh",
        padding: "26px 20px",
        background: "#f5f7fb",
        color: "#172033",
        fontFamily: "Arial, sans-serif",
      }}
    >
      <div style={{ maxWidth: "1250px", margin: "0 auto" }}>
        <header style={{ marginBottom: "22px" }}>
          <p
            style={{
              margin: "0 0 6px",
              color: "#64748b",
              fontSize: "11px",
              fontWeight: 800,
              letterSpacing: "1.6px",
            }}
          >
            SECURITY OPERATIONS
          </p>
          <h1 style={{ margin: "0 0 8px", fontSize: "28px" }}>
            Security Event Investigation
          </h1>
          <p style={{ margin: 0, color: "#64748b", lineHeight: 1.5 }}>
            Explore security events, correlate sessions, and reconstruct
            incident activity.
          </p>
        </header>

        <section style={{ ...panelStyle, marginBottom: "16px" }}>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
              gap: "12px",
              alignItems: "end",
            }}
          >
            <label
              style={{
                display: "grid",
                gap: "6px",
                fontSize: "12px",
                fontWeight: 700,
              }}
            >
              Search events
              <input
                data-testid="event-search"
                aria-label="Search events"
                placeholder="Event, user, IP, session, resource..."
                value={filters.search}
                onChange={(event) => updateFilter("search", event.target.value)}
                style={baseInputStyle}
              />
            </label>

            <FilterField
              label="Event type"
              testId="event-type-filter"
              value={filters.type}
              onChange={(value) => updateFilter("type", value)}
              options={["All", "Login", "Logout", "Access"]}
            />

            <FilterField
              label="Outcome"
              testId="event-outcome-filter"
              value={filters.outcome}
              onChange={(value) => updateFilter("outcome", value)}
              options={["All", "Success", "Failure"]}
            />

            <FilterField
              label="Severity"
              testId="event-severity-filter"
              value={filters.severity}
              onChange={(value) => updateFilter("severity", value)}
              options={["All", "Low", "Medium", "High", "Critical"]}
            />

            <button
              type="button"
              data-testid="clear-filters"
              onClick={clearFilters}
              style={{
                ...baseInputStyle,
                cursor: "pointer",
                fontWeight: 700,
              }}
            >
              Clear filters
            </button>
          </div>
        </section>

        <section style={{ ...panelStyle, marginBottom: "16px" }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: "12px",
              flexWrap: "wrap",
              marginBottom: "14px",
            }}
          >
            <div>
              <h2 style={{ margin: "0 0 5px", fontSize: "17px" }}>
                Event explorer
              </h2>
              <p
                data-testid="event-count"
                style={{ margin: 0, color: "#64748b", fontSize: "12px" }}
              >
                {filteredEvents.length} of {securityEvents.length} events
              </p>
            </div>

            <button
              type="button"
              data-testid="reset-investigation"
              onClick={resetInvestigation}
              style={{
                ...baseInputStyle,
                width: "auto",
                cursor: "pointer",
                fontWeight: 700,
              }}
            >
              Reset investigation
            </button>
          </div>

          <div data-testid="event-list" style={{ overflowX: "auto" }}>
            {filteredEvents.length === 0 ? (
              <p
                data-testid="event-empty-state"
                style={{
                  padding: "24px 10px",
                  textAlign: "center",
                  color: "#64748b",
                }}
              >
                No events match the current filters.
              </p>
            ) : (
              <table
                style={{
                  width: "100%",
                  borderCollapse: "collapse",
                  textAlign: "left",
                  fontSize: "12px",
                  minWidth: "850px",
                }}
              >
                <thead>
                  <tr style={{ color: "#64748b", background: "#f8fafc" }}>
                    {[
                      "Timestamp (UTC)",
                      "Type",
                      "User",
                      "Source IP",
                      "Session",
                      "Outcome",
                      "Severity",
                    ].map((heading) => (
                      <th
                        key={heading}
                        style={{
                          padding: "11px 9px",
                          borderBottom: "1px solid #e2e8f0",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filteredEvents.map((event) => (
                    <tr
                      key={event.id}
                      style={{
                        background:
                          selectedEventId === event.id ? "#eff6ff" : "#fff",
                      }}
                    >
                      <td style={cellStyle}>
                        {formatTimestamp(event.timestamp)}
                      </td>
                      <td style={cellStyle}>{event.type}</td>
                      <td style={cellStyle}>{event.user}</td>
                      <td style={cellStyle}>{event.sourceIp}</td>
                      <td style={cellStyle}>{event.sessionId}</td>
                      <td style={cellStyle}>
                        <span
                          style={{
                            color:
                              event.outcome === "Failure"
                                ? "#b91c1c"
                                : "#166534",
                            fontWeight: 700,
                          }}
                        >
                          {event.outcome}
                        </span>
                      </td>
                      <td style={cellStyle}>
                        <Severity value={event.severity} />
                      </td>
                      <td style={cellStyle}>
                        <button
                          type="button"
                          data-testid={`event-row-${event.id}`}
                          aria-label={`Investigate ${event.id}`}
                          aria-pressed={selectedEventId === event.id}
                          onClick={() => setSelectedEventId(event.id)}
                          style={{
                            border: "1px solid #bfdbfe",
                            borderRadius: "6px",
                            padding: "6px 9px",
                            color: "#1d4ed8",
                            background: "#eff6ff",
                            cursor: "pointer",
                            fontWeight: 700,
                          }}
                        >
                          Investigate
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </section>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "minmax(240px, 0.8fr) minmax(300px, 1.2fr)",
            gap: "16px",
          }}
        >
          <section data-testid="session-details" style={panelStyle}>
            <h2 style={{ margin: "0 0 14px", fontSize: "17px" }}>
              Session correlation
            </h2>

            {!selectedEvent ? (
              <p
                style={{ color: "#64748b", fontSize: "13px", lineHeight: 1.6 }}
              >
                Select an event to inspect its session and related activity.
              </p>
            ) : (
              <>
                <div style={{ display: "grid", gap: "11px", fontSize: "13px" }}>
                  <Detail label="Session ID" value={selectedEvent.sessionId} />
                  <Detail label="User" value={selectedEvent.user} />
                  <Detail label="Source IP" value={selectedEvent.sourceIp} />
                  <Detail label="Selected event" value={selectedEvent.id} />
                  <Detail
                    label="Correlated events"
                    value={String(correlatedEvents.length)}
                    testId="correlated-event-count"
                  />
                </div>
                <p
                  style={{
                    color: "#64748b",
                    fontSize: "12px",
                    lineHeight: 1.5,
                    marginBottom: 0,
                  }}
                >
                  Correlation includes every event in this session, even when
                  those events are hidden by the active filters.
                </p>
              </>
            )}
          </section>

          <section data-testid="incident-timeline" style={panelStyle}>
            <h2 style={{ margin: "0 0 14px", fontSize: "17px" }}>
              Incident timeline
            </h2>

            {!selectedEvent ? (
              <p
                style={{ color: "#64748b", fontSize: "13px", lineHeight: 1.6 }}
              >
                The incident timeline will appear after you select an event.
              </p>
            ) : (
              <ol
                style={{
                  listStyle: "none",
                  padding: 0,
                  margin: 0,
                  display: "grid",
                  gap: "13px",
                }}
              >
                {correlatedEvents.map((event) => (
                  <li
                    key={event.id}
                    style={{
                      borderLeft: "3px solid",
                      borderColor:
                        event.outcome === "Failure" ? "#ef4444" : "#22c55e",
                      padding: "2px 0 4px 12px",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: "8px",
                        flexWrap: "wrap",
                      }}
                    >
                      <strong style={{ fontSize: "13px" }}>
                        {event.type} · {event.outcome}
                      </strong>
                      <Severity value={event.severity} />
                    </div>
                    <p
                      style={{
                        margin: "5px 0",
                        color: "#64748b",
                        fontSize: "11px",
                      }}
                    >
                      {formatTimestamp(event.timestamp)} · {event.id}
                    </p>
                    <p style={{ margin: 0, fontSize: "12px", lineHeight: 1.5 }}>
                      {event.description}
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}

const cellStyle = {
  padding: "11px 9px",
  borderBottom: "1px solid #edf0f5",
  whiteSpace: "nowrap",
};

function Detail({ label, value, testId }) {
  return (
    <div>
      <p style={{ color: "#64748b", fontSize: "11px", margin: "0 0 3px" }}>
        {label}
      </p>
      <strong data-testid={testId} style={{ overflowWrap: "anywhere" }}>
        {value}
      </strong>
    </div>
  );
}
