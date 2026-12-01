import { useEffect, useMemo, useRef, useState } from "react";

const STORAGE_KEY = "calendar-scheduler-state";
const DEFAULT_ZONE = "Asia/Kolkata";
const ZONES = [
  "Asia/Kolkata",
  "UTC",
  "America/New_York",
  "Europe/London",
  "Asia/Tokyo",
  "Australia/Sydney",
];

const pad = (value) => String(value).padStart(2, "0");

function dateKey(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function parseDateKey(key) {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day, 12);
}

function addDays(key, amount) {
  const date = parseDateKey(key);
  date.setDate(date.getDate() + amount);
  return dateKey(date);
}

function dayDifference(first, second) {
  return Math.round(
    (parseDateKey(second).getTime() - parseDateKey(first).getTime()) / 86400000,
  );
}

function getParts(instant, timeZone) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(instant));

  return Object.fromEntries(
    parts
      .filter((part) => part.type !== "literal")
      .map((part) => [part.type, part.value]),
  );
}

function zonedDateTimeToISO(key, time, timeZone) {
  const [year, month, day] = key.split("-").map(Number);
  const [hour, minute] = time.split(":").map(Number);
  const target = Date.UTC(year, month - 1, day, hour, minute);
  let guess = target;

  // Recalculate the offset until the requested wall-clock time is represented.
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const parts = getParts(guess, timeZone);
    const represented = Date.UTC(
      Number(parts.year),
      Number(parts.month) - 1,
      Number(parts.day),
      Number(parts.hour),
      Number(parts.minute),
    );
    guess += target - represented;
  }

  return new Date(guess).toISOString();
}

function eventDateTime(instant, timeZone) {
  const parts = getParts(instant, timeZone);
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    time: `${parts.hour}:${parts.minute}`,
  };
}

function formatTime(instant, timeZone) {
  return new Intl.DateTimeFormat("en", {
    timeZone,
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(instant));
}

function formatDate(key, options = {}) {
  return new Intl.DateTimeFormat("en", {
    weekday: options.weekday ? "short" : undefined,
    month: options.month || "short",
    day: "numeric",
    year: options.year ? "numeric" : undefined,
  }).format(parseDateKey(key));
}

function startOfWeek(key) {
  const date = parseDateKey(key);
  date.setDate(date.getDate() - date.getDay());
  return dateKey(date);
}

function monthStart(key) {
  const date = parseDateKey(key);
  date.setDate(1);
  return dateKey(date);
}

function monthGrid(key) {
  const first = parseDateKey(monthStart(key));
  const start = new Date(first);
  start.setDate(1 - first.getDay());

  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(start);
    date.setDate(start.getDate() + index);
    return dateKey(date);
  });
}

function validEvent(event) {
  return (
    event &&
    typeof event.id === "string" &&
    typeof event.title === "string" &&
    typeof event.start === "string" &&
    typeof event.end === "string" &&
    Number.isFinite(Date.parse(event.start)) &&
    Number.isFinite(Date.parse(event.end)) &&
    Date.parse(event.end) > Date.parse(event.start) &&
    typeof event.timeZone === "string" &&
    ["none", "daily", "weekly"].includes(event.recurrence?.frequency) &&
    Array.isArray(event.exceptions) &&
    typeof event.overrides === "object"
  );
}

function loadCalendar() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return { events: [], timeZone: DEFAULT_ZONE };

    const parsed = JSON.parse(saved);
    if (
      !parsed ||
      !Array.isArray(parsed.events) ||
      !parsed.events.every(validEvent) ||
      typeof parsed.timeZone !== "string"
    ) {
      throw new Error("Invalid calendar data");
    }

    // Validate that the saved timezone is supported by Intl.
    new Intl.DateTimeFormat("en", { timeZone: parsed.timeZone });

    return parsed;
  } catch {
    return { events: [], timeZone: DEFAULT_ZONE };
  }
}

