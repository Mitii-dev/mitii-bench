import React, { useMemo, useState } from "react";

const DAY = "2026-12-07";

export const TECHNICIANS = [
  {
    id: "T-101",
    name: "Maya Chen",
    skills: ["HVAC", "Electrical"],
    base: { lat: 12.9716, lng: 77.5946 },
    datesOff: [],
    start: "08:00",
    end: "17:00",
    dailyLimit: 3,
    weeklyLimit: 40,
  },
  {
    id: "T-102",
    name: "Arjun Rao",
    skills: ["Plumbing", "HVAC"],
    base: { lat: 12.9352, lng: 77.6245 },
    datesOff: ["2026-12-08"],
    start: "08:00",
    end: "17:00",
    dailyLimit: 3,
    weeklyLimit: 36,
  },
  {
    id: "T-103",
    name: "Sofia Patel",
    skills: ["Electrical", "Network"],
    base: { lat: 12.9988, lng: 77.55 },
    datesOff: [],
    start: "09:00",
    end: "18:00",
    dailyLimit: 2,
    weeklyLimit: 32,
  },
  {
    id: "T-104",
    name: "Noah Williams",
    skills: ["HVAC", "Plumbing", "Electrical"],
    base: { lat: 12.9141, lng: 77.6411 },
    datesOff: [],
    start: "08:00",
    end: "16:00",
    dailyLimit: 3,
    weeklyLimit: 40,
  },
  {
    id: "T-105",
    name: "Priya Nair",
    skills: ["Network", "Security"],
    base: { lat: 12.96, lng: 77.6387 },
    datesOff: ["2026-12-09"],
    start: "08:00",
    end: "17:00",
    dailyLimit: 2,
    weeklyLimit: 30,
  },
  {
    id: "T-106",
    name: "Ethan Brooks",
    skills: ["Security", "Electrical"],
    base: { lat: 12.985, lng: 77.61 },
    datesOff: [],
    start: "10:00",
    end: "19:00",
    dailyLimit: 3,
    weeklyLimit: 40,
  },
];

export const JOBS = [
  {
    id: "J-201",
    title: "Cooling system failure",
    customer: "Northstar Offices",
    date: DAY,
    start: "09:00",
    end: "12:00",
    duration: 90,
    priority: "Critical",
    skills: ["HVAC"],
    location: { lat: 12.975, lng: 77.605 },
  },
  {
    id: "J-202",
    title: "Main panel inspection",
    customer: "Cedar Apartments",
    date: DAY,
    start: "10:00",
    end: "14:00",
    duration: 60,
    priority: "High",
    skills: ["Electrical"],
    location: { lat: 12.945, lng: 77.61 },
  },
  {
    id: "J-203",
    title: "Water line repair",
    customer: "Lakeview Residence",
    date: DAY,
    start: "13:00",
    end: "16:00",
    duration: 120,
    priority: "High",
    skills: ["Plumbing"],
    location: { lat: 12.925, lng: 77.62 },
  },
  {
    id: "J-204",
    title: "Router and switch outage",
    customer: "Vertex Labs",
    date: "2026-12-08",
    start: "09:00",
    end: "11:00",
    duration: 90,
    priority: "Critical",
    skills: ["Network"],
    location: { lat: 12.99, lng: 77.56 },
  },
  {
    id: "J-205",
    title: "Access control fault",
    customer: "Meridian Tower",
    date: "2026-12-08",
    start: "12:00",
    end: "16:00",
    duration: 90,
    priority: "Medium",
    skills: ["Security"],
    location: { lat: 12.955, lng: 77.63 },
  },
  {
    id: "J-206",
    title: "Air handling maintenance",
    customer: "Orchid Mall",
    date: "2026-12-09",
    start: "08:00",
    end: "12:00",
    duration: 120,
    priority: "Medium",
    skills: ["HVAC"],
    location: { lat: 12.965, lng: 77.585 },
  },
  {
    id: "J-207",
    title: "Emergency power fault",
    customer: "Summit Hospital",
    date: "2026-12-09",
    start: "10:00",
    end: "13:00",
    duration: 120,
    priority: "Critical",
    skills: ["Electrical", "Security"],
    location: { lat: 12.92, lng: 77.6 },
  },
  {
    id: "J-208",
    title: "Security camera network",
    customer: "Pioneer Campus",
    date: "2026-12-10",
    start: "13:00",
    end: "17:00",
    duration: 120,
    priority: "High",
    skills: ["Network", "Security"],
    location: { lat: 13.005, lng: 77.57 },
  },
];

