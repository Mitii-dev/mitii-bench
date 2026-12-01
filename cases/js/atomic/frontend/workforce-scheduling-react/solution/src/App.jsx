import React, { useMemo, useState } from "react";

const TODAY = "2026-12-01";

const EMPLOYEES = ["Maya Chen", "Liam Patel", "Ava Brooks", "Noah Kim"];

const UNAVAILABLE = {
  "Maya Chen": ["2026-12-03"],
  "Liam Patel": ["2026-12-04"],
  "Ava Brooks": [],
  "Noah Kim": [],
};

const INITIAL_SHIFTS = [
  {
    id: "SH-1001",
    employee: "Maya Chen",
    date: "2026-12-02",
    start: "09:00",
    end: "17:00",
    breakMinutes: 60,
    status: "Approved",
  },
  {
    id: "SH-1002",
    employee: "Liam Patel",
    date: "2026-12-02",
    start: "13:00",
    end: "21:00",
    breakMinutes: 30,
    status: "Approved",
  },
  {
    id: "SH-1003",
    employee: "Ava Brooks",
    date: "2026-12-03",
    start: "09:00",
    end: "17:00",
    breakMinutes: 60,
    status: "Pending",
  },
  {
    id: "SH-1004",
    employee: "Noah Kim",
    date: "2026-12-02",
    start: "17:00",
    end: "21:00",
    breakMinutes: 0,
    status: "Approved",
  },
];

const INITIAL_SWAPS = [];

const toMinutes = (time) => {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
};

const overlaps = (startA, endA, startB, endB) =>
  toMinutes(startA) < toMinutes(endB) && toMinutes(startB) < toMinutes(endA);

const durationHours = (shift) =>
  Math.max(
    0,
    (toMinutes(shift.end) -
      toMinutes(shift.start) -
      Number(shift.breakMinutes)) /
      60,
  );

const hoursLabel = (hours) => `${hours.toFixed(2)} hrs`;

const dateLabel = (date) =>
  new Date(`${date}T12:00:00`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

const styles = {
  page: {
    minHeight: "100vh",
    padding: "30px 18px",
    background: "#f4f6fa",
    color: "#172033",
    fontFamily: "Inter, Arial, sans-serif",
  },
  container: { maxWidth: 1160, margin: "0 auto" },
  header: { marginBottom: 24 },
  eyebrow: {
    color: "#64748b",
    fontSize: 11,
    fontWeight: 700,
    letterSpacing: 1.4,
    textTransform: "uppercase",
  },
  heading: { fontSize: 30, margin: "7px 0", letterSpacing: -0.8 },
  subtitle: { color: "#64748b", fontSize: 14, margin: 0 },
  grid: {
    display: "grid",
    gridTemplateColumns: "minmax(0, 1.5fr) minmax(280px, .8fr)",
    gap: 18,
    alignItems: "start",
  },
  panel: {
    background: "#fff",
    border: "1px solid #e5eaf1",
    borderRadius: 13,
    padding: 19,
    marginBottom: 18,
    boxShadow: "0 4px 18px rgba(20,35,60,.04)",
  },
  title: { fontSize: 16, margin: "0 0 14px" },
  muted: { color: "#64748b", fontSize: 12 },
  row: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 10,
    flexWrap: "wrap",
  },
  field: { display: "grid", gap: 6, marginTop: 11 },
  label: { color: "#334155", fontSize: 12, fontWeight: 700 },
  input: {
    boxSizing: "border-box",
    width: "100%",
    border: "1px solid #cfd6e2",
    borderRadius: 8,
    padding: "10px 11px",
    background: "#fff",
    color: "#172033",
    fontSize: 13,
  },
  button: {
    border: 0,
    borderRadius: 8,
    padding: "9px 12px",
    background: "#4f63c8",
    color: "#fff",
    fontSize: 12,
    fontWeight: 700,
    cursor: "pointer",
  },
  secondary: {
    border: "1px solid #d8deea",
    borderRadius: 8,
    padding: "8px 11px",
    background: "#fff",
    color: "#334155",
    fontSize: 12,
    fontWeight: 700,
    cursor: "pointer",
  },
  danger: {
    border: 0,
    borderRadius: 8,
    padding: "8px 11px",
    background: "#b93838",
    color: "#fff",
    fontSize: 12,
    fontWeight: 700,
    cursor: "pointer",
  },
  divider: { border: 0, borderTop: "1px solid #edf0f5", margin: "17px 0" },
  badge: {
    display: "inline-block",
    borderRadius: 20,
    padding: "4px 8px",
    background: "#eef2ff",
    color: "#4358a8",
    fontSize: 10,
    fontWeight: 700,
  },
  item: {
    border: "1px solid #e7ebf2",
    borderRadius: 9,
    padding: 12,
    marginBottom: 9,
  },
  success: {
    background: "#effaf4",
    border: "1px solid #b8e1cc",
    color: "#17633e",
    borderRadius: 8,
    padding: 10,
    marginTop: 12,
    fontSize: 12,
  },
  error: { color: "#b42318", fontSize: 12, marginTop: 10 },
  summaryGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
    gap: 9,
  },
  summaryCard: {
    border: "1px solid #e7ebf2",
    borderRadius: 9,
    padding: 12,
  },
};

