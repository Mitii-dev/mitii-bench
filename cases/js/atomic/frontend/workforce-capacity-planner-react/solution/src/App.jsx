import React, { useMemo, useState } from "react";

const INITIAL_EMPLOYEES = [
  {
    id: "E-101",
    name: "Amelia Carter",
    skills: ["Customer Support", "Technical Support"],
    weeklyCapacity: 40,
    existingWorkload: 18,
    leave: [],
  },
  {
    id: "E-102",
    name: "Noah Williams",
    skills: ["Technical Support", "Network Operations"],
    weeklyCapacity: 40,
    existingWorkload: 24,
    leave: ["2026-12-08"],
  },
  {
    id: "E-103",
    name: "Olivia Martin",
    skills: ["Customer Support", "Quality Assurance"],
    weeklyCapacity: 36,
    existingWorkload: 12,
    leave: [],
  },
  {
    id: "E-104",
    name: "Liam Anderson",
    skills: ["Network Operations", "Security"],
    weeklyCapacity: 40,
    existingWorkload: 28,
    leave: ["2026-12-09"],
  },
  {
    id: "E-105",
    name: "Sophia Thompson",
    skills: ["Quality Assurance", "Technical Support"],
    weeklyCapacity: 32,
    existingWorkload: 10,
    leave: [],
  },
  {
    id: "E-106",
    name: "Ethan Davis",
    skills: ["Security", "Network Operations"],
    weeklyCapacity: 40,
    existingWorkload: 16,
    leave: [],
  },
];

const INITIAL_DEMANDS = [
  {
    id: "D-201",
    date: "2026-12-07",
    shift: "Morning",
    skill: "Customer Support",
    required: 2,
    hours: 8,
    assigned: [],
  },
  {
    id: "D-202",
    date: "2026-12-07",
    shift: "Evening",
    skill: "Technical Support",
    required: 2,
    hours: 8,
    assigned: [],
  },
  {
    id: "D-203",
    date: "2026-12-08",
    shift: "Morning",
    skill: "Network Operations",
    required: 2,
    hours: 8,
    assigned: [],
  },
  {
    id: "D-204",
    date: "2026-12-09",
    shift: "Evening",
    skill: "Security",
    required: 2,
    hours: 8,
    assigned: [],
  },
  {
    id: "D-205",
    date: "2026-12-10",
    shift: "Morning",
    skill: "Quality Assurance",
    required: 2,
    hours: 6,
    assigned: [],
  },
  {
    id: "D-206",
    date: "2026-12-11",
    shift: "Evening",
    skill: "Technical Support",
    required: 2,
    hours: 8,
    assigned: [],
  },
];

export function calculateCapacity(employee, demands) {
  const assignedHours = demands.reduce((total, demand) => {
    return demand.assigned.includes(employee.id) ? total + demand.hours : total;
  }, 0);

  const used = employee.existingWorkload + assignedHours;
  const remaining = Math.max(0, employee.weeklyCapacity - used);
  const utilization =
    employee.weeklyCapacity > 0
      ? Math.round((used / employee.weeklyCapacity) * 100)
      : 0;

  return {
    assignedHours,
    usedHours: used,
    remaining,
    utilization,
  };
}

export function getEligibleEmployees(demand, employees, demands) {
  return employees.filter((employee) => {
    const capacity = calculateCapacity(employee, demands);
    const hasSkill = employee.skills.includes(demand.skill);
    const isOnLeave = employee.leave.includes(demand.date);
    const hasCapacity = capacity.remaining >= demand.hours;

    const hasConflict = demands.some(
      (other) =>
        other.date === demand.date &&
        other.shift === demand.shift &&
        other.assigned.includes(employee.id),
    );

    const alreadyAssigned = demand.assigned.includes(employee.id);

    return (
      hasSkill && !isOnLeave && hasCapacity && !hasConflict && !alreadyAssigned
    );
  });
}

export function autoAssign(demands, employees) {
  let nextDemands = demands.map((demand) => ({
    ...demand,
    assigned: [...demand.assigned],
  }));

  nextDemands = nextDemands.map((demand) => {
    let current = { ...demand, assigned: [...demand.assigned] };

    while (current.assigned.length < current.required) {
      const eligible = getEligibleEmployees(current, employees, nextDemands);

      if (eligible.length === 0) break;

      const selected = eligible
        .map((employee) => ({
          employee,
          capacity: calculateCapacity(employee, nextDemands),
        }))
        .sort(
          (a, b) =>
            b.capacity.remaining - a.capacity.remaining ||
            a.employee.name.localeCompare(b.employee.name),
        )[0].employee;

      current.assigned = [...current.assigned, selected.id];

      nextDemands = nextDemands.map((item) =>
        item.id === current.id ? current : item,
      );
    }

    return current;
  });

  return nextDemands;
}

