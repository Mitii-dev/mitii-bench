import React, { useMemo, useState } from "react";

export const RETENTION_EVENTS = [
  {
    userId: "u01",
    eventName: "signup",
    timestamp: "2025-01-06T09:00:00Z",
    segment: "Free",
  },
  { userId: "u01", eventName: "active", timestamp: "2025-01-13T10:00:00Z" },
  { userId: "u01", eventName: "active", timestamp: "2025-01-13T15:00:00Z" },
  { userId: "u01", eventName: "active", timestamp: "2025-01-20T11:00:00Z" },

  {
    userId: "u02",
    eventName: "signup",
    timestamp: "2025-01-06T12:00:00Z",
    segment: "Free",
  },
  { userId: "u02", eventName: "active", timestamp: "2025-01-20T08:00:00Z" },
  { userId: "u02", eventName: "active", timestamp: "2025-02-03T08:00:00Z" },

  {
    userId: "u03",
    eventName: "signup",
    timestamp: "2025-01-07T10:00:00Z",
    segment: "Pro",
  },
  { userId: "u03", eventName: "active", timestamp: "2025-01-14T10:00:00Z" },
  { userId: "u03", eventName: "active", timestamp: "2025-01-21T10:00:00Z" },
  { userId: "u03", eventName: "active", timestamp: "2025-01-28T10:00:00Z" },

  {
    userId: "u04",
    eventName: "signup",
    timestamp: "2025-01-08T10:00:00Z",
    segment: "Pro",
  },
  { userId: "u04", eventName: "active", timestamp: "2025-01-22T10:00:00Z" },

  {
    userId: "u05",
    eventName: "signup",
    timestamp: "2025-01-13T10:00:00Z",
    segment: "Free",
  },
  { userId: "u05", eventName: "active", timestamp: "2025-01-20T10:00:00Z" },
  { userId: "u05", eventName: "active", timestamp: "2025-01-27T10:00:00Z" },

  {
    userId: "u06",
    eventName: "signup",
    timestamp: "2025-01-14T10:00:00Z",
    segment: "Enterprise",
  },
  { userId: "u06", eventName: "active", timestamp: "2025-01-28T10:00:00Z" },
  { userId: "u06", eventName: "active", timestamp: "2025-02-04T10:00:00Z" },

  {
    userId: "u07",
    eventName: "signup",
    timestamp: "2025-01-15T10:00:00Z",
    segment: "Free",
  },
  { userId: "u07", eventName: "active", timestamp: "2025-01-29T10:00:00Z" },

  {
    userId: "u08",
    eventName: "signup",
    timestamp: "2025-01-20T10:00:00Z",
    segment: "Pro",
  },
  { userId: "u08", eventName: "active", timestamp: "2025-01-27T10:00:00Z" },
  { userId: "u08", eventName: "active", timestamp: "2025-02-03T10:00:00Z" },

  {
    userId: "u09",
    eventName: "signup",
    timestamp: "2025-01-21T10:00:00Z",
    segment: "Enterprise",
  },
  { userId: "u09", eventName: "active", timestamp: "2025-02-04T10:00:00Z" },

  {
    userId: "u10",
    eventName: "signup",
    timestamp: "2025-01-27T10:00:00Z",
    segment: "Free",
  },
  { userId: "u10", eventName: "active", timestamp: "2025-02-03T10:00:00Z" },

  {
    userId: "u11",
    eventName: "signup",
    timestamp: "2025-01-28T10:00:00Z",
    segment: "Pro",
  },
  { userId: "u11", eventName: "active", timestamp: "2025-02-11T10:00:00Z" },

  {
    userId: "u12",
    eventName: "signup",
    timestamp: "2025-02-03T10:00:00Z",
    segment: "Enterprise",
  },
  { userId: "u12", eventName: "active", timestamp: "2025-02-10T10:00:00Z" },
];

function parseTimestamp(value) {
  if (
    typeof value !== "string" &&
    typeof value !== "number" &&
    !(value instanceof Date)
  ) {
    return null;
  }

  const timestamp = new Date(value).getTime();
  return Number.isFinite(timestamp) ? timestamp : null;
}

function getUtcMonday(timestamp) {
  const date = new Date(timestamp);
  const day = date.getUTCDay();
  const daysSinceMonday = (day + 6) % 7;

  date.setUTCHours(0, 0, 0, 0);
  date.setUTCDate(date.getUTCDate() - daysSinceMonday);

  return date;
}

function formatUtcDate(date) {
  return date.toISOString().slice(0, 10);
}

function getWeekIndex(timestamp, cohortStartTimestamp) {
  const weekMilliseconds = 7 * 24 * 60 * 60 * 1000;
  return Math.floor((timestamp - cohortStartTimestamp) / weekMilliseconds);
}

