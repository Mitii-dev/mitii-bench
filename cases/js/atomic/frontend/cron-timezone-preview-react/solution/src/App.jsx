import { useState } from "react";

const FIELD_CONFIG = [
  { name: "minute", min: 0, max: 59 },
  { name: "hour", min: 0, max: 23 },
  { name: "day of month", min: 1, max: 31 },
  { name: "month", min: 1, max: 12 },
  { name: "day of week", min: 0, max: 7 },
];

const styles = {
  card: {
    padding: 20,
    border: "1px solid #e2e8f0",
    borderRadius: 12,
    background: "#fff",
  },
  label: {
    display: "block",
    marginBottom: 7,
    fontSize: 13,
    fontWeight: 600,
    color: "#334155",
  },
  input: {
    width: "100%",
    boxSizing: "border-box",
    padding: "10px 12px",
    border: "1px solid #cbd5e1",
    borderRadius: 8,
    color: "#172033",
    fontSize: 14,
  },
};

function parseCronField(raw, config) {
  const values = new Set();

  for (const part of raw.split(",")) {
    if (!part) {
      throw new Error(`Invalid ${config.name} field.`);
    }

    const pieces = part.split("/");

    if (pieces.length > 2) {
      throw new Error(`Invalid step in ${config.name} field.`);
    }

    const step = pieces.length === 2 ? Number(pieces[1]) : 1;

    if (!Number.isInteger(step) || step < 1) {
      throw new Error(`Invalid step in ${config.name} field.`);
    }

    const base = pieces[0];
    let start;
    let end;

    if (base === "*") {
      start = config.min;
      end = config.max;
    } else if (base.includes("-")) {
      const range = base.split("-");

      if (range.length !== 2) {
        throw new Error(`Invalid range in ${config.name} field.`);
      }

      start = Number(range[0]);
      end = Number(range[1]);
    } else {
      start = Number(base);
      end = pieces.length === 2 ? config.max : start;
    }

    if (
      !Number.isInteger(start) ||
      !Number.isInteger(end) ||
      start < config.min ||
      end > config.max ||
      start > end
    ) {
      throw new Error(`Invalid value or range in ${config.name} field.`);
    }

    for (let value = start; value <= end; value += step) {
      values.add(config.name === "day of week" && value === 7 ? 0 : value);
    }
  }

  return {
    values,
    wildcard: raw === "*",
  };
}

function parseCronExpression(expression) {
  const fields = expression.trim().split(/\s+/);

  if (fields.length !== 5) {
    throw new Error("Enter a five-field cron expression.");
  }

  const parsed = fields.map((field, index) =>
    parseCronField(field, FIELD_CONFIG[index]),
  );

  return {
    minutes: [...parsed[0].values].sort((a, b) => a - b),
    hours: [...parsed[1].values].sort((a, b) => a - b),
    days: parsed[2].values,
    months: parsed[3].values,
    weekdays: parsed[4].values,
    dayWildcard: parsed[2].wildcard,
    weekdayWildcard: parsed[4].wildcard,
  };
}

function matchesDate(date, cron) {
  const monthMatches = cron.months.has(date.getUTCMonth() + 1);

  if (!monthMatches) return false;

  const dayMatches = cron.days.has(date.getUTCDate());
  const weekdayMatches = cron.weekdays.has(date.getUTCDay());

  let calendarMatches;

  if (cron.dayWildcard && cron.weekdayWildcard) {
    calendarMatches = true;
  } else if (cron.dayWildcard) {
    calendarMatches = weekdayMatches;
  } else if (cron.weekdayWildcard) {
    calendarMatches = dayMatches;
  } else {
    calendarMatches = dayMatches || weekdayMatches;
  }

  return calendarMatches;
}

function getZonedParts(timestamp, timeZone) {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });

  const parts = Object.fromEntries(
    formatter
      .formatToParts(new Date(timestamp))
      .filter((part) => part.type !== "literal")
      .map((part) => [part.type, Number(part.value)]),
  );

  return {
    year: parts.year,
    month: parts.month,
    day: parts.day,
    hour: parts.hour,
    minute: parts.minute,
    second: parts.second,
  };
}

function sameLocalTime(parts, local) {
  return (
    parts.year === local.year &&
    parts.month === local.month &&
    parts.day === local.day &&
    parts.hour === local.hour &&
    parts.minute === local.minute
  );
}

function getPossibleInstants(local, timeZone) {
  const naiveTimestamp = Date.UTC(
    local.year,
    local.month - 1,
    local.day,
    local.hour,
    local.minute,
  );

  const offsets = new Set();

  for (
    let timestamp = naiveTimestamp - 36 * 60 * 60 * 1000;
    timestamp <= naiveTimestamp + 36 * 60 * 60 * 1000;
    timestamp += 6 * 60 * 60 * 1000
  ) {
    const parts = getZonedParts(timestamp, timeZone);
    const representedAsUtc = Date.UTC(
      parts.year,
      parts.month - 1,
      parts.day,
      parts.hour,
      parts.minute,
      parts.second,
    );

    const roundedTimestamp = Math.floor(timestamp / 60000) * 60000;

    offsets.add(representedAsUtc - roundedTimestamp);
  }

  const instants = [];

  for (const offset of offsets) {
    const candidate = naiveTimestamp - offset;
    const parts = getZonedParts(candidate, timeZone);

    if (sameLocalTime(parts, local)) {
      instants.push(candidate);
    }
  }

  return [...new Set(instants)].sort((a, b) => a - b);
}