function occurrenceList(event, rangeStart, rangeEnd) {
  const zone = event.timeZone;
  const base = eventDateTime(event.start, zone);
  const duration = Date.parse(event.end) - Date.parse(event.start);
  const until = event.recurrence.until || "9999-12-31";
  const results = [];

  for (
    let key = rangeStart;
    dayDifference(key, rangeEnd) >= 0;
    key = addDays(key, 1)
  ) {
    const difference = dayDifference(base.date, key);
    if (difference < 0 || key > until) continue;

    const frequency = event.recurrence.frequency;
    if (frequency === "none" && difference !== 0) continue;
    if (frequency === "daily" && difference < 0) continue;
    if (frequency === "weekly") {
      const baseWeekday = parseDateKey(base.date).getDay();
      const currentWeekday = parseDateKey(key).getDay();
      if (currentWeekday !== baseWeekday || Math.floor(difference / 7) < 0) {
        continue;
      }
    }

    if (frequency === "none" && key !== base.date) continue;
    const override = event.overrides[key];

    if (event.exceptions.includes(key) && !override) continue;
    const start = override?.start || zonedDateTimeToISO(key, base.time, zone);
    const end =
      override?.end || new Date(Date.parse(start) + duration).toISOString();

    results.push({
      event,
      key,
      start,
      end,
      instanceId: `${event.id}::${key}`,
    });
  }

  for (const [originalKey, override] of Object.entries(event.overrides || {})) {
    const movedDate = eventDateTime(override.start, event.timeZone).date;

    if (
      movedDate >= rangeStart &&
      movedDate <= rangeEnd &&
      !results.some((item) => item.key === originalKey)
    ) {
      results.push({
        event,
        key: originalKey,
        start: override.start,
        end: override.end,
        instanceId: `${event.id}::${originalKey}`,
      });
    }
  }

  return results;
}

function allOccurrences(events, start, end) {
  return events.flatMap((event) => occurrenceList(event, start, end));
}

function overlaps(start, end, occurrences, excludeId = null) {
  const startMs = Date.parse(start);
  const endMs = Date.parse(end);

  return occurrences.some((item) => {
    if (item.event.id === excludeId) return false;
    return startMs < Date.parse(item.end) && endMs > Date.parse(item.start);
  });
}