export function buildCohortRetention(events, periodCount = 5) {
  if (
    !Array.isArray(events) ||
    !Number.isInteger(periodCount) ||
    periodCount < 1
  ) {
    return { segments: [], periods: [], cohorts: [] };
  }

  const signups = new Map();
  const activities = [];

  for (const event of events) {
    if (
      !event ||
      typeof event !== "object" ||
      typeof event.userId !== "string" ||
      !event.userId.trim()
    ) {
      continue;
    }

    const timestamp = parseTimestamp(event.timestamp);
    if (timestamp === null) continue;

    if (event.eventName === "signup") {
      if (typeof event.segment !== "string" || !event.segment.trim()) continue;

      const previous = signups.get(event.userId);
      if (!previous || timestamp < previous.timestamp) {
        signups.set(event.userId, {
          userId: event.userId,
          timestamp,
          cohortStart: getUtcMonday(timestamp),
          segment: event.segment.trim(),
        });
      }
    } else if (event.eventName === "active") {
      activities.push({ userId: event.userId, timestamp });
    }
  }

  const cohortMap = new Map();

  for (const signup of signups.values()) {
    const cohortStart = formatUtcDate(signup.cohortStart);
    const key = `${cohortStart}::${signup.segment}`;

    if (!cohortMap.has(key)) {
      cohortMap.set(key, {
        key,
        cohortStart,
        cohortStartTimestamp: signup.cohortStart.getTime(),
        segment: signup.segment,
        users: new Set(),
        activityByPeriod: Array.from({ length: periodCount }, () => new Set()),
      });
    }

    cohortMap.get(key).users.add(signup.userId);
  }

  const signupByUser = signups;

  for (const activity of activities) {
    const signup = signupByUser.get(activity.userId);
    if (!signup || activity.timestamp < signup.timestamp) continue;

    const cohortStartTimestamp = signup.cohortStart.getTime();
    const period = getWeekIndex(activity.timestamp, cohortStartTimestamp);

    if (period < 1 || period >= periodCount) continue;

    const cohortKey = `${formatUtcDate(signup.cohortStart)}::${signup.segment}`;
    const cohort = cohortMap.get(cohortKey);

    if (cohort) {
      cohort.activityByPeriod[period].add(activity.userId);
    }
  }

  const cohorts = Array.from(cohortMap.values())
    .sort((a, b) => {
      const dateDifference = a.cohortStartTimestamp - b.cohortStartTimestamp;
      return dateDifference || a.segment.localeCompare(b.segment);
    })
    .map((cohort) => {
      const cohortSize = cohort.users.size;

      return {
        key: cohort.key,
        cohortStart: cohort.cohortStart,
        segment: cohort.segment,
        cohortSize,
        retention: Array.from({ length: periodCount }, (_, period) => {
          const activeUsers =
            period === 0 ? cohortSize : cohort.activityByPeriod[period].size;

          return {
            period,
            activeUsers,
            retentionRate:
              cohortSize === 0 ? 0 : (activeUsers / cohortSize) * 100,
          };
        }),
      };
    });

  const segments = Array.from(
    new Set(cohorts.map((cohort) => cohort.segment)),
  ).sort();

  return {
    segments,
    periods: Array.from({ length: periodCount }, (_, index) => index),
    cohorts,
  };
}

function getRetentionBackground(rate) {
  if (rate >= 75) return "#14532d";
  if (rate >= 50) return "#166534";
  if (rate >= 25) return "#365314";
  if (rate > 0) return "#713f12";
  return "#27272a";
}

