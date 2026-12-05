import React, { useEffect, useMemo, useState } from "react";

const STORAGE_KEY = "mitii-support-desk-v1";

const agents = ["Alex Morgan", "Jamie Lee", "Taylor Kim"];

const seedTickets = [
  {
    id: "SUP-1042",
    title: "Unable to access my account",
    description: "I am unable to sign in after resetting my password.",
    requester: "Jordan Smith",
    assignee: "Alex Morgan",
    priority: "High",
    status: "Open",
    createdAt: "2026-11-28T09:30:00.000Z",
    updatedAt: "2026-11-29T10:15:00.000Z",
    attachments: [],
    comments: [
      {
        id: "comment-1",
        author: "Jordan Smith",
        body: "I have tried resetting my password twice.",
        createdAt: "2026-11-28T10:00:00.000Z",
        attachments: [],
      },
    ],
    activities: [
      {
        id: "activity-1",
        actor: "Jordan Smith",
        action: "created this ticket",
        createdAt: "2026-11-28T09:30:00.000Z",
      },
      {
        id: "activity-2",
        actor: "Alex Morgan",
        action: "changed status to Open",
        createdAt: "2026-11-29T10:15:00.000Z",
      },
    ],
  },
  {
    id: "SUP-1041",
    title: "Invoice download is not working",
    description: "The invoice download button does not respond.",
    requester: "Morgan Davis",
    assignee: "Jamie Lee",
    priority: "Urgent",
    status: "Pending",
    createdAt: "2026-11-27T08:00:00.000Z",
    updatedAt: "2026-11-29T11:00:00.000Z",
    attachments: [],
    comments: [],
    activities: [
      {
        id: "activity-3",
        actor: "Morgan Davis",
        action: "created this ticket",
        createdAt: "2026-11-27T08:00:00.000Z",
      },
    ],
  },
  {
    id: "SUP-1040",
    title: "Request to update billing details",
    description: "Please help me update the billing address.",
    requester: "Casey Brown",
    assignee: "Taylor Kim",
    priority: "Low",
    status: "Resolved",
    createdAt: "2026-11-26T07:30:00.000Z",
    updatedAt: "2026-11-28T13:20:00.000Z",
    attachments: [],
    comments: [],
    activities: [
      {
        id: "activity-4",
        actor: "Casey Brown",
        action: "created this ticket",
        createdAt: "2026-11-26T07:30:00.000Z",
      },
      {
        id: "activity-5",
        actor: "Taylor Kim",
        action: "changed status to Resolved",
        createdAt: "2026-11-28T13:20:00.000Z",
      },
    ],
  },
];

const seedNotifications = [
  {
    id: "notification-1",
    message: "SUP-1042 was assigned to Alex Morgan",
    ticketId: "SUP-1042",
    read: false,
    createdAt: "2026-11-29T10:15:00.000Z",
  },
  {
    id: "notification-2",
    message: "New comment on SUP-1041",
    ticketId: "SUP-1041",
    read: false,
    createdAt: "2026-11-29T11:00:00.000Z",
  },
];

function createInitialState() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      if (
        parsed &&
        Array.isArray(parsed.tickets) &&
        Array.isArray(parsed.notifications)
      ) {
        return parsed;
      }
    }
  } catch {
    // Invalid persisted data falls back to the initial state.
  }

  return {
    tickets: seedTickets,
    notifications: seedNotifications,
    nextTicketNumber: 1043,
  };
}

