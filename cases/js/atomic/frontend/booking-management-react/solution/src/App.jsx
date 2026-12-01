import React, { useMemo, useState } from "react";

const NOW = new Date("2026-12-01T09:00:00");

const SLOT_DEFINITIONS = [
  { time: "08:00", label: "8:00 AM", capacity: 2 },
  { time: "10:00", label: "10:00 AM", capacity: 2 },
  { time: "11:00", label: "11:00 AM", capacity: 1 },
  { time: "12:00", label: "12:00 PM", capacity: 2 },
];

const initialBookings = [
  {
    id: "BK-1001",
    customer: "Alex Morgan",
    date: "2026-12-05",
    time: "10:00",
    status: "Confirmed",
    history: [{ label: "Booking created", detail: "Dec 1, 2026 · 10:00 AM" }],
  },
  {
    id: "BK-1002",
    customer: "Jordan Lee",
    date: "2026-12-05",
    time: "11:00",
    status: "Confirmed",
    history: [{ label: "Booking created", detail: "Dec 1, 2026 · 11:00 AM" }],
  },
  {
    id: "BK-1003",
    customer: "Taylor Reed",
    date: "2026-12-02",
    time: "08:00",
    status: "Confirmed",
    history: [{ label: "Booking created", detail: "Dec 1, 2026 · 8:00 AM" }],
  },
];

const initialCapacities = {
  "2026-12-02|08:00": 2,
  "2026-12-02|10:00": 2,
  "2026-12-02|11:00": 1,
  "2026-12-02|12:00": 2,
  "2026-12-05|08:00": 2,
  "2026-12-05|10:00": 2,
  "2026-12-05|11:00": 1,
  "2026-12-05|12:00": 2,
  "2026-12-06|08:00": 2,
  "2026-12-06|10:00": 2,
  "2026-12-06|11:00": 1,
  "2026-12-06|12:00": 2,
};