const PRIORITY_ORDER = { Critical: 0, High: 1, Medium: 2, Low: 3 };
const toMinutes = (time) => {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
};
const formatTime = (minutes) =>
  `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

export function distanceKm(a, b) {
  const radians = (value) => (value * Math.PI) / 180;
  const dLat = radians(b.lat - a.lat);
  const dLng = radians(b.lng - a.lng);
  const lat1 = radians(a.lat);
  const lat2 = radians(b.lat);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

// Deterministic urban travel estimate: 25 km/h plus a 5-minute handling buffer.
export function travelMinutes(from, to) {
  return Math.ceil((distanceKm(from, to) / 25) * 60) + 5;
}

export function getTechnicianSchedule(technician, jobs, assignments) {
  return assignments
    .filter((assignment) => assignment.technicianId === technician.id)
    .map((assignment) => jobs.find((job) => job.id === assignment.jobId))
    .filter(Boolean)
    .sort(
      (a, b) => a.date.localeCompare(b.date) || a.start.localeCompare(b.start),
    );
}

export function validateAssignment(job, technician, jobs, assignments) {
  if (!job || !technician)
    return { eligible: false, reason: "Select a valid job and technician." };

  if (!job.skills.every((skill) => technician.skills.includes(skill))) {
    return { eligible: false, reason: "Missing one or more required skills." };
  }

  if (technician.datesOff.includes(job.date)) {
    return {
      eligible: false,
      reason: "Technician is unavailable on this date.",
    };
  }

  const existing = assignments.filter((item) => item.jobId === job.id);
  if (existing.length)
    return { eligible: false, reason: "This job is already assigned." };

  const sameDay = getTechnicianSchedule(technician, jobs, assignments).filter(
    (item) => item.date === job.date,
  );

  if (sameDay.length >= technician.dailyLimit) {
    return { eligible: false, reason: "Daily job limit reached." };
  }

  const weeklyMinutes = assignments
    .filter((item) => item.technicianId === technician.id)
    .reduce((total, item) => {
      const assignedJob = jobs.find((candidate) => candidate.id === item.jobId);
      return total + (assignedJob?.duration || 0);
    }, 0);

  const proposedWeeklyMinutes = weeklyMinutes + job.duration;
  if (proposedWeeklyMinutes > technician.weeklyLimit * 60) {
    return { eligible: false, reason: "Weekly capacity would be exceeded." };
  }

  const start = toMinutes(job.start);
  const end = toMinutes(job.end);
  const durationEnd = start + job.duration;

  if (
    start < toMinutes(technician.start) ||
    durationEnd > toMinutes(technician.end) ||
    durationEnd > end
  ) {
    return {
      eligible: false,
      reason: "Job does not fit the technician's shift or service window.",
    };
  }

  const previous = sameDay
    .filter((item) => toMinutes(item.start) <= start)
    .at(-1);
  const next = sameDay.find((item) => toMinutes(item.start) > start);

  if (!previous) {
    const travel = travelMinutes(technician.base, job.location);
    if (start - toMinutes(technician.start) < travel) {
      return {
        eligible: false,
        reason: "Insufficient travel time from technician base.",
      };
    }
  } else {
    const previousEnd = toMinutes(previous.start) + previous.duration;
    const travel = travelMinutes(previous.location, job.location);
    if (start - previousEnd < travel) {
      return {
        eligible: false,
        reason: "Insufficient travel time after the previous job.",
      };
    }
  }

  if (next) {
    const proposedEnd = durationEnd;
    const travel = travelMinutes(job.location, next.location);
    if (toMinutes(next.start) - proposedEnd < travel) {
      return {
        eligible: false,
        reason: "Assignment would make the next job unreachable.",
      };
    }
  }

  return {
    eligible: true,
    reason: "Technician meets all dispatch constraints.",
  };
}

export function getEligibleTechnicians(job, technicians, jobs, assignments) {
  return technicians.filter(
    (technician) =>
      validateAssignment(job, technician, jobs, assignments).eligible,
  );
}

export function autoDispatch(jobs, technicians, initialAssignments = []) {
  const assignments = [...initialAssignments];
  const orderedJobs = [...jobs].sort(
    (a, b) =>
      PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority] ||
      toMinutes(a.end) -
        toMinutes(a.start) -
        (toMinutes(b.end) - toMinutes(b.start)) ||
      a.date.localeCompare(b.date) ||
      a.start.localeCompare(b.start),
  );

  for (const job of orderedJobs) {
    if (assignments.some((item) => item.jobId === job.id)) continue;

    const eligible = getEligibleTechnicians(
      job,
      technicians,
      jobs,
      assignments,
    );
    const ranked = eligible
      .map((technician) => {
        const schedule = getTechnicianSchedule(technician, jobs, assignments);
        const lastJob = schedule
          .filter((item) => item.date === job.date)
          .at(-1);
        const origin = lastJob?.location || technician.base;
        const distance = distanceKm(origin, job.location);
        const workload = assignments
          .filter((item) => item.technicianId === technician.id)
          .reduce((sum, item) => {
            const assignedJob = jobs.find(
              (candidate) => candidate.id === item.jobId,
            );
            return sum + (assignedJob?.duration || 0);
          }, 0);
        return { technician, score: distance * 2 + workload / 60 };
      })
      .sort(
        (a, b) =>
          a.score - b.score ||
          a.technician.name.localeCompare(b.technician.name),
      );

    if (ranked.length) {
      assignments.push({
        jobId: job.id,
        technicianId: ranked[0].technician.id,
      });
    }
  }

  return assignments;
}

const initialAssignments = [
  { jobId: "J-202", technicianId: "T-101" },
  { jobId: "J-205", technicianId: "T-106" },
];

const styles = {
  page: {
    minHeight: "100vh",
    background: "#f3f5f8",
    color: "#182230",
    padding: "28px",
    fontFamily: "Inter, system-ui, sans-serif",
  },
  shell: { maxWidth: 1440, margin: "0 auto" },
  panel: {
    background: "#fff",
    border: "1px solid #e3e8ef",
    borderRadius: 14,
    padding: 20,
    boxShadow: "0 2px 8px rgba(16,24,40,.04)",
  },
  muted: { color: "#667085", fontSize: 13 },
  button: {
    border: 0,
    borderRadius: 8,
    padding: "10px 14px",
    fontWeight: 700,
    cursor: "pointer",
  },
  select: {
    border: "1px solid #d0d5dd",
    borderRadius: 8,
    padding: "9px 10px",
    background: "#fff",
    width: "100%",
  },
};

export function App() {
  const [jobs] = useState(JOBS);
  const [technicians] = useState(TECHNICIANS);
  const [assignments, setAssignments] = useState(initialAssignments);
  const [selectedTechnicians, setSelectedTechnicians] = useState({});
  const [dateFilter, setDateFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [message, setMessage] = useState("");

  const assignedIds = new Set(assignments.map((item) => item.jobId));
  const filteredJobs = useMemo(
    () =>
      jobs.filter(
        (job) =>
          (dateFilter === "all" || job.date === dateFilter) &&
          (priorityFilter === "all" || job.priority === priorityFilter) &&
          (statusFilter === "all" ||
            (statusFilter === "assigned"
              ? assignedIds.has(job.id)
              : !assignedIds.has(job.id))),
      ),
    [jobs, assignments, dateFilter, priorityFilter, statusFilter],
  );

  const totalMinutes = (technicianId) =>
    assignments
      .filter((item) => item.technicianId === technicianId)
      .reduce((sum, item) => {
        const job = jobs.find((candidate) => candidate.id === item.jobId);
        return sum + (job?.duration || 0);
      }, 0);

  const assignJob = (job) => {
    const technicianId = selectedTechnicians[job.id];
    const technician = technicians.find((item) => item.id === technicianId);
    const validation = validateAssignment(job, technician, jobs, assignments);

    if (!validation.eligible) {
      setMessage(validation.reason);
      return;
    }

    setAssignments((current) => [...current, { jobId: job.id, technicianId }]);
    setMessage(`${job.id} assigned to ${technician.name}.`);
    setSelectedTechnicians((current) => ({ ...current, [job.id]: "" }));
  };

  const removeAssignment = (jobId) => {
    setAssignments((current) => current.filter((item) => item.jobId !== jobId));
    setMessage(
      `Assignment for ${jobId} removed. Technician capacity restored.`,
    );
  };

  const runAutoDispatch = () => {
    const next = autoDispatch(jobs, technicians, assignments);
    const added = next.length - assignments.length;
    setAssignments(next);
    setMessage(
      added > 0
        ? `Auto Dispatch assigned ${added} additional job${added === 1 ? "" : "s"}.`
        : "No additional jobs could be assigned within the current constraints.",
    );
  };

  const resetDispatch = () => {
    setAssignments(initialAssignments);
    setMessage("Dispatch plan reset to the initial schedule.");
  };

  const assignedCount = assignments.length;
  const unassignedCount = jobs.length - assignedCount;

  return (
    <main style={styles.page}>
      <div style={styles.shell}>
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
                ...styles.muted,
                margin: "0 0 6px",
                letterSpacing: 1.2,
                fontWeight: 800,
              }}
            >
              OPERATIONS / DISPATCH
            </p>
            <h1 style={{ fontSize: 30, margin: 0 }}>Field Service Dispatch</h1>
            <p style={{ ...styles.muted, margin: "8px 0 0" }}>
              Match field jobs with qualified technicians and feasible
              schedules.
            </p>
          </div>
          <div style={{ display: "flex", gap: 10 }}>
            <button
              type="button"
              onClick={resetDispatch}
              style={{
                ...styles.button,
                background: "#fff",
                border: "1px solid #d0d5dd",
                color: "#344054",
              }}
            >
              Reset plan
            </button>
            <button
              type="button"
              onClick={runAutoDispatch}
              style={{ ...styles.button, background: "#155eef", color: "#fff" }}
            >
              Auto Dispatch
            </button>
          </div>
        </header>

        <section
          aria-label="Dispatch summary"
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit,minmax(170px,1fr))",
            gap: 14,
            marginBottom: 20,
          }}
        >
          {[
            ["Total jobs", jobs.length, "#344054"],
            ["Assigned", assignedCount, "#067647"],
            ["Unassigned", unassignedCount, "#b54708"],
            ["Technicians", technicians.length, "#155eef"],
          ].map(([label, value, color]) => (
            <div key={label} style={styles.panel}>
              <p style={{ ...styles.muted, margin: 0 }}>{label}</p>
              <strong
                style={{ display: "block", marginTop: 8, fontSize: 28, color }}
              >
                {value}
              </strong>
            </div>
          ))}
        </section>

        {message && (
          <div
            role="status"
            style={{
              ...styles.panel,
              padding: 12,
              marginBottom: 18,
              borderColor: "#b2ddff",
              background: "#eff8ff",
            }}
          >
            {message}
          </div>
        )}

        <section style={{ ...styles.panel, marginBottom: 20 }}>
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
              <h2 style={{ margin: 0, fontSize: 19 }}>Job queue</h2>
              <p style={{ ...styles.muted, margin: "5px 0 0" }}>
                Review service requirements and dispatch eligible technicians.
              </p>
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <label style={styles.muted}>
                Date
                <select
                  aria-label="Filter jobs by date"
                  value={dateFilter}
                  onChange={(event) => setDateFilter(event.target.value)}
                  style={{ ...styles.select, minWidth: 130 }}
                >
                  <option value="all">All dates</option>
                  {[...new Set(jobs.map((job) => job.date))]
                    .sort()
                    .map((date) => (
                      <option key={date} value={date}>
                        {date}
                      </option>
                    ))}
                </select>
              </label>
              <label style={styles.muted}>
                Priority
                <select
                  aria-label="Filter jobs by priority"
                  value={priorityFilter}
                  onChange={(event) => setPriorityFilter(event.target.value)}
                  style={{ ...styles.select, minWidth: 120 }}
                >
                  <option value="all">All priorities</option>
                  {Object.keys(PRIORITY_ORDER).map((priority) => (
                    <option key={priority} value={priority}>
                      {priority}
                    </option>
                  ))}
                </select>
              </label>
              <label style={styles.muted}>
                Status
                <select
                  aria-label="Filter jobs by status"
                  value={statusFilter}
                  onChange={(event) => setStatusFilter(event.target.value)}
                  style={{ ...styles.select, minWidth: 130 }}
                >
                  <option value="all">All jobs</option>
                  <option value="assigned">Assigned</option>
                  <option value="unassigned">Unassigned</option>
                </select>
              </label>
            </div>
          </div>

          <div style={{ display: "grid", gap: 12 }}>
            {filteredJobs.map((job) => {
              const assignment = assignments.find(
                (item) => item.jobId === job.id,
              );
              const technician = technicians.find(
                (item) => item.id === assignment?.technicianId,
              );
              const eligible = getEligibleTechnicians(
                job,
                technicians,
                jobs,
                assignments,
              );
              return (
                <article
                  key={job.id}
                  style={{
                    border: "1px solid #e4e7ec",
                    borderRadius: 12,
                    padding: 15,
                    display: "grid",
                    gridTemplateColumns:
                      "minmax(220px,1.5fr) minmax(180px,1fr) minmax(190px,1fr)",
                    gap: 16,
                    alignItems: "center",
                  }}
                >
                  <div>
                    <div
                      style={{
                        display: "flex",
                        gap: 8,
                        alignItems: "center",
                        flexWrap: "wrap",
                      }}
                    >
                      <strong>{job.title}</strong>
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 800,
                          padding: "3px 7px",
                          borderRadius: 20,
                          background:
                            job.priority === "Critical"
                              ? "#fee4e2"
                              : job.priority === "High"
                                ? "#fff1d6"
                                : "#eef4ff",
                          color:
                            job.priority === "Critical"
                              ? "#b42318"
                              : job.priority === "High"
                                ? "#b54708"
                                : "#3538cd",
                        }}
                      >
                        {job.priority}
                      </span>
                    </div>
                    <p style={{ ...styles.muted, margin: "5px 0" }}>
                      {job.id} · {job.customer}
                    </p>
                    <p style={{ fontSize: 13, margin: 0 }}>
                      {job.date} · {job.start}–{job.end} · {job.duration} min
                    </p>
                    <p style={{ ...styles.muted, margin: "5px 0 0" }}>
                      Required: {job.skills.join(", ")}
                    </p>
                  </div>
                  <div>
                    <p style={{ ...styles.muted, margin: "0 0 7px" }}>
                      Dispatch status
                    </p>
                    {technician ? (
                      <>
                        <strong style={{ color: "#067647" }}>
                          {technician.name}
                        </strong>
                        <p style={{ ...styles.muted, margin: "4px 0" }}>
                          Assigned
                        </p>
                        <button
                          type="button"
                          onClick={() => removeAssignment(job.id)}
                          style={{
                            ...styles.button,
                            padding: "6px 9px",
                            background: "#fff1f0",
                            color: "#b42318",
                          }}
                        >
                          Remove assignment
                        </button>
                      </>
                    ) : (
                      <strong style={{ color: "#b54708" }}>Unassigned</strong>
                    )}
                  </div>
                  <div>
                    {!assignment && (
                      <>
                        <label
                          style={{
                            ...styles.muted,
                            display: "block",
                            marginBottom: 5,
                          }}
                          htmlFor={`tech-${job.id}`}
                        >
                          Eligible technician
                        </label>
                        <select
                          id={`tech-${job.id}`}
                          aria-label={`Technician for ${job.title}`}
                          value={selectedTechnicians[job.id] || ""}
                          onChange={(event) =>
                            setSelectedTechnicians((current) => ({
                              ...current,
                              [job.id]: event.target.value,
                            }))
                          }
                          style={styles.select}
                        >
                          <option value="">Select technician</option>
                          {eligible.map((person) => (
                            <option key={person.id} value={person.id}>
                              {person.name}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          disabled={!selectedTechnicians[job.id]}
                          onClick={() => assignJob(job)}
                          style={{
                            ...styles.button,
                            width: "100%",
                            marginTop: 7,
                            background: selectedTechnicians[job.id]
                              ? "#155eef"
                              : "#eaecf0",
                            color: selectedTechnicians[job.id]
                              ? "#fff"
                              : "#98a2b3",
                          }}
                        >
                          Assign job
                        </button>
                        <p style={{ ...styles.muted, margin: "6px 0 0" }}>
                          {eligible.length
                            ? `${eligible.length} eligible technician${eligible.length === 1 ? "" : "s"}`
                            : "No eligible technician"}
                        </p>
                      </>
                    )}
                  </div>
                </article>
              );
            })}
            {!filteredJobs.length && (
              <p style={{ ...styles.muted, textAlign: "center", padding: 24 }}>
                No jobs match the selected filters.
              </p>
            )}
          </div>
        </section>

        <section style={styles.panel}>
          <h2 style={{ margin: "0 0 5px", fontSize: 19 }}>
            Technician capacity
          </h2>
          <p style={{ ...styles.muted, margin: "0 0 16px" }}>
            Assigned hours are calculated from scheduled job duration. Weekly
            limits are shown per technician.
          </p>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit,minmax(260px,1fr))",
              gap: 12,
            }}
          >
            {technicians.map((person) => {
              const minutes = totalMinutes(person.id);
              const percentage = Math.min(
                100,
                Math.round((minutes / (person.weeklyLimit * 60)) * 100),
              );
              const count = assignments.filter(
                (item) => item.technicianId === person.id,
              ).length;
              return (
                <div
                  key={person.id}
                  style={{
                    border: "1px solid #e4e7ec",
                    borderRadius: 10,
                    padding: 13,
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      gap: 8,
                    }}
                  >
                    <strong>{person.name}</strong>
                    <span style={{ ...styles.muted, whiteSpace: "nowrap" }}>
                      {count} jobs
                    </span>
                  </div>
                  <p style={{ ...styles.muted, margin: "5px 0" }}>
                    {person.skills.join(" · ")}
                  </p>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      fontSize: 12,
                      margin: "12px 0 6px",
                    }}
                  >
                    <span>
                      {(minutes / 60).toFixed(1)} / {person.weeklyLimit} hrs
                    </span>
                    <strong>{percentage}%</strong>
                  </div>
                  <div
                    aria-label={`${person.name} utilization ${percentage}%`}
                    style={{
                      height: 7,
                      background: "#eaecf0",
                      borderRadius: 8,
                      overflow: "hidden",
                    }}
                  >
                    <div
                      style={{
                        height: "100%",
                        width: `${percentage}%`,
                        background: percentage >= 85 ? "#f79009" : "#1570ef",
                        borderRadius: 8,
                      }}
                    />
                  </div>
                  {person.datesOff.length > 0 && (
                    <p style={{ ...styles.muted, margin: "8px 0 0" }}>
                      Unavailable: {person.datesOff.join(", ")}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </main>
  );
}
