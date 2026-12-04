import React, { useMemo, useState } from "react";

const initialIncidents = [
  {
    id: "INC-2401",
    title: "Payment authorization failures",
    description: "Authorization requests are intermittently failing.",
    severity: "Critical",
    status: "Investigating",
    service: "payment-api",
    owner: "Maya Chen",
    responders: ["Alex Morgan", "Priya Shah"],
    createdAt: "2026-12-02 09:14",
    timeline: [
      {
        id: "evt-1",
        message: "Incident created by Maya Chen",
        time: "09:14",
      },
      {
        id: "evt-2",
        message: "Severity set to Critical",
        time: "09:15",
      },
      {
        id: "evt-3",
        message: "Alex Morgan assigned as responder",
        time: "09:18",
      },
      {
        id: "evt-4",
        message: "Status changed to Investigating",
        time: "09:21",
      },
    ],
    logs: [
      {
        id: "log-1",
        severity: "ERROR",
        service: "payment-api",
        message: "Authorization provider returned HTTP 503",
        time: "09:20:14",
      },
      {
        id: "log-2",
        severity: "WARN",
        service: "payment-api",
        message: "Retry threshold approaching for transaction TX-8812",
        time: "09:19:42",
      },
    ],
    traces: [
      {
        id: "trc-a921",
        operation: "POST /payments/authorize",
        duration: "2,410 ms",
      },
      {
        id: "trc-a922",
        operation: "POST /provider/authorize",
        duration: "2,180 ms",
      },
    ],
    review: null,
  },
  {
    id: "INC-2402",
    title: "Elevated checkout latency",
    description: "Checkout requests are taking longer than expected.",
    severity: "High",
    status: "Open",
    service: "checkout-service",
    owner: "Jordan Lee",
    responders: ["Sam Rivera"],
    createdAt: "2026-12-02 08:42",
    timeline: [
      {
        id: "evt-5",
        message: "Incident created by Jordan Lee",
        time: "08:42",
      },
    ],
    logs: [
      {
        id: "log-3",
        severity: "WARN",
        service: "checkout-service",
        message: "P95 request latency exceeded 1,500 ms",
        time: "08:41:20",
      },
    ],
    traces: [
      {
        id: "trc-b207",
        operation: "POST /checkout",
        duration: "1,820 ms",
      },
    ],
    review: null,
  },
  {
    id: "INC-2403",
    title: "Inventory synchronization delayed",
    description: "Inventory updates are delayed for several locations.",
    severity: "Medium",
    status: "Mitigated",
    service: "inventory-service",
    owner: "Priya Shah",
    responders: ["Alex Morgan"],
    createdAt: "2026-12-01 16:30",
    timeline: [
      {
        id: "evt-6",
        message: "Incident created by Priya Shah",
        time: "16:30",
      },
      {
        id: "evt-7",
        message: "Status changed to Mitigated",
        time: "17:05",
      },
    ],
    logs: [
      {
        id: "log-4",
        severity: "INFO",
        service: "inventory-service",
        message: "Synchronization queue returned to normal",
        time: "17:03:10",
      },
    ],
    traces: [
      {
        id: "trc-c330",
        operation: "POST /inventory/sync",
        duration: "620 ms",
      },
    ],
    review: null,
  },
];

const responders = [
  "Alex Morgan",
  "Priya Shah",
  "Sam Rivera",
  "Jordan Lee",
  "Maya Chen",
];

const owners = [
  "Maya Chen",
  "Jordan Lee",
  "Priya Shah",
  "Alex Morgan",
  "Sam Rivera",
];

const transitions = {
  Open: "Investigating",
  Investigating: "Mitigated",
  Mitigated: "Resolved",
  Resolved: null,
};

const severityColors = {
  Critical: { color: "#b42318", background: "#fee4e2" },
  High: { color: "#b54708", background: "#ffead5" },
  Medium: { color: "#936b12", background: "#fff4cc" },
  Low: { color: "#175cd3", background: "#dbeafe" },
};

const statusColors = {
  Open: "#64748b",
  Investigating: "#2563eb",
  Mitigated: "#b7791f",
  Resolved: "#16845b",
};