function createId() {
  return `event-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

const buttonStyle = {
  padding: "8px 12px",
  border: "1px solid #cbd5e1",
  borderRadius: 7,
  background: "white",
  cursor: "pointer",
};

const inputStyle = {
  width: "100%",
  boxSizing: "border-box",
  padding: 9,
  border: "1px solid #cbd5e1",
  borderRadius: 6,
  marginTop: 5,
};

export function App() {
  const [calendar, setCalendar] = useState(loadCalendar);
  const [selectedDate, setSelectedDate] = useState(() => dateKey(new Date()));
  const [view, setView] = useState("month");
  const [form, setForm] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [editingOccurrence, setEditingOccurrence] = useState(null);
  const [dragged, setDragged] = useState(null);
  const [message, setMessage] = useState("Calendar ready");
  const skipNextPersist = useRef(false);

  const events = calendar.events;
  const timeZone = calendar.timeZone;

  useEffect(() => {
    if (skipNextPersist.current) {
      skipNextPersist.current = false;
      return;
    }

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(calendar));
    } catch {
      setMessage("Unable to save calendar changes");
    }
  }, [calendar]);

  const visibleDates = useMemo(() => {
    if (view === "day") return [selectedDate];
    if (view === "week") {
      const start = startOfWeek(selectedDate);
      return Array.from({ length: 7 }, (_, index) => addDays(start, index));
    }
    return monthGrid(selectedDate);
  }, [selectedDate, view]);

  const visibleStart = visibleDates[0];
  const visibleEnd = visibleDates[visibleDates.length - 1];

  const occurrences = useMemo(
    () =>
      allOccurrences(events, addDays(visibleStart, -1), addDays(visibleEnd, 1)),
    [events, visibleStart, visibleEnd],
  );

  function updateCalendar(nextEvents, nextZone = timeZone) {
    setCalendar({ events: nextEvents, timeZone: nextZone });
  }

  function navigate(amount) {
    if (view === "day") {
      setSelectedDate(addDays(selectedDate, amount));
    } else if (view === "week") {
      setSelectedDate(addDays(selectedDate, amount * 7));
    } else {
      const date = parseDateKey(selectedDate);
      date.setMonth(date.getMonth() + amount);
      setSelectedDate(dateKey(date));
    }
  }

  function openForm(key = selectedDate, hour = 9, occurrence = null) {
    const startTime = `${pad(hour)}:00`;
    const endTime = `${pad(Math.min(hour + 1, 23))}:00`;

    setEditingId(occurrence?.event.id || null);
    setEditingOccurrence(occurrence || null);

    if (occurrence) {
      const start = eventDateTime(occurrence.start, occurrence.event.timeZone);
      const end = eventDateTime(occurrence.end, occurrence.event.timeZone);

      setForm({
        title: occurrence.event.title,
        date: start.date,
        start: start.time,
        end: end.time,
        timeZone: occurrence.event.timeZone,
        frequency: occurrence.event.recurrence.frequency,
        until: occurrence.event.recurrence.until || "",
      });
      return;
    }

    setForm({
      title: "",
      date: key,
      start: startTime,
      end: endTime,
      timeZone,
      frequency: "none",
      until: "",
    });
  }

  function closeForm() {
    setForm(null);
    setEditingId(null);
    setEditingOccurrence(null);
  }

  function saveEvent(event) {
    event.preventDefault();

    const title = form.title.trim();
    if (!title) {
      setMessage("Enter an event title");
      return;
    }

    if (form.end <= form.start) {
      setMessage("End time must be later than start time");
      return;
    }

    const start = zonedDateTimeToISO(form.date, form.start, form.timeZone);
    const end = zonedDateTimeToISO(form.date, form.end, form.timeZone);

    if (Date.parse(end) <= Date.parse(start)) {
      setMessage("End time must be later than start time");
      return;
    }

    const candidate = {
      id: editingId || createId(),
      title,
      start,
      end,
      timeZone: form.timeZone,
      recurrence: {
        frequency: form.frequency,
        until: form.frequency === "none" ? "" : form.until,
      },
      exceptions: editingId
        ? events.find((item) => item.id === editingId)?.exceptions || []
        : [],
      overrides: editingId
        ? events.find((item) => item.id === editingId)?.overrides || {}
        : {},
    };

    const nextEvents = editingId
      ? events.map((item) => (item.id === editingId ? candidate : item))
      : [...events, candidate];

    const rangeStart = addDays(form.date, -1);
    const rangeEnd = form.until || addDays(form.date, 365);
    const candidateOccurrences = occurrenceList(
      candidate,
      rangeStart,
      rangeEnd,
    );
    const otherOccurrences = allOccurrences(
      nextEvents.filter((item) => item.id !== candidate.id),
      rangeStart,
      rangeEnd,
    );

    const conflict = candidateOccurrences.some((item) =>
      overlaps(item.start, item.end, otherOccurrences),
    );

    if (conflict) {
      setMessage("This event overlaps another scheduled event");
      return;
    }

    updateCalendar(nextEvents);
    setSelectedDate(form.date);
    setMessage(editingId ? "Event updated" : "Event created");
    closeForm();
  }

  function deleteEvent(id) {
    updateCalendar(events.filter((event) => event.id !== id));
    setMessage("Event deleted");
    closeForm();
  }

  function skipOccurrence(occurrence) {
    const nextEvents = events.map((event) => {
      if (event.id !== occurrence.event.id) return event;

      const overrides = { ...event.overrides };
      delete overrides[occurrence.key];

      return {
        ...event,
        exceptions: [...new Set([...event.exceptions, occurrence.key])],
        overrides,
      };
    });

    updateCalendar(nextEvents);
    setMessage("Occurrence skipped");
    closeForm();
  }

  function moveOccurrence(occurrence, destinationDate, hour = null) {
    const event = occurrence.event;
    const duration = Date.parse(occurrence.end) - Date.parse(occurrence.start);
    const startParts = eventDateTime(occurrence.start, event.timeZone);
    const targetTime =
      hour === null
        ? startParts.time
        : `${pad(hour)}:${startParts.time.slice(3)}`;
    const start = zonedDateTimeToISO(
      destinationDate,
      targetTime,
      event.timeZone,
    );
    const end = new Date(Date.parse(start) + duration).toISOString();

    const other = allOccurrences(
      events.filter((item) => item.id !== event.id),
      addDays(destinationDate, -1),
      addDays(destinationDate, 2),
    );

    const sameSeries = occurrenceList(
      event,
      addDays(destinationDate, -1),
      addDays(destinationDate, 2),
    ).filter((item) => item.key !== occurrence.key);

    if (overlaps(start, end, [...other, ...sameSeries])) {
      setMessage("This move would overlap another event");
      return;
    }

    const nextEvents = events.map((item) => {
      if (item.id !== event.id) return item;

      if (item.recurrence.frequency === "none") {
        return { ...item, start, end };
      }

      return {
        ...item,
        exceptions: [...new Set([...item.exceptions, occurrence.key])],
        overrides: {
          ...item.overrides,
          [occurrence.key]: { start, end },
        },
      };
    });

    updateCalendar(nextEvents);
    setMessage("Event moved");
  }

  function resizeOccurrence(occurrence) {
    const nextEnd = new Date(
      Date.parse(occurrence.end) + 30 * 60000,
    ).toISOString();
    const other = allOccurrences(
      events.filter((item) => item.id !== occurrence.event.id),
      occurrence.key,
      addDays(occurrence.key, 1),
    );

    if (overlaps(occurrence.start, nextEnd, other)) {
      setMessage("This resize would overlap another event");
      return;
    }

    const event = occurrence.event;
    const nextEvents = events.map((item) => {
      if (item.id !== event.id) return item;

      if (item.recurrence.frequency === "none") {
        return { ...item, end: nextEnd };
      }

      return {
        ...item,
        overrides: {
          ...item.overrides,
          [occurrence.key]: { start: occurrence.start, end: nextEnd },
        },
      };
    });

    updateCalendar(nextEvents);
    setMessage("Event extended by 30 minutes");
  }

  function handleDragStart(event, occurrence) {
    const data = {
      eventId: occurrence.event.id,
      date: occurrence.key,
    };

    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", JSON.stringify(data));
    setDragged(data);
  }

  function handleDrop(event, destinationDate, hour = null) {
    event.preventDefault();

    let data = dragged;
    try {
      data = data || JSON.parse(event.dataTransfer.getData("text/plain"));
    } catch {
      setMessage("Invalid calendar drop");
      return;
    }

    const occurrence = occurrences.find(
      (item) => item.event.id === data?.eventId && item.key === data?.date,
    );

    if (!occurrence) {
      setMessage("Event could not be found");
      setDragged(null);
      return;
    }

    moveOccurrence(occurrence, destinationDate, hour);
    setDragged(null);
  }

  function changeZone(nextZone) {
    try {
      new Intl.DateTimeFormat("en", { timeZone: nextZone });
      setCalendar((previous) => ({ ...previous, timeZone: nextZone }));
      setMessage(`Calendar timezone changed to ${nextZone}`);
    } catch {
      setMessage("Invalid timezone");
    }
  }

  function eventsForDate(key) {
    return occurrences
      .filter((item) => {
        const displayed = eventDateTime(item.start, timeZone);
        return displayed.date === key;
      })
      .sort((a, b) => Date.parse(a.start) - Date.parse(b.start));
  }

  function eventCard(occurrence) {
    const { event } = occurrence;

    return (
      <article
        key={occurrence.instanceId}
        data-testid={`calendar-event-${event.id}`}
        draggable
        onDragStart={(e) => handleDragStart(e, occurrence)}
        onDragEnd={() => setDragged(null)}
        style={{
          background: "#dbeafe",
          border: "1px solid #93c5fd",
          borderRadius: 6,
          padding: 7,
          marginTop: 5,
          color: "#1e3a8a",
          fontSize: 12,
          cursor: "grab",
          minWidth: 0,
        }}
      >
        <button
          type="button"
          onClick={() => openForm(occurrence.key, 9, occurrence)}
          aria-label={`Edit ${event.title}`}
          style={{
            border: 0,
            padding: 0,
            background: "transparent",
            color: "inherit",
            textAlign: "left",
            cursor: "pointer",
            width: "100%",
            fontWeight: 700,
          }}
        >
          {event.title}
        </button>
        <div>
          {formatTime(occurrence.start, timeZone)} –{" "}
          {formatTime(occurrence.end, timeZone)}
        </div>
        <button
          type="button"
          aria-label={`Extend ${event.title} by 30 minutes`}
          onClick={() => resizeOccurrence(occurrence)}
          style={{
            ...buttonStyle,
            padding: "3px 6px",
            fontSize: 11,
            marginTop: 4,
          }}
        >
          +30 min
        </button>
        {event.recurrence.frequency !== "none" && (
          <button
            type="button"
            aria-label={`Skip ${event.title} on ${occurrence.key}`}
            onClick={() => skipOccurrence(occurrence)}
            style={{
              ...buttonStyle,
              padding: "3px 6px",
              fontSize: 11,
              marginTop: 4,
              marginLeft: 4,
            }}
          >
            Skip
          </button>
        )}
      </article>
    );
  }

  function renderMonth() {
    const dates = monthGrid(selectedDate);

    return (
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(7, minmax(0, 1fr))",
          gap: 5,
        }}
      >
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
          <div
            key={day}
            style={{ padding: 8, fontWeight: 700, textAlign: "center" }}
          >
            {day}
          </div>
        ))}
        {dates.map((key) => {
          const items = eventsForDate(key);
          const inMonth = key.slice(0, 7) === selectedDate.slice(0, 7);

          return (
            <div
              key={key}
              data-testid={`calendar-date-${key}`}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => handleDrop(e, key)}
              style={{
                minHeight: 115,
                padding: 6,
                border: "1px solid #e2e8f0",
                borderRadius: 7,
                background: key === selectedDate ? "#eff6ff" : "white",
                opacity: inMonth ? 1 : 0.45,
              }}
            >
              <button
                type="button"
                aria-label={`Open ${key}`}
                onClick={() => {
                  setSelectedDate(key);
                  setView("day");
                }}
                style={{
                  ...buttonStyle,
                  border: 0,
                  padding: 3,
                  fontWeight: key === selectedDate ? 800 : 500,
                }}
              >
                {parseDateKey(key).getDate()}
              </button>
              {items.slice(0, 3).map(eventCard)}
              {items.length > 3 && (
                <div style={{ fontSize: 11, color: "#64748b" }}>
                  +{items.length - 3} more
                </div>
              )}
              <button
                type="button"
                aria-label={`Add event on ${key}`}
                onClick={() => openForm(key)}
                style={{
                  ...buttonStyle,
                  padding: "2px 6px",
                  marginTop: 5,
                  fontSize: 11,
                }}
              >
                +
              </button>
            </div>
          );
        })}
      </div>
    );
  }

  function renderTimeGrid() {
    const hours = Array.from({ length: 15 }, (_, index) => index + 7);

    return (
      <div
        style={{
          display: "grid",
          gridTemplateColumns: `70px repeat(${visibleDates.length}, minmax(150px, 1fr))`,
          overflowX: "auto",
        }}
      >
        <div />
        {visibleDates.map((key) => (
          <div
            key={key}
            style={{ padding: 10, textAlign: "center", fontWeight: 700 }}
          >
            {formatDate(key, { weekday: true, month: "short" })}
          </div>
        ))}
        {hours.map((hour) => (
          <>
            <div
              key={`label-${hour}`}
              style={{ padding: 8, fontSize: 12, color: "#64748b" }}
            >
              {`${pad(hour)}:00`}
            </div>
            {visibleDates.map((key) => {
              const slotStart = zonedDateTimeToISO(
                key,
                `${pad(hour)}:00`,
                timeZone,
              );
              const slotEnd = zonedDateTimeToISO(
                key,
                `${pad(hour + 1)}:00`,
                timeZone,
              );
              const occupied = overlaps(slotStart, slotEnd, eventsForDate(key));

              return (
                <div
                  key={`${key}-${hour}`}
                  data-testid={`calendar-slot-${key}-${pad(hour)}`}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => handleDrop(e, key, hour)}
                  style={{
                    minHeight: 65,
                    borderTop: "1px solid #e2e8f0",
                    borderLeft: "1px solid #e2e8f0",
                    padding: 4,
                    background: occupied ? "#f8fafc" : "#f0fdf4",
                  }}
                >
                  {!occupied && (
                    <button
                      type="button"
                      aria-label={`Available ${key} ${pad(hour)}:00`}
                      onClick={() => openForm(key, hour)}
                      style={{
                        ...buttonStyle,
                        width: "100%",
                        padding: 5,
                        fontSize: 11,
                        borderStyle: "dashed",
                        color: "#166534",
                      }}
                    >
                      Available
                    </button>
                  )}
                  {eventsForDate(key)
                    .filter((item) => {
                      const parts = eventDateTime(item.start, timeZone);
                      return Number(parts.time.slice(0, 2)) === hour;
                    })
                    .map(eventCard)}
                </div>
              );
            })}
          </>
        ))}
      </div>
    );
  }

  const rangeLabel =
    view === "day"
      ? formatDate(selectedDate, { weekday: true, month: "long", year: true })
      : view === "week"
        ? `${formatDate(visibleStart)} – ${formatDate(visibleEnd, { year: true })}`
        : new Intl.DateTimeFormat("en", {
            month: "long",
            year: "numeric",
          }).format(parseDateKey(selectedDate));

  return (
    <main
      data-testid="calendar-scheduler"
      style={{
        maxWidth: 1250,
        margin: "24px auto",
        padding: 20,
        color: "#1e293b",
        fontFamily: "Arial, sans-serif",
      }}
    >
      <header
        style={{
          display: "flex",
          justifyContent: "space-between",
          gap: 15,
          flexWrap: "wrap",
          alignItems: "center",
        }}
      >
        <div>
          <h1 style={{ margin: 0 }}>Calendar Scheduler</h1>
          <p style={{ color: "#64748b", margin: "6px 0" }}>
            Plan events, manage availability, and coordinate timezones.
          </p>
        </div>
        <button type="button" onClick={() => openForm()} style={buttonStyle}>
          Add event
        </button>
      </header>

      <section
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: 8,
          alignItems: "center",
          margin: "20px 0",
        }}
      >
        <button
          type="button"
          onClick={() => navigate(-1)}
          style={buttonStyle}
          aria-label="Previous period"
        >
          ←
        </button>
        <button
          type="button"
          onClick={() => navigate(1)}
          style={buttonStyle}
          aria-label="Next period"
        >
          →
        </button>
        <button
          type="button"
          onClick={() => setSelectedDate(dateKey(new Date()))}
          style={buttonStyle}
        >
          Today
        </button>
        <strong style={{ minWidth: 190 }}>{rangeLabel}</strong>
        <div style={{ flex: 1 }} />
        {["month", "week", "day"].map((name) => (
          <button
            key={name}
            type="button"
            data-testid={`calendar-view-${name}`}
            aria-pressed={view === name}
            onClick={() => setView(name)}
            style={{
              ...buttonStyle,
              background: view === name ? "#1d4ed8" : "white",
              color: view === name ? "white" : "#1e293b",
            }}
          >
            {name[0].toUpperCase() + name.slice(1)}
          </button>
        ))}
        <label style={{ display: "flex", alignItems: "center", gap: 6 }}>
          Timezone
          <select
            data-testid="calendar-timezone"
            aria-label="Calendar timezone"
            value={timeZone}
            onChange={(e) => changeZone(e.target.value)}
            style={{ ...inputStyle, width: "auto", marginTop: 0 }}
          >
            {ZONES.map((zone) => (
              <option key={zone} value={zone}>
                {zone}
              </option>
            ))}
          </select>
        </label>
      </section>

      {view === "month" ? renderMonth() : renderTimeGrid()}

      {form && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="calendar-form-heading"
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 10,
            background: "rgba(15, 23, 42, .45)",
            display: "grid",
            placeItems: "center",
            padding: 15,
          }}
        >
          <form
            data-testid="calendar-event-form"
            onSubmit={saveEvent}
            style={{
              background: "white",
              borderRadius: 12,
              padding: 22,
              width: "min(440px, 100%)",
              maxHeight: "90vh",
              overflowY: "auto",
              boxShadow: "0 20px 60px rgba(0,0,0,.2)",
            }}
          >
            <h2 id="calendar-form-heading" style={{ marginTop: 0 }}>
              {editingId ? "Edit event" : "Create event"}
            </h2>

            <label>
              Title
              <input
                autoFocus
                required
                data-testid="calendar-event-title"
                aria-label="Event title"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                style={inputStyle}
              />
            </label>

            <label style={{ display: "block", marginTop: 12 }}>
              Date
              <input
                type="date"
                aria-label="Event date"
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                style={inputStyle}
              />
            </label>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 10,
                marginTop: 12,
              }}
            >
              <label>
                Start
                <input
                  type="time"
                  required
                  data-testid="calendar-event-start"
                  aria-label="Event start"
                  value={form.start}
                  onChange={(e) => setForm({ ...form, start: e.target.value })}
                  style={inputStyle}
                />
              </label>
              <label>
                End
                <input
                  type="time"
                  required
                  data-testid="calendar-event-end"
                  aria-label="Event end"
                  value={form.end}
                  onChange={(e) => setForm({ ...form, end: e.target.value })}
                  style={inputStyle}
                />
              </label>
            </div>

            <label style={{ display: "block", marginTop: 12 }}>
              Event timezone
              <select
                data-testid="calendar-event-timezone"
                aria-label="Event timezone"
                value={form.timeZone}
                onChange={(e) => setForm({ ...form, timeZone: e.target.value })}
                style={inputStyle}
              >
                {ZONES.map((zone) => (
                  <option key={zone} value={zone}>
                    {zone}
                  </option>
                ))}
              </select>
            </label>

            <label style={{ display: "block", marginTop: 12 }}>
              Recurrence
              <select
                data-testid="calendar-event-recurrence"
                aria-label="Event recurrence"
                value={form.frequency}
                onChange={(e) =>
                  setForm({ ...form, frequency: e.target.value })
                }
                style={inputStyle}
              >
                <option value="none">Does not repeat</option>
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
              </select>
            </label>

            {form.frequency !== "none" && (
              <label style={{ display: "block", marginTop: 12 }}>
                Repeat until
                <input
                  type="date"
                  aria-label="Recurrence end date"
                  min={form.date}
                  value={form.until}
                  onChange={(e) => setForm({ ...form, until: e.target.value })}
                  style={inputStyle}
                />
              </label>
            )}

            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: 8,
                marginTop: 20,
              }}
            >
              <button
                type="submit"
                style={{
                  ...buttonStyle,
                  background: "#1d4ed8",
                  color: "white",
                }}
              >
                Save event
              </button>
              <button type="button" onClick={closeForm} style={buttonStyle}>
                Cancel
              </button>
              {editingId && (
                <button
                  type="button"
                  onClick={() => deleteEvent(editingId)}
                  style={{ ...buttonStyle, color: "#b91c1c" }}
                >
                  Delete event
                </button>
              )}
              {editingOccurrence &&
                editingOccurrence.event.recurrence.frequency !== "none" && (
                  <button
                    type="button"
                    onClick={() => skipOccurrence(editingOccurrence)}
                    style={buttonStyle}
                  >
                    Skip this occurrence
                  </button>
                )}
            </div>
          </form>
        </div>
      )}

      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        data-testid="calendar-status"
        style={{
          marginTop: 18,
          padding: 12,
          borderRadius: 7,
          background: "#eff6ff",
          color: "#1d4ed8",
        }}
      >
        {message}
      </div>

      <button
        type="button"
        data-testid="calendar-reset"
        onClick={() => {
          skipNextPersist.current = true;
          setCalendar({ events: [], timeZone: DEFAULT_ZONE });
          setSelectedDate(dateKey(new Date()));
          setView("month");
          closeForm();
          localStorage.removeItem(STORAGE_KEY);
          setMessage("Calendar reset");
        }}
        style={{ ...buttonStyle, marginTop: 12 }}
      >
        Reset calendar
      </button>
    </main>
  );
}

export default App;