const keyFor = (date, time) => `${date}|${time}`;
const formatDate = (date) =>
  new Date(`${date}T12:00:00`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
const formatTime = (time) =>
  SLOT_DEFINITIONS.find((slot) => slot.time === time)?.label ?? time;
const isCancellationAllowed = (booking) =>
  new Date(`${booking.date}T${booking.time}:00`) - NOW > 24 * 60 * 60 * 1000;

const styles = {
  page: {
    minHeight: "100vh",
    background: "#f4f6fa",
    color: "#172033",
    padding: "32px 18px",
    fontFamily: "Inter, Arial, sans-serif",
  },
  container: { maxWidth: 1120, margin: "0 auto" },
  header: { marginBottom: 24 },
  eyebrow: {
    color: "#64748b",
    fontSize: 11,
    fontWeight: 700,
    letterSpacing: 1.4,
    textTransform: "uppercase",
  },
  heading: { fontSize: 30, margin: "7px 0", letterSpacing: -0.8 },
  subtitle: { color: "#64748b", margin: 0, fontSize: 14 },
  layout: {
    display: "grid",
    gridTemplateColumns: "minmax(250px, 0.85fr) minmax(0, 1.7fr)",
    gap: 18,
    alignItems: "start",
  },
  panel: {
    background: "#fff",
    border: "1px solid #e5eaf1",
    borderRadius: 14,
    padding: 20,
    boxShadow: "0 4px 18px rgba(20,35,60,.04)",
    marginBottom: 18,
  },
  sectionTitle: { fontSize: 16, margin: "0 0 14px" },
  muted: { color: "#64748b", fontSize: 12 },
  row: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 10,
    flexWrap: "wrap",
  },
  button: {
    border: 0,
    borderRadius: 8,
    padding: "10px 13px",
    background: "#4f63c8",
    color: "#fff",
    fontWeight: 700,
    cursor: "pointer",
    fontSize: 13,
  },
  secondary: {
    border: "1px solid #d8deea",
    borderRadius: 8,
    padding: "9px 12px",
    background: "#fff",
    color: "#334155",
    fontWeight: 700,
    cursor: "pointer",
    fontSize: 13,
  },
  danger: {
    border: 0,
    borderRadius: 8,
    padding: "9px 12px",
    background: "#b93838",
    color: "#fff",
    fontWeight: 700,
    cursor: "pointer",
    fontSize: 13,
  },
  field: { display: "grid", gap: 6, marginTop: 12 },
  label: { fontSize: 12, fontWeight: 700, color: "#334155" },
  input: {
    boxSizing: "border-box",
    width: "100%",
    border: "1px solid #cfd6e2",
    borderRadius: 8,
    padding: "10px 11px",
    background: "#fff",
    color: "#172033",
    fontSize: 14,
  },
  divider: { border: 0, borderTop: "1px solid #edf0f5", margin: "18px 0" },
  bookingButton: {
    width: "100%",
    border: "1px solid #e5eaf1",
    borderRadius: 9,
    background: "#fff",
    color: "#172033",
    padding: 12,
    marginBottom: 9,
    cursor: "pointer",
    textAlign: "left",
  },
  selected: { border: "1px solid #647ee8", background: "#f4f6ff" },
  badge: {
    display: "inline-block",
    borderRadius: 20,
    padding: "4px 8px",
    background: "#eef2ff",
    color: "#4358a8",
    fontSize: 10,
    fontWeight: 700,
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
    gap: 9,
    marginTop: 12,
  },
  slot: {
    border: "1px solid #dce3ed",
    borderRadius: 9,
    padding: 12,
    background: "#fff",
  },
  available: { borderColor: "#a8d8bd", background: "#f1faf5" },
  full: { borderColor: "#efc3c3", background: "#fff5f5" },
  notice: {
    border: "1px solid #cdd8f6",
    background: "#f5f7ff",
    color: "#344574",
    padding: 11,
    borderRadius: 9,
    marginTop: 12,
    fontSize: 13,
  },
  success: {
    border: "1px solid #b8e1cc",
    background: "#effaf4",
    color: "#17633e",
    padding: 11,
    borderRadius: 9,
    marginTop: 12,
    fontSize: 13,
  },
  error: { color: "#b42318", fontSize: 13, marginTop: 10 },
  timelineItem: {
    borderLeft: "2px solid #cbd5e1",
    padding: "2px 0 14px 13px",
    marginLeft: 5,
  },
  backdrop: {
    position: "fixed",
    inset: 0,
    background: "rgba(15,23,42,.48)",
    display: "grid",
    placeItems: "center",
    padding: 18,
    zIndex: 5,
  },
  dialog: {
    width: "min(420px, 100%)",
    boxSizing: "border-box",
    background: "#fff",
    borderRadius: 14,
    padding: 22,
  },
};