function formatLocalTime(timestamp, timeZone) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(timestamp));
}

function formatZoneLabel(timestamp, timeZone) {
  return (
    new Intl.DateTimeFormat("en-US", {
      timeZone,
      timeZoneName: "short",
    })
      .formatToParts(new Date(timestamp))
      .find((part) => part.type === "timeZoneName")?.value ?? timeZone
  );
}

function getCalendarSkippedDates(cron, startDate) {
  if (cron.dayWildcard) return [];

  const skipped = [];
  const startYear = startDate.getUTCFullYear();
  const startMonth = startDate.getUTCMonth();

  for (let index = 0; index < 12; index += 1) {
    const monthDate = new Date(Date.UTC(startYear, startMonth + index, 1));

    const year = monthDate.getUTCFullYear();
    const month = monthDate.getUTCMonth();
    const monthNumber = month + 1;
    const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();

    if (!cron.months.has(monthNumber)) continue;

    for (const day of [...cron.days].sort((a, b) => a - b)) {
      if (day > daysInMonth) {
        skipped.push({
          date: `${year}-${String(monthNumber).padStart(2, "0")}-${day}`,
          reason: `Day ${day} does not exist in this month.`,
        });
      }
    }
  }

  return skipped;
}

function buildPreview(expression, timeZone, startDateValue) {
  const cron = parseCronExpression(expression);

  // Validate the IANA timezone before calculating occurrences.
  new Intl.DateTimeFormat("en-US", { timeZone });

  if (!/^\d{4}-\d{2}-\d{2}$/.test(startDateValue)) {
    throw new Error("Enter a valid starting date.");
  }

  const [year, month, day] = startDateValue.split("-").map(Number);
  const startDate = new Date(Date.UTC(year, month - 1, day));

  if (
    startDate.getUTCFullYear() !== year ||
    startDate.getUTCMonth() !== month - 1 ||
    startDate.getUTCDate() !== day
  ) {
    throw new Error("Enter a valid starting date.");
  }

  const executions = [];
  const skipped = [];

  for (let index = 0; index < 370 && executions.length < 10; index += 1) {
    const date = new Date(Date.UTC(year, month - 1, day + index));

    if (!matchesDate(date, cron)) continue;

    const localDate = {
      year: date.getUTCFullYear(),
      month: date.getUTCMonth() + 1,
      day: date.getUTCDate(),
    };

    for (const hour of cron.hours) {
      for (const minute of cron.minutes) {
        const local = { ...localDate, hour, minute };
        const instants = getPossibleInstants(local, timeZone);

        if (instants.length === 0) {
          skipped.push({
            id: `${year}-${month}-${day}-${index}-${hour}-${minute}`,
            localTime: `${String(local.year).padStart(4, "0")}-${String(
              local.month,
            ).padStart(2, "0")}-${String(local.day).padStart(
              2,
              "0",
            )} ${String(hour).padStart(2, "0")}:${String(minute).padStart(
              2,
              "0",
            )}`,
            reason:
              "This local time does not exist because the clock moves forward.",
          });
          continue;
        }

        for (const timestamp of instants) {
          executions.push({
            id: timestamp,
            timestamp,
            localTime: formatLocalTime(timestamp, timeZone),
            utcTime: new Date(timestamp).toISOString(),
            zoneLabel: formatZoneLabel(timestamp, timeZone),
          });
        }
      }
    }
  }

  executions.sort((a, b) => a.timestamp - b.timestamp);

  return {
    executions: executions.slice(0, 10),
    skipped,
    calendarSkipped: getCalendarSkippedDates(cron, startDate),
  };
}