function createId(prefix) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function formatDate(value) {
  return new Date(value).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function getFileMetadata(files) {
  return Array.from(files || []).map((file) => ({
    id: createId("file"),
    name: file.name,
    type: file.type || "application/octet-stream",
    size: file.size,
  }));
}

const styles = {
  page: {
    minHeight: "100vh",
    background: "#f4f6fa",
    color: "#172033",
    fontFamily: "Inter, system-ui, sans-serif",
    padding: 24,
  },
  shell: { maxWidth: 1440, margin: "0 auto" },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 16,
    flexWrap: "wrap",
    marginBottom: 24,
  },
  muted: { color: "#697386", fontSize: 13 },
  panel: {
    background: "#fff",
    border: "1px solid #e5e9f0",
    borderRadius: 12,
    padding: 18,
  },
  button: {
    border: 0,
    borderRadius: 8,
    padding: "10px 14px",
    background: "#3157d5",
    color: "#fff",
    cursor: "pointer",
    fontWeight: 600,
  },
  secondaryButton: {
    border: "1px solid #d8deea",
    borderRadius: 8,
    padding: "9px 12px",
    background: "#fff",
    color: "#26334d",
    cursor: "pointer",
  },
  input: {
    width: "100%",
    boxSizing: "border-box",
    border: "1px solid #d8deea",
    borderRadius: 8,
    padding: "10px 12px",
    background: "#fff",
    color: "#172033",
  },
  label: {
    display: "block",
    fontSize: 13,
    fontWeight: 600,
    marginBottom: 6,
  },
  field: { marginBottom: 14 },
  layout: {
    display: "grid",
    gridTemplateColumns: "minmax(280px, 0.85fr) minmax(420px, 1.65fr)",
    gap: 18,
    alignItems: "start",
  },
  ticketRow: {
    width: "100%",
    textAlign: "left",
    padding: 13,
    border: "1px solid #e7eaf0",
    borderRadius: 9,
    background: "#fff",
    cursor: "pointer",
    color: "#172033",
  },
  badge: {
    display: "inline-block",
    borderRadius: 20,
    padding: "4px 8px",
    fontSize: 11,
    fontWeight: 700,
    background: "#eef1f7",
    color: "#48546a",
  },
  sectionTitle: { fontSize: 14, margin: "0 0 12px" },
  divider: { border: 0, borderTop: "1px solid #edf0f5", margin: "18px 0" },
};