function App() {
  const [bookings, setBookings] = useState(initialBookings);
  const [capacities, setCapacities] = useState(initialCapacities);
  const [waitlist, setWaitlist] = useState([]);
  const [selectedId, setSelectedId] = useState("BK-1001");
  const [bookingDate, setBookingDate] = useState("2026-12-05");
  const [bookingTime, setBookingTime] = useState("10:00");
  const [customerName, setCustomerName] = useState("");
  const [rescheduleDate, setRescheduleDate] = useState("2026-12-06");
  const [rescheduleTime, setRescheduleTime] = useState("12:00");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [liveMessage, setLiveMessage] = useState("");

  const selectedBooking = bookings.find((booking) => booking.id === selectedId);

  const confirmedCount = (date, time, excludeId = null) =>
    bookings.filter(
      (booking) =>
        booking.id !== excludeId &&
        booking.date === date &&
        booking.time === time &&
        booking.status === "Confirmed",
    ).length;

  const capacityFor = (date, time) => capacities[keyFor(date, time)] ?? 0;

  const availableFor = (date, time, excludeId = null) =>
    Math.max(
      0,
      capacityFor(date, time) - confirmedCount(date, time, excludeId),
    );

  const selectedAvailable = useMemo(
    () => availableFor(bookingDate, bookingTime),
    [bookings, capacities, bookingDate, bookingTime],
  );

  const updateBooking = (id, updater) => {
    setBookings((current) =>
      current.map((booking) =>
        booking.id === id ? updater(booking) : booking,
      ),
    );
  };

  const selectBooking = (booking) => {
    setSelectedId(booking.id);
    setMessage("");
    setError("");
    setRescheduleDate(booking.date);
    setRescheduleTime(booking.time);
  };

  const addWaitlistEntry = (date, time, customer) => {
    const alreadyWaiting = waitlist.some(
      (entry) =>
        entry.date === date &&
        entry.time === time &&
        entry.customer.toLowerCase() === customer.toLowerCase(),
    );
    if (alreadyWaiting) {
      setError("This customer is already on the waitlist for that slot.");
      return;
    }

    const entry = {
      id: `WL-${String(waitlist.length + 1).padStart(4, "0")}`,
      customer,
      date,
      time,
      status: "Waitlisted",
    };
    setWaitlist((current) => [...current, entry]);
    setMessage(`${customer} was added to the waitlist.`);
    setError("");
  };

  const createBooking = (event) => {
    event.preventDefault();
    const name = customerName.trim();
    if (!name || !bookingDate || !bookingTime) {
      setError("Enter a customer name and choose a date and time.");
      return;
    }
    if (availableFor(bookingDate, bookingTime) <= 0) {
      setError("This time slot is full. Join the waitlist instead.");
      return;
    }

    const duplicate = bookings.some(
      (booking) =>
        booking.customer.toLowerCase() === name.toLowerCase() &&
        booking.date === bookingDate &&
        booking.time === bookingTime &&
        booking.status === "Confirmed",
    );
    if (duplicate) {
      setError("This customer already has a confirmed booking for this slot.");
      return;
    }

    const id = `BK-${1004 + bookings.length - initialBookings.length}`;
    const created = {
      id,
      customer: name,
      date: bookingDate,
      time: bookingTime,
      status: "Confirmed",
      history: [
        {
          label: "Booking created",
          detail: `${formatDate(bookingDate)} · ${formatTime(bookingTime)}`,
        },
      ],
    };
    setBookings((current) => [...current, created]);
    setSelectedId(id);
    setCustomerName("");
    setError("");
    setMessage(`Booking ${id} confirmed for ${name}.`);
  };

  const reschedule = () => {
    if (!selectedBooking || selectedBooking.status !== "Confirmed") return;
    if (
      selectedBooking.date === rescheduleDate &&
      selectedBooking.time === rescheduleTime
    ) {
      setError("Choose a different date or time to reschedule.");
      setMessage("");
      return;
    }
    if (availableFor(rescheduleDate, rescheduleTime, selectedBooking.id) <= 0) {
      setError("The selected slot is full. Choose another available slot.");
      setMessage("");
      return;
    }

    updateBooking(selectedBooking.id, (booking) => ({
      ...booking,
      date: rescheduleDate,
      time: rescheduleTime,
      history: [
        ...booking.history,
        {
          label: "Booking rescheduled",
          detail: `${formatDate(rescheduleDate)} · ${formatTime(rescheduleTime)}`,
        },
      ],
    }));
    setError("");
    setMessage(`Booking ${selectedBooking.id} was rescheduled.`);
  };

  const cancelBooking = () => {
    if (!selectedBooking || !isCancellationAllowed(selectedBooking)) return;

    const cancelled = {
      ...selectedBooking,
      status: "Cancelled",
      history: [
        ...selectedBooking.history,
        { label: "Booking cancelled", detail: "Cancellation confirmed" },
      ],
    };

    setBookings((current) =>
      current.map((booking) =>
        booking.id === selectedBooking.id ? cancelled : booking,
      ),
    );
    setDialogOpen(false);

    const nextEntry = waitlist.find(
      (entry) =>
        entry.date === selectedBooking.date &&
        entry.time === selectedBooking.time,
    );

    if (nextEntry) {
      const promoted = {
        id: `BK-${1004 + bookings.length - initialBookings.length}`,
        customer: nextEntry.customer,
        date: nextEntry.date,
        time: nextEntry.time,
        status: "Confirmed",
        history: [
          {
            label: "Promoted from waitlist",
            detail: "A place became available",
          },
        ],
      };
      setBookings((current) => [...current, promoted]);
      setWaitlist((current) =>
        current.filter((entry) => entry.id !== nextEntry.id),
      );
      setMessage(
        `${selectedBooking.id} cancelled. ${nextEntry.customer} was promoted from the waitlist.`,
      );
    } else {
      setMessage(
        `${selectedBooking.id} was cancelled. The slot is now available.`,
      );
    }
    setError("");
  };

  const joinWaitlist = () => {
    const name = customerName.trim();
    if (!name || !bookingDate || !bookingTime) {
      setError("Enter a customer name before joining the waitlist.");
      return;
    }
    if (availableFor(bookingDate, bookingTime) > 0) {
      setError("This slot has availability. Create a booking instead.");
      return;
    }
    addWaitlistEntry(bookingDate, bookingTime, name);
    setCustomerName("");
  };

  const simulateLiveUpdate = () => {
    const key = keyFor("2026-12-05", "10:00");
    setCapacities((current) => ({
      ...current,
      [key]: Math.max(confirmedCount("2026-12-05", "10:00"), 1),
    }));
    setLiveMessage(
      "Live update received: Dec 5 at 10:00 AM now has reduced capacity.",
    );
  };

  const canCancel =
    selectedBooking?.status === "Confirmed" &&
    isCancellationAllowed(selectedBooking);

  return (
    <main style={styles.page} data-testid="booking-dashboard">
      <div style={styles.container}>
        <header style={styles.header}>
          <div style={styles.eyebrow}>Reservations workspace</div>
          <h1 style={styles.heading}>Booking Management</h1>
          <p style={styles.subtitle}>
            Manage availability, reservations, rescheduling, and waitlists.
          </p>
        </header>

        <div style={styles.layout}>
          <aside>
            <section style={styles.panel}>
              <h2 style={styles.sectionTitle}>Create a reservation</h2>
              <form data-testid="booking-form" onSubmit={createBooking}>
                <div style={styles.field}>
                  <label style={styles.label} htmlFor="customer-name">
                    Customer name
                  </label>
                  <input
                    id="customer-name"
                    data-testid="customer-name"
                    style={styles.input}
                    value={customerName}
                    onChange={(event) => {
                      setCustomerName(event.target.value);
                      setError("");
                    }}
                    placeholder="Enter customer name"
                  />
                </div>
                <div style={styles.field}>
                  <label style={styles.label} htmlFor="booking-date">
                    Booking date
                  </label>
                  <input
                    id="booking-date"
                    data-testid="booking-date"
                    type="date"
                    min="2026-12-01"
                    max="2026-12-31"
                    style={styles.input}
                    value={bookingDate}
                    onChange={(event) => {
                      setBookingDate(event.target.value);
                      setError("");
                    }}
                  />
                </div>
                <div style={styles.field}>
                  <label style={styles.label} htmlFor="booking-time">
                    Available time
                  </label>
                  <select
                    id="booking-time"
                    data-testid="booking-time"
                    style={styles.input}
                    value={bookingTime}
                    onChange={(event) => {
                      setBookingTime(event.target.value);
                      setError("");
                    }}
                  >
                    {SLOT_DEFINITIONS.map((slot) => (
                      <option key={slot.time} value={slot.time}>
                        {slot.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div style={styles.notice}>
                  {selectedAvailable} seat(s) available for this slot.
                </div>

                <div style={{ ...styles.row, marginTop: 12 }}>
                  <button
                    type="submit"
                    data-testid="create-booking"
                    style={styles.button}
                    disabled={selectedAvailable <= 0}
                  >
                    Confirm booking
                  </button>
                  {selectedAvailable <= 0 && (
                    <button
                      type="button"
                      data-testid="join-waitlist"
                      style={styles.secondary}
                      onClick={joinWaitlist}
                    >
                      Join waitlist
                    </button>
                  )}
                </div>
              </form>
              {error && (
                <div role="alert" style={styles.error}>
                  {error}
                </div>
              )}
              {message && (
                <div role="status" style={styles.success}>
                  {message}
                </div>
              )}
            </section>

            <section style={styles.panel}>
              <div style={styles.row}>
                <h2 style={styles.sectionTitle}>Waitlist</h2>
                <span style={styles.badge}>{waitlist.length} waiting</span>
              </div>
              <div data-testid="waitlist">
                {waitlist.length === 0 ? (
                  <p style={styles.muted}>No customers are waiting.</p>
                ) : (
                  waitlist.map((entry) => (
                    <div
                      key={entry.id}
                      style={{
                        ...styles.row,
                        padding: "9px 0",
                        borderBottom: "1px solid #edf0f5",
                      }}
                    >
                      <div>
                        <strong style={{ fontSize: 13 }}>
                          {entry.customer}
                        </strong>
                        <div style={styles.muted}>
                          {formatDate(entry.date)} · {formatTime(entry.time)}
                        </div>
                      </div>
                      <span style={styles.badge}>Waitlisted</span>
                    </div>
                  ))
                )}
              </div>
            </section>
          </aside>

          <section>
            <section style={styles.panel}>
              <div style={styles.row}>
                <div>
                  <h2 style={{ ...styles.sectionTitle, marginBottom: 4 }}>
                    Availability
                  </h2>
                  <p style={styles.muted}>
                    Capacity updates are reflected immediately.
                  </p>
                </div>
                <button
                  type="button"
                  data-testid="refresh-availability"
                  style={styles.secondary}
                  onClick={simulateLiveUpdate}
                >
                  Simulate live update
                </button>
              </div>
              <div data-testid="availability-grid" style={styles.grid}>
                {SLOT_DEFINITIONS.map((slot) => {
                  const capacity = capacityFor(bookingDate, slot.time);
                  const booked = confirmedCount(bookingDate, slot.time);
                  const available = Math.max(0, capacity - booked);
                  return (
                    <div
                      key={slot.time}
                      style={{
                        ...styles.slot,
                        ...(available > 0 ? styles.available : styles.full),
                      }}
                    >
                      <div style={styles.row}>
                        <strong>{slot.label}</strong>
                        <span style={styles.badge}>
                          {available > 0 ? "Available" : "Full"}
                        </span>
                      </div>
                      <div style={{ ...styles.muted, marginTop: 8 }}>
                        {available} of {capacity} seats available
                      </div>
                    </div>
                  );
                })}
              </div>
              {liveMessage && (
                <div role="status" style={styles.success}>
                  {liveMessage}
                </div>
              )}
            </section>

            <section style={styles.panel}>
              <h2 style={styles.sectionTitle}>Reservations</h2>
              <div data-testid="booking-list">
                {bookings.map((booking) => (
                  <button
                    key={booking.id}
                    type="button"
                    style={{
                      ...styles.bookingButton,
                      ...(selectedId === booking.id ? styles.selected : {}),
                    }}
                    aria-pressed={selectedId === booking.id}
                    onClick={() => selectBooking(booking)}
                  >
                    <div style={styles.row}>
                      <strong>
                        {booking.id} · {booking.customer}
                      </strong>
                      <span style={styles.badge}>{booking.status}</span>
                    </div>
                    <div style={{ ...styles.muted, marginTop: 7 }}>
                      {formatDate(booking.date)} · {formatTime(booking.time)}
                    </div>
                  </button>
                ))}
              </div>
            </section>

            {selectedBooking && (
              <section style={styles.panel} data-testid="booking-details">
                <div style={styles.row}>
                  <div>
                    <div style={styles.eyebrow}>Selected reservation</div>
                    <h2 style={{ margin: "5px 0", fontSize: 21 }}>
                      {selectedBooking.id}
                    </h2>
                  </div>
                  <span style={styles.badge}>{selectedBooking.status}</span>
                </div>
                <p style={{ fontSize: 14, marginBottom: 4 }}>
                  {selectedBooking.customer}
                </p>
                <p style={styles.muted}>
                  {formatDate(selectedBooking.date)} ·{" "}
                  {formatTime(selectedBooking.time)}
                </p>

                {selectedBooking.status === "Confirmed" && (
                  <>
                    <hr style={styles.divider} />
                    <h3 style={styles.sectionTitle}>Reschedule booking</h3>
                    <div style={styles.field}>
                      <label style={styles.label} htmlFor="reschedule-date">
                        New date
                      </label>
                      <input
                        id="reschedule-date"
                        data-testid="reschedule-date"
                        type="date"
                        min="2026-12-01"
                        max="2026-12-31"
                        style={styles.input}
                        value={rescheduleDate}
                        onChange={(event) =>
                          setRescheduleDate(event.target.value)
                        }
                      />
                    </div>
                    <div style={styles.field}>
                      <label style={styles.label} htmlFor="reschedule-time">
                        New time
                      </label>
                      <select
                        id="reschedule-time"
                        data-testid="reschedule-time"
                        style={styles.input}
                        value={rescheduleTime}
                        onChange={(event) =>
                          setRescheduleTime(event.target.value)
                        }
                      >
                        {SLOT_DEFINITIONS.map((slot) => (
                          <option key={slot.time} value={slot.time}>
                            {slot.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <button
                      type="button"
                      data-testid="reschedule-booking"
                      style={{ ...styles.button, marginTop: 12 }}
                      onClick={reschedule}
                    >
                      Save new time
                    </button>

                    <hr style={styles.divider} />
                    <div style={styles.row}>
                      <div>
                        <h3 style={{ ...styles.sectionTitle, marginBottom: 4 }}>
                          Cancellation
                        </h3>
                        <p style={styles.muted}>
                          {canCancel
                            ? "This booking is outside the 24-hour cancellation window."
                            : "This booking is within the 24-hour cancellation window."}
                        </p>
                      </div>
                      <button
                        type="button"
                        data-testid="cancel-booking"
                        style={{
                          ...styles.danger,
                          ...(canCancel
                            ? {}
                            : { opacity: 0.45, cursor: "not-allowed" }),
                        }}
                        disabled={!canCancel}
                        onClick={() => setDialogOpen(true)}
                      >
                        Cancel booking
                      </button>
                    </div>
                  </>
                )}

                <hr style={styles.divider} />
                <h3 style={styles.sectionTitle}>Booking timeline</h3>
                <div data-testid="booking-timeline">
                  {selectedBooking.history.map((entry, index) => (
                    <div
                      key={`${entry.label}-${index}`}
                      style={styles.timelineItem}
                    >
                      <strong style={{ fontSize: 13 }}>{entry.label}</strong>
                      <div style={styles.muted}>{entry.detail}</div>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </section>
        </div>
      </div>

      {dialogOpen && selectedBooking && (
        <div style={styles.backdrop}>
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="cancellation-title"
            data-testid="cancellation-dialog"
            style={styles.dialog}
          >
            <h2 id="cancellation-title" style={{ marginTop: 0 }}>
              Cancel {selectedBooking.id}?
            </h2>
            <p style={{ color: "#64748b", fontSize: 14, lineHeight: 1.6 }}>
              This will release the reserved capacity. If someone is waiting for
              this slot, the earliest waitlisted customer will be promoted.
            </p>
            <div style={{ ...styles.row, justifyContent: "flex-end" }}>
              <button
                type="button"
                style={styles.secondary}
                onClick={() => setDialogOpen(false)}
              >
                Keep booking
              </button>
              <button
                type="button"
                data-testid="confirm-cancellation"
                style={styles.danger}
                onClick={cancelBooking}
              >
                Confirm cancellation
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}

export { App };