export function App() {
  const [expression, setExpression] = useState("0 2 * * *");
  const [timeZone, setTimeZone] = useState("America/New_York");
  const [startDate, setStartDate] = useState("2026-03-07");
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState("");

  function handlePreview() {
    setError("");
    setPreview(null);

    try {
      setPreview(buildPreview(expression, timeZone, startDate));
    } catch (err) {
      setError(err.message || "Unable to preview this cron schedule.");
    }
  }

  return (
    <main
      data-testid="cron-preview"
      style={{
        maxWidth: 900,
        margin: "32px auto",
        padding: 24,
        background: "#f8fafc",
        color: "#172033",
        fontFamily: "Inter, system-ui, sans-serif",
      }}
    >
      <header style={{ marginBottom: 24 }}>
        <p
          style={{
            margin: "0 0 6px",
            color: "#64748b",
            fontSize: 12,
            fontWeight: 700,
            letterSpacing: 1,
            textTransform: "uppercase",
          }}
        >
          Scheduling tools
        </p>
        <h1 style={{ margin: 0, fontSize: 28 }}>
          Cron Schedule Timezone Preview
        </h1>
        <p style={{ color: "#64748b" }}>
          Inspect scheduled executions across timezones and daylight-saving
          transitions.
        </p>
      </header>

      <section style={{ ...styles.card, marginBottom: 18 }}>
        <h2 style={{ marginTop: 0, fontSize: 18 }}>Schedule configuration</h2>

        <div style={{ display: "grid", gap: 14 }}>
          <div>
            <label htmlFor="cron-expression" style={styles.label}>
              Cron expression
            </label>
            <input
              id="cron-expression"
              data-testid="cron-expression"
              value={expression}
              onChange={(event) => setExpression(event.target.value)}
              placeholder="minute hour day month weekday"
              style={{ ...styles.input, fontFamily: "monospace" }}
            />
          </div>

          <div>
            <label htmlFor="cron-timezone" style={styles.label}>
              IANA timezone
            </label>
            <input
              id="cron-timezone"
              data-testid="cron-timezone"
              value={timeZone}
              onChange={(event) => setTimeZone(event.target.value)}
              placeholder="America/New_York"
              style={styles.input}
            />
          </div>

          <div>
            <label htmlFor="cron-start-date" style={styles.label}>
              Starting date
            </label>
            <input
              id="cron-start-date"
              data-testid="cron-start-date"
              type="date"
              value={startDate}
              onChange={(event) => setStartDate(event.target.value)}
              style={styles.input}
            />
          </div>

          <button
            type="button"
            data-testid="preview-schedule"
            onClick={handlePreview}
            style={{
              justifySelf: "start",
              padding: "11px 16px",
              border: 0,
              borderRadius: 8,
              background: "#1d4ed8",
              color: "#fff",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Preview schedule
          </button>
        </div>

        {error && (
          <p
            data-testid="cron-error"
            role="alert"
            style={{ color: "#b91c1c", marginBottom: 0 }}
          >
            {error}
          </p>
        )}
      </section>

      {preview && (
        <div style={{ display: "grid", gap: 18 }}>
          <section style={styles.card}>
            <h2 style={{ marginTop: 0, fontSize: 18 }}>Upcoming executions</h2>

            <div
              data-testid="execution-list"
              style={{ display: "grid", gap: 10 }}
            >
              {preview.executions.map((item) => (
                <article
                  data-testid="execution-row"
                  key={item.id}
                  style={{
                    padding: 14,
                    border: "1px solid #e2e8f0",
                    borderRadius: 8,
                  }}
                >
                  <strong data-testid="execution-local-time">
                    {item.localTime}
                  </strong>
                  <p
                    data-testid="execution-zone-label"
                    style={{
                      margin: "4px 0",
                      color: "#475569",
                      fontSize: 13,
                    }}
                  >
                    {item.zoneLabel}
                  </p>
                  <p
                    data-testid="execution-utc-time"
                    style={{
                      margin: 0,
                      color: "#64748b",
                      fontSize: 13,
                    }}
                  >
                    UTC: {item.utcTime}
                  </p>
                </article>
              ))}
            </div>

            {preview.executions.length === 0 && (
              <p data-testid="preview-empty" role="status">
                No executions found within the 370-day preview window.
              </p>
            )}
          </section>

          <section style={styles.card}>
            <h2 style={{ marginTop: 0, fontSize: 18 }}>
              DST-skipped occurrences
            </h2>
            <div data-testid="skipped-list" style={{ display: "grid", gap: 8 }}>
              {preview.skipped.map((item) => (
                <article
                  data-testid="skipped-row"
                  key={item.id}
                  style={{
                    padding: 12,
                    border: "1px solid #fcd34d",
                    borderRadius: 8,
                    background: "#fffbeb",
                  }}
                >
                  <strong>{item.localTime}</strong>
                  <p style={{ margin: "4px 0 0", color: "#92400e" }}>
                    {item.reason}
                  </p>
                </article>
              ))}
              {preview.skipped.length === 0 && (
                <p style={{ color: "#64748b" }}>
                  No nonexistent local execution times were encountered in this
                  preview.
                </p>
              )}
            </div>
          </section>

          <section style={styles.card}>
            <h2 style={{ marginTop: 0, fontSize: 18 }}>
              Skipped calendar dates
            </h2>
            <div
              data-testid="calendar-skipped-list"
              style={{ display: "grid", gap: 8 }}
            >
              {preview.calendarSkipped.map((item) => (
                <article
                  data-testid="calendar-skipped-row"
                  key={item.date}
                  style={{
                    padding: 12,
                    border: "1px solid #e2e8f0",
                    borderRadius: 8,
                  }}
                >
                  <strong>{item.date}</strong>
                  <p style={{ margin: "4px 0 0", color: "#64748b" }}>
                    {item.reason}
                  </p>
                </article>
              ))}
              {preview.calendarSkipped.length === 0 && (
                <p style={{ color: "#64748b" }}>
                  No selected day-of-month values are missing from the
                  applicable months.
                </p>
              )}
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