const panelStyle = {
  background: "#ffffff",
  border: "1px solid #e2e8f0",
  borderRadius: 12,
  padding: 16,
};

const inputStyle = {
  width: "100%",
  boxSizing: "border-box",
  padding: "10px 11px",
  border: "1px solid #cbd5e1",
  borderRadius: 7,
  fontSize: 13,
  background: "#fff",
  color: "#17243a",
};

const buttonStyle = {
  border: 0,
  borderRadius: 7,
  padding: "9px 13px",
  background: "#2459c5",
  color: "#fff",
  fontSize: 12,
  fontWeight: 700,
  cursor: "pointer",
};

function nextTimestamp() {
  return new Date().toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function Badge({ children, color, background }) {
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        padding: "4px 8px",
        borderRadius: 20,
        fontSize: 10,
        fontWeight: 750,
        color,
        background,
        whiteSpace: "nowrap",
      }}
    >
      {children}
    </span>
  );
}

function Field({ label, children }) {
  return (
    <label style={{ display: "grid", gap: 6, fontSize: 11, fontWeight: 700 }}>
      <span>{label}</span>
      {children}
    </label>
  );
}

export function App() {
  const [incidents, setIncidents] = useState(initialIncidents);
  const [selectedId, setSelectedId] = useState("INC-2401");
  const [notifications, setNotifications] = useState([
    {
      id: "notification-1",
      message: "INC-2401 assigned to Maya Chen",
      time: "09:14",
      read: false,
    },
    {
      id: "notification-2",
      message: "INC-2401 severity marked Critical",
      time: "09:15",
      read: false,
    },
    {
      id: "notification-3",
      message: "INC-2402 created",
      time: "08:42",
      read: true,
    },
  ]);

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [createError, setCreateError] = useState("");
  const [createForm, setCreateForm] = useState({
    title: "",
    description: "",
    severity: "High",
    service: "",
    owner: "Maya Chen",
  });

  const [responderChoice, setResponderChoice] = useState("");
  const [reviewForm, setReviewForm] = useState({
    summary: "",
    rootCause: "",
    preventiveAction: "",
  });
  const [reviewError, setReviewError] = useState("");

  const selectedIncident = incidents.find(
    (incident) => incident.id === selectedId,
  );

  const unreadCount = notifications.filter(
    (notification) => !notification.read,
  ).length;

  const incidentCounts = useMemo(
    () => ({
      total: incidents.length,
      open: incidents.filter((item) => item.status !== "Resolved").length,
      critical: incidents.filter(
        (item) => item.severity === "Critical" && item.status !== "Resolved",
      ).length,
    }),
    [incidents],
  );

  function updateIncident(id, updater) {
    setIncidents((current) =>
      current.map((incident) =>
        incident.id === id ? updater(incident) : incident,
      ),
    );
  }

  function addNotification(message) {
    setNotifications((current) => [
      {
        id: `notification-${Date.now()}-${current.length}`,
        message,
        time: nextTimestamp(),
        read: false,
      },
      ...current,
    ]);
  }

  function addTimelineEvent(incident, message) {
    return [
      ...incident.timeline,
      {
        id: `evt-${Date.now()}-${incident.timeline.length}`,
        message,
        time: nextTimestamp(),
      },
    ];
  }

  function createIncident(event) {
    event.preventDefault();

    if (
      !createForm.title.trim() ||
      !createForm.description.trim() ||
      !createForm.service.trim()
    ) {
      setCreateError("Title, description, and service are required.");
      return;
    }

    const id = `INC-${2404 + incidents.length - initialIncidents.length}`;
    const time = nextTimestamp();

    const incident = {
      id,
      title: createForm.title.trim(),
      description: createForm.description.trim(),
      severity: createForm.severity,
      status: "Open",
      service: createForm.service.trim(),
      owner: createForm.owner,
      responders: [],
      createdAt: `2026-12-02 ${time}`,
      timeline: [
        {
          id: `evt-${Date.now()}`,
          message: `Incident created by ${createForm.owner}`,
          time,
        },
      ],
      logs: [],
      traces: [],
      review: null,
    };

    setIncidents((current) => [incident, ...current]);
    setSelectedId(id);
    addNotification(`${id} created and assigned to ${createForm.owner}`);
    setCreateForm({
      title: "",
      description: "",
      severity: "High",
      service: "",
      owner: "Maya Chen",
    });
    setCreateError("");
    setShowCreateForm(false);
  }

  function changeOwner(owner) {
    if (!selectedIncident || owner === selectedIncident.owner) return;

    updateIncident(selectedIncident.id, (incident) => ({
      ...incident,
      owner,
      timeline: addTimelineEvent(
        incident,
        `Owner changed from ${incident.owner} to ${owner}`,
      ),
    }));

    addNotification(`${selectedIncident.id} owner changed to ${owner}`);
  }

  function assignResponder() {
    if (
      !selectedIncident ||
      !responderChoice ||
      selectedIncident.responders.includes(responderChoice)
    ) {
      return;
    }

    updateIncident(selectedIncident.id, (incident) => ({
      ...incident,
      responders: [...incident.responders, responderChoice],
      timeline: addTimelineEvent(
        incident,
        `${responderChoice} assigned as responder`,
      ),
    }));

    addNotification(`${responderChoice} assigned to ${selectedIncident.id}`);
    setResponderChoice("");
  }

  function removeResponder(name) {
    if (!selectedIncident) return;

    updateIncident(selectedIncident.id, (incident) => ({
      ...incident,
      responders: incident.responders.filter((person) => person !== name),
      timeline: addTimelineEvent(incident, `${name} removed from responders`),
    }));

    addNotification(`${name} removed from ${selectedIncident.id}`);
  }

  function transitionStatus() {
    if (!selectedIncident) return;

    const nextStatus = transitions[selectedIncident.status];
    if (!nextStatus) return;

    updateIncident(selectedIncident.id, (incident) => ({
      ...incident,
      status: nextStatus,
      timeline: addTimelineEvent(
        incident,
        `Status changed from ${incident.status} to ${nextStatus}`,
      ),
    }));

    addNotification(`${selectedIncident.id} moved to ${nextStatus}`);
    setReviewForm({
      summary: "",
      rootCause: "",
      preventiveAction: "",
    });
    setReviewError("");
  }

  function submitReview(event) {
    event.preventDefault();

    if (!selectedIncident || selectedIncident.status !== "Resolved") return;

    if (
      !reviewForm.summary.trim() ||
      !reviewForm.rootCause.trim() ||
      !reviewForm.preventiveAction.trim()
    ) {
      setReviewError("Complete all resolution review fields.");
      return;
    }

    if (selectedIncident.review) return;

    const review = {
      ...reviewForm,
      submittedAt: nextTimestamp(),
    };

    updateIncident(selectedIncident.id, (incident) => ({
      ...incident,
      review,
      timeline: addTimelineEvent(incident, "Resolution review submitted"),
    }));

    addNotification(`Resolution review submitted for ${selectedIncident.id}`);
    setReviewError("");
  }

  function markNotificationRead(id) {
    setNotifications((current) =>
      current.map((notification) =>
        notification.id === id ? { ...notification, read: true } : notification,
      ),
    );
  }

  return (
    <main
      data-testid="incident-management-console"
      style={{
        minHeight: "100vh",
        background: "#f3f6fb",
        color: "#17243a",
        fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif",
        padding: "24px clamp(14px, 3vw, 36px) 40px",
        boxSizing: "border-box",
      }}
    >
      <div style={{ maxWidth: 1480, margin: "0 auto" }}>
        <header
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 16,
            flexWrap: "wrap",
            marginBottom: 20,
          }}
        >
          <div>
            <div
              style={{
                color: "#64748b",
                fontSize: 10,
                fontWeight: 800,
                letterSpacing: 1.5,
              }}
            >
              PLATFORM OPERATIONS / RESPONSE
            </div>
            <h1 style={{ fontSize: 29, margin: "7px 0 4px" }}>
              Incident Management
            </h1>
            <p style={{ margin: 0, color: "#64748b", fontSize: 12 }}>
              Coordinate response, investigate signals, and review resolutions
            </p>
          </div>

          <button
            type="button"
            style={buttonStyle}
            onClick={() => setShowCreateForm((value) => !value)}
          >
            {showCreateForm ? "Close form" : "+ Create incident"}
          </button>
        </header>

        <section
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
            gap: 12,
            marginBottom: 16,
          }}
        >
          {[
            ["Total incidents", incidentCounts.total],
            ["Active incidents", incidentCounts.open],
            ["Critical incidents", incidentCounts.critical],
            ["Unread notifications", unreadCount],
          ].map(([label, value]) => (
            <div key={label} style={panelStyle}>
              <div style={{ color: "#64748b", fontSize: 11 }}>{label}</div>
              <div style={{ fontSize: 25, fontWeight: 800, marginTop: 7 }}>
                {value}
              </div>
            </div>
          ))}
        </section>

        {showCreateForm && (
          <form
            onSubmit={createIncident}
            style={{ ...panelStyle, marginBottom: 16 }}
          >
            <h2 style={{ fontSize: 16, margin: "0 0 14px" }}>
              Create incident
            </h2>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
                gap: 12,
              }}
            >
              <Field label="Incident title">
                <input
                  data-testid="incident-create-title"
                  aria-label="Incident title"
                  style={inputStyle}
                  value={createForm.title}
                  onChange={(event) =>
                    setCreateForm({
                      ...createForm,
                      title: event.target.value,
                    })
                  }
                />
              </Field>

              <Field label="Description">
                <input
                  data-testid="incident-create-description"
                  aria-label="Incident description"
                  style={inputStyle}
                  value={createForm.description}
                  onChange={(event) =>
                    setCreateForm({
                      ...createForm,
                      description: event.target.value,
                    })
                  }
                />
              </Field>

              <Field label="Severity">
                <select
                  data-testid="incident-create-severity"
                  aria-label="Incident severity"
                  style={inputStyle}
                  value={createForm.severity}
                  onChange={(event) =>
                    setCreateForm({
                      ...createForm,
                      severity: event.target.value,
                    })
                  }
                >
                  {["Critical", "High", "Medium", "Low"].map((severity) => (
                    <option key={severity}>{severity}</option>
                  ))}
                </select>
              </Field>

              <Field label="Service">
                <input
                  data-testid="incident-create-service"
                  aria-label="Incident service"
                  style={inputStyle}
                  value={createForm.service}
                  onChange={(event) =>
                    setCreateForm({
                      ...createForm,
                      service: event.target.value,
                    })
                  }
                />
              </Field>

              <Field label="Owner">
                <select
                  data-testid="incident-create-owner"
                  aria-label="Incident owner"
                  style={inputStyle}
                  value={createForm.owner}
                  onChange={(event) =>
                    setCreateForm({
                      ...createForm,
                      owner: event.target.value,
                    })
                  }
                >
                  {owners.map((owner) => (
                    <option key={owner}>{owner}</option>
                  ))}
                </select>
              </Field>
            </div>

            {createError && (
              <p role="alert" style={{ color: "#b42318", fontSize: 12 }}>
                {createError}
              </p>
            )}

            <button
              type="submit"
              data-testid="create-incident-button"
              style={{ ...buttonStyle, marginTop: 14 }}
            >
              Create incident
            </button>
          </form>
        )}

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "minmax(270px, 0.8fr) minmax(0, 2fr)",
            gap: 16,
            alignItems: "start",
          }}
        >
          <section style={panelStyle}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 12,
              }}
            >
              <h2 style={{ fontSize: 15, margin: 0 }}>Incidents</h2>
              <span style={{ color: "#64748b", fontSize: 11 }}>
                {incidents.length} records
              </span>
            </div>

            <div
              data-testid="incident-list"
              style={{ display: "grid", gap: 8 }}
            >
              {incidents.map((incident) => (
                <button
                  type="button"
                  key={incident.id}
                  onClick={() => {
                    setSelectedId(incident.id);
                    setReviewError("");
                  }}
                  aria-pressed={selectedId === incident.id}
                  style={{
                    textAlign: "left",
                    border:
                      selectedId === incident.id
                        ? "1px solid #4677d5"
                        : "1px solid #e2e8f0",
                    background: selectedId === incident.id ? "#f0f5ff" : "#fff",
                    borderRadius: 9,
                    padding: 11,
                    cursor: "pointer",
                    color: "#17243a",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      gap: 6,
                      alignItems: "center",
                    }}
                  >
                    <strong style={{ fontSize: 11 }}>{incident.id}</strong>
                    <Badge {...severityColors[incident.severity]}>
                      {incident.severity}
                    </Badge>
                  </div>
                  <div
                    style={{
                      fontSize: 12,
                      fontWeight: 750,
                      margin: "7px 0",
                    }}
                  >
                    {incident.title}
                  </div>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      gap: 6,
                      color: "#64748b",
                      fontSize: 10,
                    }}
                  >
                    <span>{incident.owner}</span>
                    <span style={{ color: statusColors[incident.status] }}>
                      {incident.status}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </section>

          {selectedIncident && (
            <div style={{ display: "grid", gap: 14 }}>
              <section data-testid="incident-detail" style={panelStyle}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    gap: 12,
                    flexWrap: "wrap",
                  }}
                >
                  <div>
                    <div
                      style={{
                        color: "#64748b",
                        fontSize: 10,
                        fontWeight: 800,
                      }}
                    >
                      {selectedIncident.id} · {selectedIncident.service}
                    </div>
                    <h2 style={{ fontSize: 19, margin: "6px 0" }}>
                      {selectedIncident.title}
                    </h2>
                    <p
                      style={{
                        margin: 0,
                        color: "#64748b",
                        fontSize: 12,
                      }}
                    >
                      {selectedIncident.description}
                    </p>
                  </div>
                  <Badge {...severityColors[selectedIncident.severity]}>
                    {selectedIncident.severity}
                  </Badge>
                </div>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
                    gap: 12,
                    marginTop: 18,
                  }}
                >
                  <Field label="Incident owner">
                    <select
                      data-testid="incident-owner"
                      aria-label="Incident owner"
                      style={inputStyle}
                      value={selectedIncident.owner}
                      onChange={(event) => changeOwner(event.target.value)}
                    >
                      {owners.map((owner) => (
                        <option key={owner}>{owner}</option>
                      ))}
                    </select>
                  </Field>

                  <Field label="Incident status">
                    <div data-testid="incident-status">
                      <Badge
                        color="#fff"
                        background={statusColors[selectedIncident.status]}
                      >
                        {selectedIncident.status}
                      </Badge>
                    </div>
                    {transitions[selectedIncident.status] && (
                      <button
                        type="button"
                        data-testid="transition-status-button"
                        style={{ ...buttonStyle, marginTop: 6 }}
                        onClick={transitionStatus}
                      >
                        Move to {transitions[selectedIncident.status]}
                      </button>
                    )}
                  </Field>
                </div>

                <div style={{ marginTop: 16 }}>
                  <div
                    style={{
                      fontSize: 11,
                      fontWeight: 800,
                      marginBottom: 8,
                    }}
                  >
                    Responders
                  </div>
                  <div
                    data-testid="responder-list"
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      gap: 7,
                      marginBottom: 10,
                    }}
                  >
                    {selectedIncident.responders.length === 0 && (
                      <span style={{ color: "#64748b", fontSize: 11 }}>
                        No responders assigned
                      </span>
                    )}
                    {selectedIncident.responders.map((person) => (
                      <span
                        key={person}
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 7,
                          border: "1px solid #dbe3ee",
                          borderRadius: 20,
                          padding: "5px 8px",
                          fontSize: 11,
                        }}
                      >
                        {person}
                        <button
                          type="button"
                          aria-label={`Remove ${person}`}
                          onClick={() => removeResponder(person)}
                          style={{
                            border: 0,
                            background: "transparent",
                            color: "#b42318",
                            cursor: "pointer",
                            padding: 0,
                            fontWeight: 800,
                          }}
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>

                  <div style={{ display: "flex", gap: 8, maxWidth: 430 }}>
                    <select
                      data-testid="responder-select"
                      aria-label="Choose responder"
                      style={inputStyle}
                      value={responderChoice}
                      onChange={(event) =>
                        setResponderChoice(event.target.value)
                      }
                    >
                      <option value="">Select responder</option>
                      {responders
                        .filter(
                          (person) =>
                            !selectedIncident.responders.includes(person),
                        )
                        .map((person) => (
                          <option key={person}>{person}</option>
                        ))}
                    </select>
                    <button
                      type="button"
                      data-testid="assign-responder-button"
                      style={buttonStyle}
                      disabled={!responderChoice}
                      onClick={assignResponder}
                    >
                      Assign
                    </button>
                  </div>
                </div>
              </section>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
                  gap: 14,
                }}
              >
                <section style={panelStyle}>
                  <h3 style={{ fontSize: 13, margin: "0 0 12px" }}>
                    Event timeline
                  </h3>
                  <div
                    data-testid="incident-timeline"
                    style={{
                      display: "grid",
                      gap: 12,
                      borderLeft: "2px solid #dbe5f1",
                      marginLeft: 5,
                      paddingLeft: 13,
                    }}
                  >
                    {selectedIncident.timeline.map((event) => (
                      <div key={event.id}>
                        <div style={{ fontSize: 11, fontWeight: 650 }}>
                          {event.message}
                        </div>
                        <div
                          style={{
                            color: "#64748b",
                            fontSize: 10,
                            marginTop: 3,
                          }}
                        >
                          {event.time}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                <section style={panelStyle}>
                  <h3 style={{ fontSize: 13, margin: "0 0 12px" }}>
                    Related logs
                  </h3>
                  <div
                    data-testid="related-logs"
                    style={{ display: "grid", gap: 10 }}
                  >
                    {selectedIncident.logs.length === 0 && (
                      <p style={{ color: "#64748b", fontSize: 11 }}>
                        No related logs available.
                      </p>
                    )}
                    {selectedIncident.logs.map((log) => (
                      <div
                        key={log.id}
                        style={{
                          borderBottom: "1px solid #edf1f6",
                          paddingBottom: 8,
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            gap: 8,
                          }}
                        >
                          <strong style={{ fontSize: 10 }}>
                            {log.severity} · {log.service}
                          </strong>
                          <span style={{ color: "#64748b", fontSize: 10 }}>
                            {log.time}
                          </span>
                        </div>
                        <p
                          style={{
                            margin: "5px 0 0",
                            fontSize: 11,
                            color: "#475569",
                          }}
                        >
                          {log.message}
                        </p>
                      </div>
                    ))}
                  </div>
                </section>

                <section style={panelStyle}>
                  <h3 style={{ fontSize: 13, margin: "0 0 12px" }}>
                    Related traces
                  </h3>
                  <div
                    data-testid="related-traces"
                    style={{ display: "grid", gap: 9 }}
                  >
                    {selectedIncident.traces.length === 0 && (
                      <p style={{ color: "#64748b", fontSize: 11 }}>
                        No related traces available.
                      </p>
                    )}
                    {selectedIncident.traces.map((trace) => (
                      <div
                        key={trace.id}
                        style={{
                          background: "#f8fafc",
                          borderRadius: 7,
                          padding: 9,
                        }}
                      >
                        <div
                          style={{
                            color: "#2459c5",
                            fontSize: 10,
                            fontWeight: 800,
                          }}
                        >
                          {trace.id}
                        </div>
                        <div style={{ fontSize: 11, margin: "4px 0" }}>
                          {trace.operation}
                        </div>
                        <div style={{ color: "#64748b", fontSize: 10 }}>
                          Duration: {trace.duration}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              </div>

              {selectedIncident.status === "Resolved" && (
                <section data-testid="resolution-review" style={panelStyle}>
                  <h3 style={{ fontSize: 14, margin: "0 0 5px" }}>
                    Resolution review
                  </h3>
                  <p
                    style={{
                      color: "#64748b",
                      fontSize: 11,
                      margin: "0 0 14px",
                    }}
                  >
                    Document the outcome, root cause, and preventive action.
                  </p>

                  {selectedIncident.review ? (
                    <div
                      data-testid="saved-resolution-review"
                      style={{
                        background: "#f0fdf4",
                        border: "1px solid #bbebcb",
                        borderRadius: 9,
                        padding: 12,
                      }}
                    >
                      <Badge color="#16845b" background="#dcfce7">
                        Review submitted
                      </Badge>
                      <p style={{ fontSize: 12 }}>
                        <strong>Summary:</strong>{" "}
                        {selectedIncident.review.summary}
                      </p>
                      <p style={{ fontSize: 12 }}>
                        <strong>Root cause:</strong>{" "}
                        {selectedIncident.review.rootCause}
                      </p>
                      <p style={{ fontSize: 12 }}>
                        <strong>Preventive action:</strong>{" "}
                        {selectedIncident.review.preventiveAction}
                      </p>
                      <p
                        style={{
                          fontSize: 10,
                          color: "#64748b",
                          marginBottom: 0,
                        }}
                      >
                        Submitted at {selectedIncident.review.submittedAt}
                      </p>
                    </div>
                  ) : (
                    <form
                      onSubmit={submitReview}
                      style={{ display: "grid", gap: 11 }}
                    >
                      <Field label="Resolution summary">
                        <textarea
                          data-testid="resolution-summary"
                          aria-label="Resolution summary"
                          style={{ ...inputStyle, minHeight: 65 }}
                          value={reviewForm.summary}
                          onChange={(event) =>
                            setReviewForm({
                              ...reviewForm,
                              summary: event.target.value,
                            })
                          }
                        />
                      </Field>

                      <Field label="Root cause">
                        <textarea
                          data-testid="resolution-root-cause"
                          aria-label="Root cause"
                          style={{ ...inputStyle, minHeight: 65 }}
                          value={reviewForm.rootCause}
                          onChange={(event) =>
                            setReviewForm({
                              ...reviewForm,
                              rootCause: event.target.value,
                            })
                          }
                        />
                      </Field>

                      <Field label="Preventive action">
                        <textarea
                          data-testid="resolution-preventive-action"
                          aria-label="Preventive action"
                          style={{ ...inputStyle, minHeight: 65 }}
                          value={reviewForm.preventiveAction}
                          onChange={(event) =>
                            setReviewForm({
                              ...reviewForm,
                              preventiveAction: event.target.value,
                            })
                          }
                        />
                      </Field>

                      {reviewError && (
                        <p
                          role="alert"
                          style={{ color: "#b42318", fontSize: 12 }}
                        >
                          {reviewError}
                        </p>
                      )}

                      <button
                        type="submit"
                        data-testid="submit-resolution-review"
                        style={{ ...buttonStyle, justifySelf: "start" }}
                      >
                        Submit resolution review
                      </button>
                    </form>
                  )}
                </section>
              )}
            </div>
          )}
        </div>

        <section style={{ ...panelStyle, marginTop: 16 }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 12,
            }}
          >
            <h2 style={{ fontSize: 14, margin: 0 }}>Notifications</h2>
            <span
              data-testid="unread-notification-count"
              style={{ color: "#64748b", fontSize: 11 }}
            >
              {unreadCount} unread
            </span>
          </div>

          <div
            data-testid="notification-list"
            style={{ display: "grid", gap: 8 }}
          >
            {notifications.map((notification) => (
              <div
                key={notification.id}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 12,
                  borderBottom: "1px solid #edf1f6",
                  padding: "8px 0",
                }}
              >
                <div>
                  <div
                    style={{
                      fontSize: 11,
                      fontWeight: notification.read ? 500 : 750,
                    }}
                  >
                    {notification.message}
                  </div>
                  <div
                    style={{
                      color: "#64748b",
                      fontSize: 10,
                      marginTop: 3,
                    }}
                  >
                    {notification.time} ·{" "}
                    {notification.read ? "Read" : "Unread"}
                  </div>
                </div>
                {!notification.read && (
                  <button
                    type="button"
                    onClick={() => markNotificationRead(notification.id)}
                    style={{
                      ...buttonStyle,
                      padding: "6px 9px",
                      whiteSpace: "nowrap",
                    }}
                  >
                    Mark read
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