function App() {
  const [shifts, setShifts] = useState(INITIAL_SHIFTS);
  const [swaps, setSwaps] = useState(INITIAL_SWAPS);
  const [employee, setEmployee] = useState(EMPLOYEES[0]);
  const [date, setDate] = useState("2026-12-05");
  const [start, setStart] = useState("09:00");
  const [end, setEnd] = useState("17:00");
  const [breakMinutes, setBreakMinutes] = useState("60");
  const [swapShiftId, setSwapShiftId] = useState("SH-1001");
  const [swapEmployee, setSwapEmployee] = useState("Ava Brooks");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const nextShiftId = () => `SH-${1001 + shifts.length}`;

  const nextSwapId = () => `SW-${1001 + swaps.length}`;

  const isUnavailable = (name, shiftDate) =>
    (UNAVAILABLE[name] ?? []).includes(shiftDate);

  const hasConflict = (name, shiftDate, shiftStart, shiftEnd, excludeId) =>
    shifts.some(
      (shift) =>
        shift.id !== excludeId &&
        shift.employee === name &&
        shift.date === shiftDate &&
        shift.status !== "Rejected" &&
        overlaps(shiftStart, shiftEnd, shift.start, shift.end),
    );

  const validateAssignment = (
    name,
    shiftDate,
    shiftStart,
    shiftEnd,
    excludeId,
  ) => {
    if (isUnavailable(name, shiftDate)) {
      return `${name} is unavailable on ${dateLabel(shiftDate)}.`;
    }
    if (hasConflict(name, shiftDate, shiftStart, shiftEnd, excludeId)) {
      return `${name} already has an overlapping shift on this date.`;
    }
    return "";
  };

  const createShift = (event) => {
    event.preventDefault();
    setMessage("");
    setError("");

    if (!employee || !date || !start || !end) {
      setError("Complete all required shift fields.");
      return;
    }
    if (toMinutes(end) <= toMinutes(start)) {
      setError("Shift end time must be later than its start time.");
      return;
    }
    const breakValue = Number(breakMinutes);
    const elapsed = toMinutes(end) - toMinutes(start);
    if (
      !Number.isInteger(breakValue) ||
      breakValue < 0 ||
      breakValue >= elapsed
    ) {
      setError(
        "Break duration must be non-negative and shorter than the shift.",
      );
      return;
    }

    const validation = validateAssignment(employee, date, start, end);
    if (validation) {
      setError(validation);
      return;
    }

    const created = {
      id: nextShiftId(),
      employee,
      date,
      start,
      end,
      breakMinutes: breakValue,
      status: "Pending",
    };
    setShifts((current) => [...current, created]);
    setMessage(`${created.id} created and sent for approval.`);
  };

  const decideShift = (shiftId, status) => {
    setShifts((current) =>
      current.map((shift) =>
        shift.id === shiftId ? { ...shift, status } : shift,
      ),
    );
    setMessage(`${shiftId} ${status.toLowerCase()}.`);
    setError("");
  };

  const requestSwap = (event) => {
    event.preventDefault();
    setError("");
    setMessage("");

    const shift = shifts.find((item) => item.id === swapShiftId);
    if (!shift || shift.status !== "Approved") {
      setError("Only approved shifts can be submitted for a swap.");
      return;
    }
    if (!swapEmployee || swapEmployee === shift.employee) {
      setError("Choose a different employee for the shift swap.");
      return;
    }

    const pendingExists = swaps.some(
      (swap) => swap.shiftId === shift.id && swap.status === "Pending",
    );
    if (pendingExists) {
      setError("This shift already has a pending swap request.");
      return;
    }

    const created = {
      id: nextSwapId(),
      shiftId: shift.id,
      fromEmployee: shift.employee,
      toEmployee: swapEmployee,
      status: "Pending",
    };
    setSwaps((current) => [...current, created]);
    setMessage(`${created.id} submitted for approval.`);
  };

  const decideSwap = (swapId, decision) => {
    const swap = swaps.find((item) => item.id === swapId);
    if (!swap || swap.status !== "Pending") return;

    if (decision === "Approved") {
      const shift = shifts.find((item) => item.id === swap.shiftId);
      if (!shift || shift.status !== "Approved") {
        setError("The original shift is no longer eligible for swapping.");
        return;
      }

      const validation = validateAssignment(
        swap.toEmployee,
        shift.date,
        shift.start,
        shift.end,
        shift.id,
      );
      if (validation) {
        setError(validation);
        return;
      }

      setShifts((current) =>
        current.map((item) =>
          item.id === shift.id ? { ...item, employee: swap.toEmployee } : item,
        ),
      );
    }

    setSwaps((current) =>
      current.map((item) =>
        item.id === swapId ? { ...item, status: decision } : item,
      ),
    );
    setError("");
    setMessage(`${swapId} ${decision.toLowerCase()}.`);
  };

  const approvedShifts = shifts.filter((shift) => shift.status === "Approved");

  const employeeHours = useMemo(
    () =>
      EMPLOYEES.map((name) => ({
        name,
        hours: approvedShifts
          .filter((shift) => shift.employee === name)
          .reduce((sum, shift) => sum + durationHours(shift), 0),
      })),
    [shifts],
  );

  const totalHours = employeeHours.reduce((sum, item) => sum + item.hours, 0);

  const pendingShifts = shifts.filter((shift) => shift.status === "Pending");
  const pendingSwaps = swaps.filter((swap) => swap.status === "Pending");

  return (
    <main style={styles.page} data-testid="workforce-dashboard">
      <div style={styles.container}>
        <header style={styles.header}>
          <div style={styles.eyebrow}>Operations workspace</div>
          <h1 style={styles.heading}>Workforce Scheduling</h1>
          <p style={styles.subtitle}>
            Plan shifts, review approvals, coordinate swaps, and track worked
            hours.
          </p>
        </header>

        <div style={styles.grid}>
          <section>
            <section style={styles.panel}>
              <h2 style={styles.title}>Create a shift</h2>
              <form data-testid="shift-form" onSubmit={createShift}>
                <div style={styles.field}>
                  <label style={styles.label} htmlFor="shift-employee">
                    Employee
                  </label>
                  <select
                    id="shift-employee"
                    data-testid="shift-employee"
                    style={styles.input}
                    value={employee}
                    onChange={(event) => setEmployee(event.target.value)}
                  >
                    {EMPLOYEES.map((name) => (
                      <option key={name} value={name}>
                        {name}
                      </option>
                    ))}
                  </select>
                </div>
                <div style={styles.field}>
                  <label style={styles.label} htmlFor="shift-date">
                    Date
                  </label>
                  <input
                    id="shift-date"
                    data-testid="shift-date"
                    type="date"
                    min={TODAY}
                    style={styles.input}
                    value={date}
                    onChange={(event) => setDate(event.target.value)}
                  />
                </div>
                <div style={styles.row}>
                  <div style={{ ...styles.field, flex: 1 }}>
                    <label style={styles.label} htmlFor="shift-start">
                      Start time
                    </label>
                    <input
                      id="shift-start"
                      data-testid="shift-start"
                      type="time"
                      style={styles.input}
                      value={start}
                      onChange={(event) => setStart(event.target.value)}
                    />
                  </div>
                  <div style={{ ...styles.field, flex: 1 }}>
                    <label style={styles.label} htmlFor="shift-end">
                      End time
                    </label>
                    <input
                      id="shift-end"
                      data-testid="shift-end"
                      type="time"
                      style={styles.input}
                      value={end}
                      onChange={(event) => setEnd(event.target.value)}
                    />
                  </div>
                </div>
                <div style={styles.field}>
                  <label style={styles.label} htmlFor="shift-break">
                    Break duration (minutes)
                  </label>
                  <input
                    id="shift-break"
                    data-testid="shift-break"
                    type="number"
                    min="0"
                    step="15"
                    style={styles.input}
                    value={breakMinutes}
                    onChange={(event) => setBreakMinutes(event.target.value)}
                  />
                </div>
                <button
                  type="submit"
                  data-testid="create-shift"
                  style={{ ...styles.button, marginTop: 13 }}
                >
                  Create shift
                </button>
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
              <h2 style={styles.title}>Shift schedule</h2>
              <div data-testid="shift-list">
                {shifts.map((shift) => (
                  <article key={shift.id} style={styles.item}>
                    <div style={styles.row}>
                      <strong style={{ fontSize: 13 }}>{shift.id}</strong>
                      <span style={styles.badge}>{shift.status}</span>
                    </div>
                    <div style={{ fontSize: 13, marginTop: 7 }}>
                      {shift.employee}
                    </div>
                    <div style={styles.muted}>
                      {dateLabel(shift.date)} · {shift.start}–{shift.end}
                    </div>
                    <div style={styles.row}>
                      <span style={styles.muted}>
                        {hoursLabel(durationHours(shift))} ·{" "}
                        {shift.breakMinutes} min break
                      </span>
                      {shift.status === "Pending" && (
                        <div style={styles.row}>
                          <button
                            type="button"
                            data-testid="approve-shift"
                            style={styles.button}
                            onClick={() => decideShift(shift.id, "Approved")}
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            data-testid="reject-shift"
                            style={styles.secondary}
                            onClick={() => decideShift(shift.id, "Rejected")}
                          >
                            Reject
                          </button>
                        </div>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            </section>

            <section style={styles.panel}>
              <h2 style={styles.title}>Request a shift swap</h2>
              <form data-testid="swap-form" onSubmit={requestSwap}>
                <div style={styles.field}>
                  <label style={styles.label} htmlFor="swap-shift">
                    Approved shift
                  </label>
                  <select
                    id="swap-shift"
                    data-testid="swap-shift"
                    style={styles.input}
                    value={swapShiftId}
                    onChange={(event) => setSwapShiftId(event.target.value)}
                  >
                    {approvedShifts.map((shift) => (
                      <option key={shift.id} value={shift.id}>
                        {shift.id} · {shift.employee} · {dateLabel(shift.date)}
                      </option>
                    ))}
                  </select>
                </div>
                <div style={styles.field}>
                  <label style={styles.label} htmlFor="swap-employee">
                    Employee taking the shift
                  </label>
                  <select
                    id="swap-employee"
                    data-testid="swap-employee"
                    style={styles.input}
                    value={swapEmployee}
                    onChange={(event) => setSwapEmployee(event.target.value)}
                  >
                    {EMPLOYEES.map((name) => (
                      <option key={name} value={name}>
                        {name}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="submit"
                  data-testid="request-swap"
                  style={{ ...styles.button, marginTop: 12 }}
                  disabled={approvedShifts.length === 0}
                >
                  Submit swap request
                </button>
              </form>
            </section>
          </section>

          <aside>
            <section style={styles.panel}>
              <div style={styles.row}>
                <h2 style={styles.title}>Shift approvals</h2>
                <span style={styles.badge}>{pendingShifts.length} pending</span>
              </div>
              <div data-testid="approval-queue">
                {pendingShifts.length === 0 ? (
                  <p style={styles.muted}>No shifts awaiting approval.</p>
                ) : (
                  pendingShifts.map((shift) => (
                    <div
                      key={shift.id}
                      style={{ ...styles.item, marginBottom: 8 }}
                    >
                      <strong style={{ fontSize: 13 }}>{shift.id}</strong>
                      <div style={styles.muted}>
                        {shift.employee} · {dateLabel(shift.date)}
                      </div>
                      <div style={styles.row}>
                        <button
                          type="button"
                          data-testid="approve-shift"
                          style={styles.button}
                          onClick={() => decideShift(shift.id, "Approved")}
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          data-testid="reject-shift"
                          style={styles.secondary}
                          onClick={() => decideShift(shift.id, "Rejected")}
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>

            <section style={styles.panel}>
              <div style={styles.row}>
                <h2 style={styles.title}>Swap approvals</h2>
                <span style={styles.badge}>{pendingSwaps.length} pending</span>
              </div>
              <div data-testid="swap-queue">
                {pendingSwaps.length === 0 ? (
                  <p style={styles.muted}>
                    No swap requests awaiting approval.
                  </p>
                ) : (
                  pendingSwaps.map((swap) => (
                    <div key={swap.id} style={styles.item}>
                      <strong style={{ fontSize: 13 }}>{swap.id}</strong>
                      <div style={styles.muted}>{swap.shiftId}</div>
                      <p style={{ fontSize: 12 }}>
                        {swap.fromEmployee} → {swap.toEmployee}
                      </p>
                      <div style={styles.row}>
                        <button
                          type="button"
                          data-testid="approve-swap"
                          style={styles.button}
                          onClick={() => decideSwap(swap.id, "Approved")}
                        >
                          Approve swap
                        </button>
                        <button
                          type="button"
                          data-testid="reject-swap"
                          style={styles.secondary}
                          onClick={() => decideSwap(swap.id, "Rejected")}
                        >
                          Reject swap
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>

            <section style={styles.panel}>
              <h2 style={styles.title}>Timesheet summary</h2>
              <div data-testid="timesheet-summary">
                <div style={{ ...styles.row, marginBottom: 12 }}>
                  <span style={styles.muted}>Total approved hours</span>
                  <strong>{hoursLabel(totalHours)}</strong>
                </div>
                <div style={styles.summaryGrid}>
                  {employeeHours.map((item) => (
                    <div key={item.name} style={styles.summaryCard}>
                      <div style={{ fontSize: 12, fontWeight: 700 }}>
                        {item.name}
                      </div>
                      <div style={{ fontSize: 19, marginTop: 6 }}>
                        {hoursLabel(item.hours)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            <section style={styles.panel}>
              <h2 style={styles.title}>Availability rules</h2>
              {EMPLOYEES.map((name) => (
                <div
                  key={name}
                  style={{
                    padding: "8px 0",
                    borderBottom: "1px solid #edf0f5",
                  }}
                >
                  <strong style={{ fontSize: 12 }}>{name}</strong>
                  <div style={styles.muted}>
                    {UNAVAILABLE[name].length
                      ? `Unavailable: ${UNAVAILABLE[name].map(dateLabel).join(", ")}`
                      : "No restricted dates"}
                  </div>
                </div>
              ))}
            </section>
          </aside>
        </div>
      </div>
    </main>
  );
}

export { App };