export function App() {
  const [data, setData] = useState(createInitialState);
  const [role, setRole] = useState("Admin");
  const [selectedId, setSelectedId] = useState("SUP-1042");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [priorityFilter, setPriorityFilter] = useState("All");
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [ticketForm, setTicketForm] = useState({
    title: "",
    description: "",
    priority: "Medium",
    attachments: [],
  });
  const [commentText, setCommentText] = useState("");
  const [commentAttachments, setCommentAttachments] = useState([]);
  const [error, setError] = useState("");

  const canManage = role === "Agent" || role === "Admin";
  const selectedTicket =
    data.tickets.find((ticket) => ticket.id === selectedId) || null;

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Keep the current in-memory session usable if storage is unavailable.
    }
  }, [data]);

  const unreadCount = data.notifications.filter(
    (notification) => !notification.read,
  ).length;

  const filteredTickets = useMemo(() => {
    const query = search.trim().toLowerCase();

    return data.tickets.filter((ticket) => {
      const matchesSearch =
        !query ||
        [ticket.id, ticket.title, ticket.requester, ticket.assignee].some(
          (value) => value.toLowerCase().includes(query),
        );

      const matchesStatus =
        statusFilter === "All" || ticket.status === statusFilter;
      const matchesPriority =
        priorityFilter === "All" || ticket.priority === priorityFilter;

      return matchesSearch && matchesStatus && matchesPriority;
    });
  }, [data.tickets, search, statusFilter, priorityFilter]);

  function addNotification(ticketId, message) {
    setData((current) => ({
      ...current,
      notifications: [
        {
          id: createId("notification"),
          ticketId,
          message,
          read: false,
          createdAt: new Date().toISOString(),
        },
        ...current.notifications,
      ],
    }));
  }

  function updateTicket(ticketId, updater, activityText) {
    if (!canManage) return;

    const now = new Date().toISOString();

    setData((current) => ({
      ...current,
      tickets: current.tickets.map((ticket) => {
        if (ticket.id !== ticketId) return ticket;

        const updated = updater(ticket);
        return {
          ...updated,
          updatedAt: now,
          activities: [
            {
              id: createId("activity"),
              actor: role,
              action: activityText,
              createdAt: now,
            },
            ...updated.activities,
          ],
        };
      }),
    }));

    addNotification(ticketId, `${ticketId}: ${activityText}`);
  }

  function handleCreateTicket(event) {
    event.preventDefault();
    setError("");

    if (!ticketForm.title.trim() || !ticketForm.description.trim()) {
      setError("Enter both a subject and a description.");
      return;
    }

    const now = new Date().toISOString();
    const id = `SUP-${data.nextTicketNumber}`;

    const ticket = {
      id,
      title: ticketForm.title.trim(),
      description: ticketForm.description.trim(),
      requester: role === "Customer" ? "Current Customer" : `${role} User`,
      assignee: "Unassigned",
      priority: ticketForm.priority,
      status: "New",
      createdAt: now,
      updatedAt: now,
      attachments: ticketForm.attachments,
      comments: [],
      activities: [
        {
          id: createId("activity"),
          actor: role,
          action: "created this ticket",
          createdAt: now,
        },
      ],
    };

    setData((current) => ({
      ...current,
      tickets: [ticket, ...current.tickets],
      nextTicketNumber: current.nextTicketNumber + 1,
      notifications: [
        {
          id: createId("notification"),
          ticketId: id,
          message: `${id} was created`,
          read: false,
          createdAt: now,
        },
        ...current.notifications,
      ],
    }));

    setSelectedId(id);
    setTicketForm({
      title: "",
      description: "",
      priority: "Medium",
      attachments: [],
    });
    setShowCreateForm(false);
  }

  function handleAddComment(event) {
    event.preventDefault();
    if (!selectedTicket || !commentText.trim()) return;

    const now = new Date().toISOString();
    const comment = {
      id: createId("comment"),
      author: role === "Customer" ? "Current Customer" : `${role} User`,
      body: commentText.trim(),
      createdAt: now,
      attachments: commentAttachments,
    };

    setData((current) => ({
      ...current,
      tickets: current.tickets.map((ticket) =>
        ticket.id === selectedId
          ? {
              ...ticket,
              updatedAt: now,
              comments: [...ticket.comments, comment],
              activities: [
                {
                  id: createId("activity"),
                  actor: comment.author,
                  action: "added a comment",
                  createdAt: now,
                },
                ...ticket.activities,
              ],
            }
          : ticket,
      ),
      notifications: [
        {
          id: createId("notification"),
          ticketId: selectedId,
          message: `New comment on ${selectedId}`,
          read: false,
          createdAt: now,
        },
        ...current.notifications,
      ],
    }));

    setCommentText("");
    setCommentAttachments([]);
  }

  function handleAssign(event) {
    const assignee = event.target.value;
    updateTicket(
      selectedId,
      (ticket) => ({ ...ticket, assignee }),
      `assigned ticket to ${assignee}`,
    );
  }

  function handlePriorityChange(event) {
    const priority = event.target.value;
    updateTicket(
      selectedId,
      (ticket) => ({ ...ticket, priority }),
      `changed priority to ${priority}`,
    );
  }

  function handleStatusChange(event) {
    const status = event.target.value;
    updateTicket(
      selectedId,
      (ticket) => ({ ...ticket, status }),
      `changed status to ${status}`,
    );
  }

  function markNotificationsRead() {
    setData((current) => ({
      ...current,
      notifications: current.notifications.map((notification) => ({
        ...notification,
        read: true,
      })),
    }));
  }

  function clearFilters() {
    setSearch("");
    setStatusFilter("All");
    setPriorityFilter("All");
  }

  function renderAttachments(attachments) {
    if (!attachments?.length) return null;

    return (
      <ul data-testid="attachment-list" style={{ paddingLeft: 18 }}>
        {attachments.map((file) => (
          <li key={file.id}>
            {file.name} <span style={styles.muted}>({file.size} bytes)</span>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <main data-testid="support-desk" style={styles.page}>
      <div style={styles.shell}>
        <header style={styles.header}>
          <div>
            <p style={{ ...styles.muted, margin: "0 0 5px" }}>
              CUSTOMER OPERATIONS
            </p>
            <h1 style={{ margin: 0, fontSize: 27 }}>Support Desk</h1>
            <p style={styles.muted}>
              Manage requests, collaborate, and resolve customer issues.
            </p>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <label>
              <span style={styles.label}>View as</span>
              <select
                data-testid="role-selector"
                aria-label="View as role"
                style={styles.input}
                value={role}
                onChange={(event) => setRole(event.target.value)}
              >
                <option>Customer</option>
                <option>Agent</option>
                <option>Admin</option>
              </select>
            </label>
            <button
              type="button"
              style={styles.button}
              data-testid="new-ticket-toggle"
              onClick={() => {
                setShowCreateForm((visible) => !visible);
                setError("");
              }}
            >
              + New ticket
            </button>
          </div>
        </header>

        <section
          data-testid="notification-center"
          style={{ ...styles.panel, marginBottom: 18 }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 12,
            }}
          >
            <div>
              <strong>Notifications</strong>
              <span
                data-testid="notification-count"
                style={{ ...styles.badge, marginLeft: 9 }}
              >
                {unreadCount} unread
              </span>
            </div>
            <button
              type="button"
              data-testid="mark-notifications-read"
              style={styles.secondaryButton}
              onClick={markNotificationsRead}
              disabled={unreadCount === 0}
            >
              Mark all as read
            </button>
          </div>
          <div style={{ marginTop: 10 }}>
            {data.notifications.length === 0 ? (
              <p style={styles.muted}>No notifications yet.</p>
            ) : (
              data.notifications.slice(0, 5).map((notification) => (
                <div
                  key={notification.id}
                  data-testid="notification-item"
                  style={{
                    padding: "8px 0",
                    borderTop: "1px solid #edf0f5",
                    display: "flex",
                    justifyContent: "space-between",
                    gap: 12,
                    opacity: notification.read ? 0.55 : 1,
                  }}
                >
                  <span>{notification.message}</span>
                  <span style={styles.muted}>
                    {notification.read ? "Read" : "Unread"}
                  </span>
                </div>
              ))
            )}
          </div>
        </section>

        {showCreateForm && (
          <form
            data-testid="ticket-form"
            onSubmit={handleCreateTicket}
            style={{ ...styles.panel, marginBottom: 18 }}
          >
            <h2 style={styles.sectionTitle}>Create support ticket</h2>
            <div style={styles.field}>
              <label style={styles.label} htmlFor="ticket-title">
                Subject
              </label>
              <input
                id="ticket-title"
                data-testid="ticket-title"
                style={styles.input}
                value={ticketForm.title}
                onChange={(event) =>
                  setTicketForm((current) => ({
                    ...current,
                    title: event.target.value,
                  }))
                }
                placeholder="Briefly describe the issue"
              />
            </div>
            <div style={styles.field}>
              <label style={styles.label} htmlFor="ticket-description">
                Description
              </label>
              <textarea
                id="ticket-description"
                data-testid="ticket-description"
                style={{ ...styles.input, minHeight: 90, resize: "vertical" }}
                value={ticketForm.description}
                onChange={(event) =>
                  setTicketForm((current) => ({
                    ...current,
                    description: event.target.value,
                  }))
                }
                placeholder="Provide details about the issue"
              />
            </div>
            <div style={styles.field}>
              <label style={styles.label} htmlFor="ticket-priority">
                Priority
              </label>
              <select
                id="ticket-priority"
                data-testid="ticket-priority"
                style={styles.input}
                value={ticketForm.priority}
                onChange={(event) =>
                  setTicketForm((current) => ({
                    ...current,
                    priority: event.target.value,
                  }))
                }
              >
                {["Low", "Medium", "High", "Urgent"].map((priority) => (
                  <option key={priority}>{priority}</option>
                ))}
              </select>
            </div>
            <div style={styles.field}>
              <label style={styles.label} htmlFor="ticket-files">
                Attachments
              </label>
              <input
                id="ticket-files"
                data-testid="ticket-attachment-input"
                type="file"
                multiple
                onChange={(event) =>
                  setTicketForm((current) => ({
                    ...current,
                    attachments: getFileMetadata(event.target.files),
                  }))
                }
              />
              <ul data-testid="ticket-attachment-list">
                {ticketForm.attachments.map((file) => (
                  <li key={file.id}>{file.name}</li>
                ))}
              </ul>
            </div>
            {error && <p role="alert">{error}</p>}
            <div style={{ display: "flex", gap: 8 }}>
              <button
                type="submit"
                data-testid="create-ticket"
                style={styles.button}
              >
                Create ticket
              </button>
              <button
                type="button"
                style={styles.secondaryButton}
                onClick={() => setShowCreateForm(false)}
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        <div style={styles.layout}>
          <aside style={styles.panel}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <h2 style={styles.sectionTitle}>Tickets</h2>
              <span style={styles.muted}>{filteredTickets.length} results</span>
            </div>

            <div style={styles.field}>
              <label style={styles.label} htmlFor="ticket-search">
                Search
              </label>
              <input
                id="ticket-search"
                data-testid="ticket-search"
                style={styles.input}
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search tickets..."
              />
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 8,
                marginBottom: 10,
              }}
            >
              <label>
                <span style={styles.label}>Status</span>
                <select
                  data-testid="status-filter"
                  aria-label="Filter by status"
                  style={styles.input}
                  value={statusFilter}
                  onChange={(event) => setStatusFilter(event.target.value)}
                >
                  {["All", "New", "Open", "Pending", "Resolved", "Closed"].map(
                    (status) => (
                      <option key={status}>{status}</option>
                    ),
                  )}
                </select>
              </label>
              <label>
                <span style={styles.label}>Priority</span>
                <select
                  data-testid="priority-filter"
                  aria-label="Filter by priority"
                  style={styles.input}
                  value={priorityFilter}
                  onChange={(event) => setPriorityFilter(event.target.value)}
                >
                  {["All", "Low", "Medium", "High", "Urgent"].map(
                    (priority) => (
                      <option key={priority}>{priority}</option>
                    ),
                  )}
                </select>
              </label>
            </div>

            <button
              type="button"
              data-testid="clear-filters"
              style={styles.secondaryButton}
              onClick={clearFilters}
            >
              Clear filters
            </button>

            <div
              data-testid="ticket-list"
              style={{ display: "grid", gap: 9, marginTop: 14 }}
            >
              {filteredTickets.length === 0 ? (
                <p style={styles.muted}>No tickets match your filters.</p>
              ) : (
                filteredTickets.map((ticket) => (
                  <button
                    type="button"
                    key={ticket.id}
                    data-testid="ticket-item"
                    aria-pressed={selectedId === ticket.id}
                    onClick={() => setSelectedId(ticket.id)}
                    style={{
                      ...styles.ticketRow,
                      borderColor:
                        selectedId === ticket.id ? "#3157d5" : "#e7eaf0",
                      background: selectedId === ticket.id ? "#f3f6ff" : "#fff",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        gap: 8,
                      }}
                    >
                      <strong>{ticket.id}</strong>
                      <span style={styles.badge}>{ticket.priority}</span>
                    </div>
                    <p style={{ margin: "8px 0 5px", fontWeight: 600 }}>
                      {ticket.title}
                    </p>
                    <p style={styles.muted}>
                      {ticket.requester} · {ticket.status}
                    </p>
                    <p style={{ ...styles.muted, marginBottom: 0 }}>
                      Assigned to {ticket.assignee}
                    </p>
                  </button>
                ))
              )}
            </div>
          </aside>

          <section
            data-testid="active-ticket"
            style={{ display: "grid", gap: 18 }}
          >
            {!selectedTicket ? (
              <div style={styles.panel}>
                <h2>Select a ticket</h2>
                <p style={styles.muted}>
                  Choose a ticket from the list to view its details.
                </p>
              </div>
            ) : (
              <>
                <article style={styles.panel}>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      gap: 12,
                      flexWrap: "wrap",
                    }}
                  >
                    <div>
                      <p style={styles.muted}>{selectedTicket.id}</p>
                      <h2 style={{ margin: "4px 0 8px" }}>
                        {selectedTicket.title}
                      </h2>
                      <p style={styles.muted}>
                        Submitted by {selectedTicket.requester}
                      </p>
                    </div>
                    <div
                      style={{ display: "flex", gap: 7, alignItems: "start" }}
                    >
                      <span style={styles.badge}>{selectedTicket.status}</span>
                      <span style={styles.badge}>
                        {selectedTicket.priority}
                      </span>
                    </div>
                  </div>

                  <p>{selectedTicket.description}</p>

                  {renderAttachments(selectedTicket.attachments)}

                  <hr style={styles.divider} />

                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns:
                        "repeat(auto-fit, minmax(180px, 1fr))",
                      gap: 12,
                    }}
                  >
                    <label>
                      <span style={styles.label}>Assignee</span>
                      <select
                        data-testid="ticket-assignee"
                        aria-label="Ticket assignee"
                        style={styles.input}
                        value={selectedTicket.assignee}
                        disabled={!canManage}
                        onChange={handleAssign}
                      >
                        <option>Unassigned</option>
                        {agents.map((agent) => (
                          <option key={agent}>{agent}</option>
                        ))}
                      </select>
                    </label>
                    <label>
                      <span style={styles.label}>Priority</span>
                      <select
                        data-testid="ticket-priority-control"
                        aria-label="Ticket priority"
                        style={styles.input}
                        value={selectedTicket.priority}
                        disabled={!canManage}
                        onChange={handlePriorityChange}
                      >
                        {["Low", "Medium", "High", "Urgent"].map((priority) => (
                          <option key={priority}>{priority}</option>
                        ))}
                      </select>
                    </label>
                    <label>
                      <span style={styles.label}>Status</span>
                      <select
                        data-testid="ticket-status"
                        aria-label="Ticket status"
                        style={styles.input}
                        value={selectedTicket.status}
                        disabled={!canManage}
                        onChange={handleStatusChange}
                      >
                        {["New", "Open", "Pending", "Resolved", "Closed"].map(
                          (status) => (
                            <option key={status}>{status}</option>
                          ),
                        )}
                      </select>
                    </label>
                  </div>
                </article>

                <section style={styles.panel}>
                  <h2 style={styles.sectionTitle}>Conversation</h2>
                  <div
                    data-testid="comment-list"
                    style={{ display: "grid", gap: 10 }}
                  >
                    {selectedTicket.comments.length === 0 ? (
                      <p style={styles.muted}>No comments yet.</p>
                    ) : (
                      selectedTicket.comments.map((comment) => (
                        <article
                          key={comment.id}
                          style={{
                            padding: 12,
                            borderRadius: 9,
                            background: "#f6f8fb",
                          }}
                        >
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              gap: 8,
                            }}
                          >
                            <strong>{comment.author}</strong>
                            <span style={styles.muted}>
                              {formatDate(comment.createdAt)}
                            </span>
                          </div>
                          <p>{comment.body}</p>
                          {renderAttachments(comment.attachments)}
                        </article>
                      ))
                    )}
                  </div>

                  <form onSubmit={handleAddComment} style={{ marginTop: 16 }}>
                    <div style={styles.field}>
                      <label style={styles.label} htmlFor="comment-input">
                        Add a comment
                      </label>
                      <textarea
                        id="comment-input"
                        data-testid="comment-input"
                        style={{ ...styles.input, minHeight: 75 }}
                        value={commentText}
                        onChange={(event) => setCommentText(event.target.value)}
                        placeholder="Write a reply..."
                      />
                    </div>
                    <div style={styles.field}>
                      <label
                        style={styles.label}
                        htmlFor="comment-attachment-input"
                      >
                        Attach files
                      </label>
                      <input
                        id="comment-attachment-input"
                        data-testid="comment-attachment-input"
                        type="file"
                        multiple
                        onChange={(event) =>
                          setCommentAttachments(
                            getFileMetadata(event.target.files),
                          )
                        }
                      />
                      <ul data-testid="comment-attachment-list">
                        {commentAttachments.map((file) => (
                          <li key={file.id}>{file.name}</li>
                        ))}
                      </ul>
                    </div>
                    <button
                      type="submit"
                      data-testid="send-comment"
                      style={styles.button}
                      disabled={!commentText.trim()}
                    >
                      Send comment
                    </button>
                  </form>
                </section>

                <section style={styles.panel}>
                  <h2 style={styles.sectionTitle}>Activity timeline</h2>
                  <div
                    data-testid="activity-timeline"
                    style={{
                      display: "grid",
                      gap: 12,
                      borderLeft: "2px solid #e2e7f0",
                      paddingLeft: 15,
                    }}
                  >
                    {[...selectedTicket.activities]
                      .sort(
                        (a, b) => new Date(b.createdAt) - new Date(a.createdAt),
                      )
                      .map((activity) => (
                        <div key={activity.id}>
                          <strong>{activity.actor}</strong>{" "}
                          <span>{activity.action}</span>
                          <p style={styles.muted}>
                            {formatDate(activity.createdAt)}
                          </p>
                        </div>
                      ))}
                  </div>
                </section>
              </>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
