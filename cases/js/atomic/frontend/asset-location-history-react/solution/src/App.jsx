import { useEffect, useMemo, useState } from "react";

const TRACK = [
  { id: "P01", timestamp: "2026-06-12T08:00:00Z", x: 0, y: 0 },
  { id: "P02", timestamp: "2026-06-12T08:04:00Z", x: 0.4, y: 0 },
  { id: "P03", timestamp: "2026-06-12T08:08:00Z", x: 0.8, y: 0.02 },
  { id: "P04", timestamp: "2026-06-12T08:12:00Z", x: 1.2, y: 0.01 },
  { id: "P05", timestamp: "2026-06-12T08:18:00Z", x: 1.25, y: 0.02 },
  { id: "P06", timestamp: "2026-06-12T08:24:00Z", x: 1.27, y: 0.01 },
  { id: "P07", timestamp: "2026-06-12T08:30:00Z", x: 1.26, y: 0.02 },
  { id: "P08", timestamp: "2026-06-12T08:35:00Z", x: 1.8, y: 0.1 },
  { id: "P09", timestamp: "2026-06-12T08:40:00Z", x: 2.4, y: 0.2 },
  { id: "P10", timestamp: "2026-06-12T09:05:00Z", x: 2.8, y: 0.3 },
  { id: "P11", timestamp: "2026-06-12T09:06:00Z", x: 5.5, y: 0.3 },
  { id: "P12", timestamp: "2026-06-12T09:10:00Z", x: 5.8, y: 0.5 },
];

const RULES = {
  stopRadiusKm: 0.15,
  minimumStopMinutes: 10,
  dataGapMinutes: 15,
  unusualSpeedKmh: 80,
  playbackIntervalMs: 700,
};