const panelStyle = {
  background: "#ffffff",
  border: "1px solid #e5e7eb",
  borderRadius: 14,
  padding: 18,
};

const buttonStyle = {
  border: 0,
  borderRadius: 8,
  padding: "9px 13px",
  background: "#263b68",
  color: "#ffffff",
  cursor: "pointer",
  fontWeight: 600,
};

function formatDate(value) {
  return new Date(`${value}T12:00:00`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function Status({ children, tone = "neutral" }) {
  const colors = {
    neutral: { background: "#eef2f7", color: "#475569" },
    success: { background: "#dcfce7", color: "#166534" },
    warning: { background: "#fef3c7", color: "#92400e" },
    danger: { background: "#fee2e2", color: "#991b1b" },
  };

  return (
    <span
      style={{
        ...colors[tone],
        display: "inline-block",
        borderRadius: 20,
        padding: "4px 9px",
        fontSize: 12,
        fontWeight: 700,
      }}
    >
      {children}
    </span>
  );
}

export function App() {
  const [employees] = useState(INITIAL_EMPLOYEES);
  const [demands, setDemands] = useState(INITIAL_DEMANDS);
  const [selectedEmployees, setSelectedEmployees] = useState({});
  const [dateFilter, setDateFilter] = useState("all");
  const [skillFilter, setSkillFilter] = useState("all");
  const [feedback, setFeedback] = useState("");

  const skills = useMemo(
    () => [...new Set(demands.map((demand) => demand.skill))].sort(),
    [demands],
  );

  const filteredDemands = demands.filter(
    (demand) =>
      (dateFilter === "all" || demand.date === dateFilter) &&
      (skillFilter === "all" || demand.skill === skillFilter),
  );

  const totalRequired = demands.reduce(
    (sum, demand) => sum + demand.required,
    0,
  );
  const totalAssigned = demands.reduce(
    (sum, demand) => sum + demand.assigned.length,
    0,
  );
  const staffingGap = totalRequired - totalAssigned;

  const highUtilizationCount = employees.filter(
    (employee) => calculateCapacity(employee, demands).utilization >= 80,
  ).length;

  function assignEmployee(demandId) {
    const employeeId = selectedEmployees[demandId];

    if (!employeeId) {
      setFeedback("Select an employee before assigning.");
      return;
    }

    const demand = demands.find((item) => item.id === demandId);
    const employee = employees.find((item) => item.id === employeeId);

    if (!demand || !employee) return;

    if (demand.assigned.length >= demand.required) {
      setFeedback("This demand is already fully staffed.");
      return;
    }

    if (
      !getEligibleEmployees(demand, employees, demands).some(
        (item) => item.id === employeeId,
      )
    ) {
      setFeedback("This employee is not eligible for the selected shift.");
      return;
    }

    setDemands((current) =>
      current.map((item) =>
        item.id === demandId
          ? { ...item, assigned: [...item.assigned, employeeId] }
          : item,
      ),
    );
    setSelectedEmployees((current) => ({
      ...current,
      [demandId]: "",
    }));
    setFeedback(`${employee.name} assigned successfully.`);
  }

  function removeAssignment(demandId, employeeId) {
    setDemands((current) =>
      current.map((item) =>
        item.id === demandId
          ? {
              ...item,
              assigned: item.assigned.filter((id) => id !== employeeId),
            }
          : item,
      ),
    );
    setFeedback("Assignment removed and capacity restored.");
  }

  function handleAutoAssign() {
    const next = autoAssign(demands, employees);
    const before = demands.reduce(
      (sum, demand) => sum + demand.assigned.length,
      0,
    );
    const after = next.reduce((sum, demand) => sum + demand.assigned.length, 0);

    setDemands(next);
    setFeedback(
      after > before
        ? `${after - before} staffing assignment(s) added.`
        : "No additional eligible employees are available.",
    );
  }

  const dates = [...new Set(demands.map((demand) => demand.date))].sort();

  return (
    <main
      style={{
        minHeight: "100vh",
        background: "#f4f6fa",
        color: "#172033",
        fontFamily: "Arial, sans-serif",
        padding: 28,
      }}
    >
      <div style={{ maxWidth: 1200, margin: "0 auto" }}>
        <header
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 16,
            flexWrap: "wrap",
            marginBottom: 24,
          }}
        >
          <div>
            <p
              style={{
                color: "#64748b",
                fontSize: 12,
                fontWeight: 700,
                letterSpacing: 1.2,
                margin: "0 0 7px",
              }}
            >
              WORKFORCE OPERATIONS
            </p>
            <h1 style={{ fontSize: 30, margin: 0 }}>
              Workforce Capacity Planner
            </h1>
            <p style={{ color: "#64748b", marginBottom: 0 }}>
              Match staffing demand with skills, availability, and capacity.
            </p>
          </div>
          <button style={buttonStyle} onClick={handleAutoAssign}>
            Auto Assign
          </button>
        </header>

        {feedback && (
          <div
            role="status"
            style={{
              ...panelStyle,
              marginBottom: 18,
              padding: 12,
              color: "#263b68",
            }}
          >
            {feedback}
          </div>
        )}

        <section
          aria-label="Capacity summary"
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
            gap: 14,
            marginBottom: 22,
          }}
        >
          {[
            ["Required positions", totalRequired],
            ["Assigned positions", totalAssigned],
            ["Staffing gap", staffingGap],
            ["Employees at 80%+ capacity", highUtilizationCount],
          ].map(([label, value]) => (
            <article key={label} style={panelStyle}>
              <p style={{ color: "#64748b", fontSize: 13, margin: 0 }}>
                {label}
              </p>
              <strong style={{ display: "block", fontSize: 28, marginTop: 9 }}>
                {value}
              </strong>
            </article>
          ))}
        </section>

        <section style={{ ...panelStyle, marginBottom: 22 }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 12,
              flexWrap: "wrap",
              marginBottom: 16,
            }}
          >
            <div>
              <h2 style={{ fontSize: 19, margin: 0 }}>Staffing demand</h2>
              <p style={{ color: "#64748b", fontSize: 13, marginBottom: 0 }}>
                Assign eligible employees to each required shift.
              </p>
            </div>

            <div style={{ display: "flex", gap: 9, flexWrap: "wrap" }}>
              <label>
                <span style={{ fontSize: 12, display: "block" }}>Date</span>
                <select
                  aria-label="Filter by date"
                  value={dateFilter}
                  onChange={(event) => setDateFilter(event.target.value)}
                >
                  <option value="all">All dates</option>
                  {dates.map((date) => (
                    <option key={date} value={date}>
                      {formatDate(date)}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                <span style={{ fontSize: 12, display: "block" }}>Skill</span>
                <select
                  aria-label="Filter by skill"
                  value={skillFilter}
                  onChange={(event) => setSkillFilter(event.target.value)}
                >
                  <option value="all">All skills</option>
                  {skills.map((skill) => (
                    <option key={skill} value={skill}>
                      {skill}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          {filteredDemands.length === 0 ? (
            <p>No staffing demand matches the selected filters.</p>
          ) : (
            <div style={{ display: "grid", gap: 13 }}>
              {filteredDemands.map((demand) => {
                const eligible = getEligibleEmployees(
                  demand,
                  employees,
                  demands,
                );
                const gap = Math.max(
                  0,
                  demand.required - demand.assigned.length,
                );
                const full = gap === 0;

                return (
                  <article
                    key={demand.id}
                    style={{
                      border: "1px solid #e5e7eb",
                      borderRadius: 11,
                      padding: 15,
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        gap: 12,
                        flexWrap: "wrap",
                      }}
                    >
                      <div>
                        <strong>{demand.skill}</strong>
                        <p style={{ color: "#64748b", margin: "5px 0" }}>
                          {formatDate(demand.date)} · {demand.shift} ·{" "}
                          {demand.hours} hours per employee
                        </p>
                      </div>
                      <div style={{ textAlign: "right" }}>
                        <strong>
                          {demand.assigned.length} / {demand.required}
                        </strong>
                        <div style={{ marginTop: 5 }}>
                          {full ? (
                            <Status tone="success">Fully staffed</Status>
                          ) : (
                            <Status tone="warning">{gap} open</Status>
                          )}
                        </div>
                      </div>
                    </div>

                    {demand.assigned.length > 0 && (
                      <div
                        style={{
                          display: "flex",
                          flexWrap: "wrap",
                          gap: 7,
                          margin: "12px 0",
                        }}
                      >
                        {demand.assigned.map((employeeId) => {
                          const employee = employees.find(
                            (item) => item.id === employeeId,
                          );
                          return (
                            <span
                              key={employeeId}
                              style={{
                                background: "#eef2f7",
                                borderRadius: 7,
                                padding: "6px 8px",
                                fontSize: 12,
                              }}
                            >
                              {employee?.name}{" "}
                              <button
                                aria-label={`Remove ${employee?.name} from ${demand.skill}`}
                                onClick={() =>
                                  removeAssignment(demand.id, employeeId)
                                }
                                style={{
                                  border: 0,
                                  background: "transparent",
                                  color: "#b42318",
                                  cursor: "pointer",
                                  fontWeight: 700,
                                }}
                              >
                                ×
                              </button>
                            </span>
                          );
                        })}
                      </div>
                    )}

                    {!full && (
                      <div
                        style={{
                          display: "flex",
                          gap: 8,
                          flexWrap: "wrap",
                          marginTop: 12,
                        }}
                      >
                        <select
                          aria-label={`Employee for ${demand.skill} ${demand.shift}`}
                          value={selectedEmployees[demand.id] || ""}
                          onChange={(event) =>
                            setSelectedEmployees((current) => ({
                              ...current,
                              [demand.id]: event.target.value,
                            }))
                          }
                        >
                          <option value="">Select eligible employee</option>
                          {eligible.map((employee) => (
                            <option key={employee.id} value={employee.id}>
                              {employee.name} ·{" "}
                              {calculateCapacity(employee, demands).remaining}h
                              available
                            </option>
                          ))}
                        </select>
                        <button
                          style={buttonStyle}
                          onClick={() => assignEmployee(demand.id)}
                          disabled={eligible.length === 0}
                        >
                          Assign
                        </button>
                        {eligible.length === 0 && (
                          <Status tone="danger">No eligible employees</Status>
                        )}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <section style={panelStyle}>
          <div style={{ marginBottom: 15 }}>
            <h2 style={{ fontSize: 19, margin: 0 }}>Employee capacity</h2>
            <p style={{ color: "#64748b", fontSize: 13, marginBottom: 0 }}>
              Weekly utilization includes existing workload and new assignments.
            </p>
          </div>

          <div style={{ display: "grid", gap: 13 }}>
            {employees.map((employee) => {
              const capacity = calculateCapacity(employee, demands);
              const tone =
                capacity.utilization >= 100
                  ? "danger"
                  : capacity.utilization >= 80
                    ? "warning"
                    : "success";

              return (
                <article
                  key={employee.id}
                  style={{
                    borderBottom: "1px solid #e5e7eb",
                    paddingBottom: 13,
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      gap: 12,
                      flexWrap: "wrap",
                    }}
                  >
                    <div>
                      <strong>{employee.name}</strong>
                      <p
                        style={{
                          color: "#64748b",
                          fontSize: 12,
                          margin: "5px 0",
                        }}
                      >
                        {employee.skills.join(" · ")}
                      </p>
                      <p
                        style={{
                          color: "#64748b",
                          fontSize: 12,
                          margin: 0,
                        }}
                      >
                        Existing workload: {employee.existingWorkload}h ·
                        Assigned: {capacity.assignedHours}h · Capacity:{" "}
                        {employee.weeklyCapacity}h
                      </p>
                      {employee.leave.length > 0 && (
                        <p
                          style={{
                            color: "#92400e",
                            fontSize: 12,
                            margin: "5px 0 0",
                          }}
                        >
                          Leave: {employee.leave.map(formatDate).join(", ")}
                        </p>
                      )}
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <Status tone={tone}>
                        {capacity.utilization}% utilized
                      </Status>
                      <p style={{ fontSize: 12, marginBottom: 0 }}>
                        {capacity.remaining}h remaining
                      </p>
                    </div>
                  </div>

                  <div
                    style={{
                      height: 8,
                      background: "#e8edf4",
                      borderRadius: 10,
                      overflow: "hidden",
                      marginTop: 10,
                    }}
                  >
                    <div
                      style={{
                        height: "100%",
                        width: `${Math.min(100, capacity.utilization)}%`,
                        background:
                          tone === "danger"
                            ? "#dc2626"
                            : tone === "warning"
                              ? "#d97706"
                              : "#16845b",
                        borderRadius: 10,
                      }}
                    />
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </div>
    </main>
  );
}