export function App() {
  const [selectedSegment, setSelectedSegment] = useState("All");

  const analysis = useMemo(() => buildCohortRetention(RETENTION_EVENTS, 5), []);

  const visibleCohorts = useMemo(
    () =>
      selectedSegment === "All"
        ? analysis.cohorts
        : analysis.cohorts.filter(
            (cohort) => cohort.segment === selectedSegment,
          ),
    [analysis, selectedSegment],
  );

  const cohortCount = visibleCohorts.length;
  const totalUsers = visibleCohorts.reduce(
    (total, cohort) => total + cohort.cohortSize,
    0,
  );

  return (
    <main
      data-testid="cohort-retention-analysis"
      style={{
        minHeight: "100vh",
        padding: "32px",
        background: "#09090b",
        color: "#f4f4f5",
        fontFamily: "Inter, system-ui, sans-serif",
      }}
    >
      <div style={{ maxWidth: "1100px", margin: "0 auto" }}>
        <header style={{ marginBottom: "28px" }}>
          <p
            style={{
              color: "#a1a1aa",
              fontSize: "12px",
              letterSpacing: "2px",
              textTransform: "uppercase",
            }}
          >
            Product analytics
          </p>
          <h1 style={{ fontSize: "30px", margin: "8px 0", fontWeight: 700 }}>
            Cohort Retention Analysis
          </h1>
          <p style={{ color: "#a1a1aa", margin: 0, lineHeight: 1.6 }}>
            Track how user engagement changes after signup, week by week.
          </p>
        </header>

        <section
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "end",
            justifyContent: "space-between",
            gap: "16px",
            marginBottom: "20px",
          }}
        >
          <label
            style={{
              display: "grid",
              gap: "8px",
              color: "#d4d4d8",
              fontSize: "13px",
            }}
          >
            Segment
            <select
              aria-label="Filter by segment"
              data-testid="segment-filter"
              value={selectedSegment}
              onChange={(event) => setSelectedSegment(event.target.value)}
              style={{
                minWidth: "200px",
                padding: "10px 12px",
                borderRadius: "8px",
                border: "1px solid #3f3f46",
                background: "#18181b",
                color: "#fafafa",
              }}
            >
              <option value="All">All segments</option>
              {analysis.segments.map((segment) => (
                <option key={segment} value={segment}>
                  {segment}
                </option>
              ))}
            </select>
          </label>

          <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
            <SummaryCard
              label="Cohorts"
              value={cohortCount}
              testId="cohort-count"
            />
            <SummaryCard
              label="Users"
              value={totalUsers}
              testId="total-users"
            />
          </div>
        </section>

        <section
          style={{
            border: "1px solid #27272a",
            borderRadius: "12px",
            background: "#111113",
            overflow: "hidden",
          }}
        >
          <div style={{ padding: "20px 20px 12px" }}>
            <h2 style={{ fontSize: "17px", margin: 0 }}>Weekly retention</h2>
            <p
              style={{ color: "#a1a1aa", fontSize: "13px", margin: "6px 0 0" }}
            >
              Percentage of each signup cohort active in each following week.
            </p>
          </div>

          {visibleCohorts.length === 0 ? (
            <div
              data-testid="cohort-empty-state"
              style={{
                padding: "40px 20px",
                textAlign: "center",
                color: "#a1a1aa",
              }}
            >
              No cohorts found for this segment.
            </div>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table
                data-testid="cohort-retention-table"
                style={{
                  width: "100%",
                  borderCollapse: "collapse",
                  minWidth: "720px",
                  textAlign: "left",
                }}
              >
                <thead>
                  <tr
                    style={{
                      color: "#a1a1aa",
                      fontSize: "12px",
                      background: "#18181b",
                    }}
                  >
                    <th style={cellStyle}>Cohort week</th>
                    <th style={cellStyle}>Segment</th>
                    <th style={cellStyle}>Users</th>
                    {analysis.periods.map((period) => (
                      <th
                        key={period}
                        style={{ ...cellStyle, textAlign: "center" }}
                      >
                        Week {period}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {visibleCohorts.map((cohort) => (
                    <tr
                      key={cohort.key}
                      data-testid={`cohort-row-${cohort.key}`}
                      style={{ borderTop: "1px solid #27272a" }}
                    >
                      <td style={cellStyle}>{cohort.cohortStart}</td>
                      <td style={cellStyle}>
                        <span
                          style={{
                            display: "inline-block",
                            padding: "4px 8px",
                            borderRadius: "20px",
                            background: "#27272a",
                            color: "#e4e4e7",
                            fontSize: "12px",
                          }}
                        >
                          {cohort.segment}
                        </span>
                      </td>
                      <td style={cellStyle}>{cohort.cohortSize}</td>
                      {cohort.retention.map((entry) => (
                        <td
                          key={entry.period}
                          data-testid={`retention-cell-${cohort.key}-${entry.period}`}
                          style={{
                            ...cellStyle,
                            textAlign: "center",
                            background: getRetentionBackground(
                              entry.retentionRate,
                            ),
                            color: "#f4f4f5",
                            fontWeight: 600,
                          }}
                        >
                          {entry.retentionRate.toFixed(1)}%
                          <div
                            style={{
                              fontSize: "10px",
                              fontWeight: 400,
                              color: "#d4d4d8",
                              marginTop: "3px",
                            }}
                          >
                            {entry.activeUsers}/{cohort.cohortSize}
                          </div>
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <footer
          style={{ marginTop: "14px", color: "#71717a", fontSize: "12px" }}
        >
          Week 0 represents the original cohort size. Later weeks count distinct
          active users.
        </footer>
      </div>
    </main>
  );
}

function SummaryCard({ label, value, testId }) {
  return (
    <div
      style={{
        minWidth: "120px",
        padding: "12px 16px",
        borderRadius: "10px",
        border: "1px solid #27272a",
        background: "#18181b",
      }}
    >
      <div style={{ color: "#a1a1aa", fontSize: "12px" }}>{label}</div>
      <div
        data-testid={testId}
        style={{ fontSize: "22px", fontWeight: 700, marginTop: "4px" }}
      >
        {value}
      </div>
    </div>
  );
}

const cellStyle = {
  padding: "13px 14px",
  fontSize: "13px",
  whiteSpace: "nowrap",
};