function distanceBetween(a, b) {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

function elapsedMinutes(a, b) {
  return (Date.parse(b.timestamp) - Date.parse(a.timestamp)) / 60000;
}

export function analyzeTrack(points, options = {}) {
  const rules = { ...RULES, ...options };
  const events = [];

  if (!Array.isArray(points) || points.length < 2) {
    return events;
  }

  // Analyze consecutive position pairs for gaps and unusual movement.
  for (let i = 0; i < points.length - 1; i += 1) {
    const from = points[i];
    const to = points[i + 1];
    const minutes = elapsedMinutes(from, to);

    if (minutes <= 0) {
      continue;
    }

    const distance = distanceBetween(from, to);
    const speed = distance / (minutes / 60);

    if (minutes > rules.dataGapMinutes) {
      events.push({
        type: "gap",
        startIndex: i,
        endIndex: i + 1,
        durationMinutes: minutes,
      });
    }

    if (speed > rules.unusualSpeedKmh) {
      events.push({
        type: "unusual",
        startIndex: i,
        endIndex: i + 1,
        distanceKm: distance,
        speedKmh: speed,
      });
    }
  }

  // Find consecutive groups that satisfy the stop radius and duration.
  let start = 0;

  while (start < points.length - 2) {
    let end = start + 1;

    while (
      end < points.length &&
      distanceBetween(points[start], points[end]) <= rules.stopRadiusKm
    ) {
      end += 1;
    }

    const lastIndex = end - 1;
    const duration = elapsedMinutes(points[start], points[lastIndex]);

    if (lastIndex - start >= 2 && duration >= rules.minimumStopMinutes) {
      events.push({
        type: "stop",
        startIndex: start,
        endIndex: lastIndex,
        durationMinutes: duration,
      });

      start = end;
    } else {
      start += 1;
    }
  }

  return events.sort(
    (a, b) =>
      a.startIndex - b.startIndex ||
      a.endIndex - b.endIndex ||
      a.type.localeCompare(b.type),
  );
}

function formatTime(timestamp) {
  return new Date(timestamp).toISOString().slice(11, 16) + " UTC";
}

function formatDuration(minutes) {
  const wholeMinutes = Math.round(minutes);
  const hours = Math.floor(wholeMinutes / 60);
  const remainder = wholeMinutes % 60;

  if (hours === 0) {
    return `${remainder} min`;
  }

  return remainder === 0 ? `${hours} hr` : `${hours} hr ${remainder} min`;
}

function eventLabel(type) {
  if (type === "stop") return "Stop";
  if (type === "gap") return "Data gap";
  return "Unusual movement";
}

function eventDescription(event) {
  if (event.type === "stop") {
    return `Stationary for ${formatDuration(event.durationMinutes)}`;
  }

  if (event.type === "gap") {
    return `No recorded position for ${formatDuration(event.durationMinutes)}`;
  }

  return `Movement speed ${event.speedKmh.toFixed(1)} km/h`;
}

function projectPoint(point) {
  return {
    x: 35 + (point.x / 6) * 530,
    y: 175 - ((point.y + 0.1) / 0.7) * 135,
  };
}

export function App() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  const events = useMemo(() => analyzeTrack(TRACK), []);
  const currentPosition = TRACK[currentIndex];
  const previousPosition = currentIndex > 0 ? TRACK[currentIndex - 1] : null;

  const currentSpeed = previousPosition
    ? distanceBetween(previousPosition, currentPosition) /
      (elapsedMinutes(previousPosition, currentPosition) / 60)
    : null;

  const activeEvents = events.filter((event) => {
    if (event.type === "stop") {
      return currentIndex >= event.startIndex && currentIndex <= event.endIndex;
    }

    return currentIndex === event.startIndex || currentIndex === event.endIndex;
  });
  useEffect(() => {
    if (!isPlaying) {
      return undefined;
    }

    if (currentIndex >= TRACK.length - 1) {
      setIsPlaying(false);
      return undefined;
    }

    const timer = window.setInterval(() => {
      setCurrentIndex((index) => Math.min(index + 1, TRACK.length - 1));
    }, RULES.playbackIntervalMs);

    return () => window.clearInterval(timer);
  }, [isPlaying, currentIndex]);

  function seek(index) {
    setIsPlaying(false);
    setCurrentIndex(Math.max(0, Math.min(TRACK.length - 1, index)));
  }

  function togglePlayback() {
    if (isPlaying) {
      setIsPlaying(false);
      return;
    }

    if (currentIndex === TRACK.length - 1) {
      setCurrentIndex(0);
    }

    setIsPlaying(true);
  }

  function eventTime(event) {
    const first = TRACK[event.startIndex];
    const last = TRACK[event.endIndex];

    return `${formatTime(first.timestamp)} – ${formatTime(last.timestamp)}`;
  }

  const projectedPoints = TRACK.map(projectPoint);
  const routePoints = projectedPoints
    .map((point) => `${point.x},${point.y}`)
    .join(" ");

  const selectedPoint = projectedPoints[currentIndex];

  return (
    <main style={styles.page}>
      <header style={styles.header}>
        <div>
          <p style={styles.eyebrow}>FLEET INTELLIGENCE</p>
          <h1 style={styles.title}>Asset Location History Viewer</h1>
          <p style={styles.subtitle}>
            Replay recorded positions and inspect movement events.
          </p>
        </div>
        <span style={styles.assetBadge}>ASSET · VH-204</span>
      </header>

      <section style={styles.mapPanel} aria-label="Asset route">
        <div style={styles.panelHeading}>
          <div>
            <h2 style={styles.heading}>Recorded route</h2>
            <p style={styles.muted}>{TRACK.length} timestamped positions</p>
          </div>
          <span style={styles.mapLegend}>
            <span style={styles.routeDot} />
            Recorded route
          </span>
        </div>

        <svg
          role="img"
          aria-label="Asset route map showing recorded positions"
          viewBox="0 0 600 220"
          style={styles.map}
        >
          <defs>
            <pattern
              id="route-grid"
              width="40"
              height="40"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 40 0 L 0 0 0 40"
                fill="none"
                stroke="#e2e9e6"
                strokeWidth="1"
              />
            </pattern>
          </defs>

          <rect width="600" height="220" fill="url(#route-grid)" />

          <polyline
            points={routePoints}
            fill="none"
            stroke="#527c9e"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {projectedPoints.map((point, index) => (
            <circle
              key={TRACK[index].id}
              cx={point.x}
              cy={point.y}
              r={index === currentIndex ? 8 : 4}
              fill={index === currentIndex ? "#e28b45" : "#527c9e"}
              stroke="#fff"
              strokeWidth="2"
            />
          ))}

          <circle
            cx={selectedPoint.x}
            cy={selectedPoint.y}
            r="13"
            fill="none"
            stroke="#e28b45"
            strokeWidth="2"
            opacity="0.55"
          />
        </svg>

        <div style={styles.mapFooter}>
          <span>Dispatch origin: (0.0, 0.0) km</span>
          <span>Selected: {currentPosition.id}</span>
        </div>
      </section>

      <section style={styles.replayPanel} aria-label="Replay controls">
        <div style={styles.panelHeading}>
          <h2 style={styles.heading}>Replay timeline</h2>
          <span style={styles.positionCount}>
            Position {currentIndex + 1} of {TRACK.length}
          </span>
        </div>

        <label style={styles.timelineLabel} htmlFor="replay-position">
          Select recorded position
        </label>
        <input
          id="replay-position"
          aria-label="Replay position"
          type="range"
          min="0"
          max={TRACK.length - 1}
          step="1"
          value={currentIndex}
          onChange={(event) => seek(Number(event.target.value))}
          style={styles.range}
        />

        <div style={styles.timelineEnds}>
          <span>{formatTime(TRACK[0].timestamp)}</span>
          <span>{formatTime(TRACK[TRACK.length - 1].timestamp)}</span>
        </div>

        <div style={styles.replayActions}>
          <button
            type="button"
            onClick={() => seek(currentIndex - 1)}
            disabled={currentIndex === 0}
            style={styles.secondaryButton}
          >
            Previous position
          </button>

          <button
            type="button"
            onClick={togglePlayback}
            style={styles.primaryButton}
          >
            {isPlaying ? "Pause replay" : "Play replay"}
          </button>

          <button
            type="button"
            onClick={() => seek(currentIndex + 1)}
            disabled={currentIndex === TRACK.length - 1}
            style={styles.secondaryButton}
          >
            Next position
          </button>
        </div>
      </section>

      <section style={styles.detailsGrid}>
        <article style={styles.panel}>
          <h2 style={styles.heading}>Current position</h2>

          <div style={styles.currentTime}>
            {formatTime(currentPosition.timestamp)}
          </div>

          <dl style={styles.positionDetails}>
            <div>
              <dt>Position ID</dt>
              <dd>{currentPosition.id}</dd>
            </div>
            <div>
              <dt>East / west</dt>
              <dd>{currentPosition.x.toFixed(2)} km</dd>
            </div>
            <div>
              <dt>North / south</dt>
              <dd>{currentPosition.y.toFixed(2)} km</dd>
            </div>
            <div>
              <dt>Speed from previous</dt>
              <dd>
                {currentSpeed === null
                  ? "—"
                  : `${currentSpeed.toFixed(1)} km/h`}
              </dd>
            </div>
          </dl>

          <div style={styles.activeEvents}>
            <strong>Events at selected position</strong>
            {activeEvents.length === 0 ? (
              <p style={styles.muted}>No detected events.</p>
            ) : (
              activeEvents.map((event) => (
                <span
                  key={`${event.type}-${event.startIndex}`}
                  style={styles.eventPill}
                >
                  {eventLabel(event.type)}
                </span>
              ))
            )}
          </div>
        </article>

        <article style={styles.panel}>
          <div style={styles.panelHeading}>
            <h2 style={styles.heading}>Detected events</h2>
            <span style={styles.eventCount}>{events.length} found</span>
          </div>

          {events.length === 0 ? (
            <p style={styles.muted}>No movement events detected.</p>
          ) : (
            <ul style={styles.eventList}>
              {events.map((event) => (
                <li key={`${event.type}-${event.startIndex}`}>
                  <button
                    type="button"
                    onClick={() => seek(event.startIndex)}
                    style={styles.eventButton}
                  >
                    <span
                      style={{
                        ...styles.eventIndicator,
                        ...(event.type === "stop"
                          ? styles.stopIndicator
                          : event.type === "gap"
                            ? styles.gapIndicator
                            : styles.unusualIndicator),
                      }}
                    />
                    <span style={styles.eventText}>
                      <strong>{eventLabel(event.type)}</strong>
                      <span>{eventDescription(event)}</span>
                      <small>{eventTime(event)}</small>
                    </span>
                    <span style={styles.jumpLabel}>View</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </article>
      </section>
    </main>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    padding: "30px",
    background: "#f3f6f8",
    color: "#1d2c3a",
    fontFamily: "Inter, system-ui, sans-serif",
    boxSizing: "border-box",
  },
  header: {
    maxWidth: "1000px",
    margin: "0 auto 22px",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "16px",
  },
  eyebrow: {
    margin: "0 0 7px",
    color: "#6b8497",
    fontSize: "10px",
    fontWeight: 700,
    letterSpacing: "1.5px",
  },
  title: {
    margin: 0,
    fontSize: "clamp(24px, 4vw, 32px)",
    letterSpacing: "-0.8px",
  },
  subtitle: {
    margin: "8px 0 0",
    color: "#718092",
    fontSize: "13px",
  },
  assetBadge: {
    padding: "9px 12px",
    borderRadius: "8px",
    background: "#e5edf3",
    color: "#45647d",
    fontSize: "11px",
    fontWeight: 700,
    whiteSpace: "nowrap",
  },
  mapPanel: {
    maxWidth: "1000px",
    margin: "0 auto 16px",
    padding: "18px",
    background: "#fff",
    border: "1px solid #e1e8ed",
    borderRadius: "12px",
  },
  panel: {
    minWidth: 0,
    padding: "18px",
    background: "#fff",
    border: "1px solid #e1e8ed",
    borderRadius: "12px",
  },
  panelHeading: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "12px",
  },
  heading: {
    margin: 0,
    fontSize: "15px",
    fontWeight: 700,
  },
  muted: {
    margin: "5px 0 0",
    color: "#7b8998",
    fontSize: "11px",
  },
  mapLegend: {
    display: "flex",
    alignItems: "center",
    gap: "6px",
    color: "#738394",
    fontSize: "10px",
  },
  routeDot: {
    width: "8px",
    height: "8px",
    borderRadius: "50%",
    background: "#527c9e",
  },
  map: {
    display: "block",
    width: "100%",
    height: "220px",
    marginTop: "12px",
    borderRadius: "8px",
    background: "#f8faf9",
  },
  mapFooter: {
    display: "flex",
    justifyContent: "space-between",
    gap: "12px",
    marginTop: "9px",
    color: "#7b8998",
    fontSize: "10px",
  },
  replayPanel: {
    maxWidth: "1000px",
    margin: "0 auto 16px",
    padding: "18px",
    background: "#fff",
    border: "1px solid #e1e8ed",
    borderRadius: "12px",
  },
  positionCount: {
    color: "#607b91",
    fontSize: "11px",
    fontWeight: 700,
  },
  timelineLabel: {
    display: "block",
    margin: "18px 0 8px",
    color: "#637589",
    fontSize: "11px",
    fontWeight: 600,
  },
  range: {
    width: "100%",
    accentColor: "#527c9e",
    cursor: "pointer",
  },
  timelineEnds: {
    display: "flex",
    justifyContent: "space-between",
    color: "#7b8998",
    fontSize: "10px",
  },
  replayActions: {
    display: "flex",
    justifyContent: "center",
    flexWrap: "wrap",
    gap: "10px",
    marginTop: "18px",
  },
  primaryButton: {
    padding: "10px 18px",
    border: 0,
    borderRadius: "8px",
    background: "#315e7d",
    color: "#fff",
    fontWeight: 700,
    cursor: "pointer",
  },
  secondaryButton: {
    padding: "10px 14px",
    border: "1px solid #d9e2e9",
    borderRadius: "8px",
    background: "#fff",
    color: "#425b70",
    fontSize: "11px",
    cursor: "pointer",
  },
  detailsGrid: {
    maxWidth: "1000px",
    margin: "0 auto",
    display: "grid",
    gridTemplateColumns: "minmax(0, 0.9fr) minmax(0, 1.1fr)",
    gap: "16px",
    alignItems: "start",
  },
  currentTime: {
    marginTop: "16px",
    color: "#315e7d",
    fontSize: "23px",
    fontWeight: 700,
  },
  positionDetails: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: "14px",
    margin: "18px 0",
  },
  activeEvents: {
    paddingTop: "14px",
    borderTop: "1px solid #edf0f3",
    fontSize: "11px",
  },
  eventPill: {
    display: "inline-block",
    margin: "8px 6px 0 0",
    padding: "5px 8px",
    borderRadius: "20px",
    background: "#fff1e5",
    color: "#a65b25",
    fontSize: "10px",
    fontWeight: 700,
  },
  eventCount: {
    color: "#738394",
    fontSize: "10px",
  },
  eventList: {
    display: "grid",
    gap: "8px",
    padding: 0,
    margin: "14px 0 0",
    listStyle: "none",
  },
  eventButton: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    width: "100%",
    padding: "10px",
    border: "1px solid #edf0f3",
    borderRadius: "8px",
    background: "#fff",
    textAlign: "left",
    cursor: "pointer",
  },
  eventIndicator: {
    flex: "0 0 9px",
    width: "9px",
    height: "9px",
    borderRadius: "50%",
  },
  stopIndicator: {
    background: "#d9954b",
  },
  gapIndicator: {
    background: "#7c8ca4",
  },
  unusualIndicator: {
    background: "#c75e58",
  },
  eventText: {
    display: "grid",
    flex: 1,
    gap: "3px",
    color: "#34495c",
    fontSize: "11px",
  },
  jumpLabel: {
    color: "#527c9e",
    fontSize: "10px",
    fontWeight: 700,
  },
};
