import React, { useState } from "react";

const fixedStart = "Depot";

const DEPOT = {
  id: fixedStart,
  x: 0,
  y: 0,
};

const STOP_DATA = [
  {
    id: "A",
    x: 2,
    y: 1,
    demand: 3,
    serviceMinutes: 4,
    timeWindow: { start: 490, end: 515 },
  },
  {
    id: "B",
    x: 5,
    y: 2,
    demand: 4,
    serviceMinutes: 4,
    timeWindow: { start: 500, end: 530 },
  },
  {
    id: "C",
    x: 6,
    y: 6,
    demand: 2,
    serviceMinutes: 4,
    timeWindow: { start: 515, end: 550 },
  },
  {
    id: "D",
    x: 1,
    y: 5,
    demand: 5,
    serviceMinutes: 4,
    timeWindow: { start: 495, end: 525 },
  },
  {
    id: "E",
    x: 3,
    y: 4,
    demand: 3,
    serviceMinutes: 4,
    timeWindow: { start: 505, end: 535 },
  },
];

const styles = {
  page: {
    minHeight: "100vh",
    padding: "32px 16px",
    background: "#111827",
    color: "#e5e7eb",
    fontFamily: "Arial, sans-serif",
  },
  container: {
    maxWidth: "1000px",
    margin: "0 auto",
  },
  panel: {
    background: "#1f2937",
    border: "1px solid #374151",
    borderRadius: "12px",
    padding: "20px",
    marginBottom: "18px",
  },
  heading: {
    marginTop: 0,
    color: "#f9fafb",
  },
  muted: {
    color: "#9ca3af",
    fontSize: "13px",
  },
  row: {
    display: "flex",
    gap: "14px",
    flexWrap: "wrap",
    alignItems: "end",
  },
  field: {
    flex: "1 1 180px",
    maxWidth: "280px",
  },
  label: {
    display: "block",
    marginBottom: "7px",
    color: "#9ca3af",
    fontSize: "13px",
  },
  input: {
    width: "100%",
    boxSizing: "border-box",
    padding: "10px",
    borderRadius: "6px",
    border: "1px solid #4b5563",
    background: "#111827",
    color: "#f9fafb",
  },
  button: {
    padding: "11px 18px",
    border: 0,
    borderRadius: "6px",
    background: "#2563eb",
    color: "#fff",
    fontWeight: 600,
    cursor: "pointer",
  },
  stop: {
    padding: "14px",
    marginTop: "10px",
    border: "1px solid #374151",
    borderRadius: "8px",
    background: "#111827",
  },
  error: {
    color: "#fca5a5",
    background: "#451a1a",
    padding: "12px",
    borderRadius: "6px",
  },
  metric: {
    padding: "14px",
    flex: "1 1 150px",
    background: "#111827",
    border: "1px solid #374151",
    borderRadius: "8px",
  },
  routeStop: {
    padding: "13px",
    marginTop: "9px",
    borderLeft: "3px solid #60a5fa",
    background: "#111827",
    borderRadius: "5px",
  },
};

function manhattanDistance(first, second) {
  return Math.abs(first.x - second.x) + Math.abs(first.y - second.y);
}

function parseClock(value) {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value);

  if (!match) {
    return null;
  }

  return Number(match[1]) * 60 + Number(match[2]);
}

function formatClock(minutes) {
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;

  return `${String(hours).padStart(2, "0")}:${String(remainingMinutes).padStart(
    2,
    "0",
  )}`;
}

function solveRoute({ stops, capacity, departureMinutes, fixedStart }) {
  const totalDemand = stops.reduce((total, stop) => total + stop.demand, 0);

  if (totalDemand > capacity) {
    return {
      error: `Insufficient capacity. Required: ${totalDemand}, available: ${capacity}.`,
    };
  }

  const start = fixedStart === DEPOT.id ? DEPOT : null;

  if (!start) {
    return { error: "The fixed starting location is invalid." };
  }

  const orderedStops = [...stops].sort((a, b) => a.id.localeCompare(b.id));

  let bestDistance = Infinity;
  let bestRoute = null;

  function visit(current, remaining, currentTime, distance, route) {
    if (distance > bestDistance) {
      return;
    }

    if (remaining.length === 0) {
      if (distance < bestDistance) {
        bestDistance = distance;
        bestRoute = route;
      }

      return;
    }

    for (const stop of remaining) {
      const legDistance = manhattanDistance(current, stop);
      const travelMinutes = legDistance * 2;
      const arrivalMinutes = currentTime + travelMinutes;

      const serviceStartMinutes = Math.max(
        arrivalMinutes,
        stop.timeWindow.start,
      );

      if (serviceStartMinutes > stop.timeWindow.end) {
        continue;
      }

      const nextRoute = [
        ...route,
        {
          ...stop,
          arrivalMinutes,
          serviceStartMinutes,
          waitMinutes: serviceStartMinutes - arrivalMinutes,
          travelMinutes,
          legDistance,
        },
      ];

      const nextRemaining = remaining.filter(
        (candidate) => candidate.id !== stop.id,
      );

      visit(
        stop,
        nextRemaining,
        serviceStartMinutes + stop.serviceMinutes,
        distance + legDistance,
        nextRoute,
      );
    }
  }

  visit(start, orderedStops, departureMinutes, 0, []);

  if (!bestRoute) {
    return {
      error: "No feasible route satisfies all stop time windows.",
    };
  }

  return {
    route: bestRoute,
    distance: bestDistance,
    totalDemand,
    fixedStart,
    departureMinutes,
  };
}

export function App() {
  const [capacity, setCapacity] = useState("18");
  const [departureTime, setDepartureTime] = useState("08:00");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  const optimize = () => {
    const capacityValue = Number(capacity);
    const departureMinutes = parseClock(departureTime);

    if (!Number.isFinite(capacityValue) || capacityValue < 0) {
      setResult(null);
      setError("Enter a valid non-negative vehicle capacity.");
      return;
    }

    if (departureMinutes === null) {
      setResult(null);
      setError("Enter departure time in HH:MM format.");
      return;
    }

    const optimized = solveRoute({
      stops: STOP_DATA,
      capacity: capacityValue,
      departureMinutes,
      fixedStart,
    });

    if (optimized.error) {
      setResult(null);
      setError(optimized.error);
      return;
    }

    setError("");
    setResult(optimized);
  };

  const invalidateResult = () => {
    setResult(null);
    setError("");
  };

  return (
    <main style={styles.page} data-testid="route-optimizer">
      <div style={styles.container}>
        <header style={styles.panel}>
          <h1 style={styles.heading}>Multi-Stop Route Optimizer</h1>
          <p style={styles.muted}>
            Find the shortest feasible delivery route under capacity and
            time-window constraints.
          </p>

          <div style={styles.metric} data-testid="fixed-start">
            <span style={styles.muted}>Fixed starting location</span>
            <h2 style={{ marginBottom: 0 }}>{fixedStart}</h2>
          </div>
        </header>

        <section style={styles.panel}>
          <h2 style={styles.heading}>Delivery Stops</h2>

          <div data-testid="stop-list">
            {STOP_DATA.map((stop) => (
              <article
                key={stop.id}
                style={styles.stop}
                data-testid="stop-item"
              >
                <strong>Stop {stop.id}</strong>
                <p style={styles.muted}>
                  Coordinates: ({stop.x}, {stop.y}) · Demand: {stop.demand}{" "}
                  units · Service: {stop.serviceMinutes} min
                </p>
                <p style={styles.muted}>
                  Time window: {formatClock(stop.timeWindow.start)}–
                  {formatClock(stop.timeWindow.end)}
                </p>
              </article>
            ))}
          </div>
        </section>

        <section style={styles.panel}>
          <h2 style={styles.heading}>Route Constraints</h2>

          <div style={styles.row}>
            <div style={styles.field}>
              <label htmlFor="capacity-limit" style={styles.label}>
                Vehicle capacity (units)
              </label>
              <input
                id="capacity-limit"
                type="number"
                min="0"
                value={capacity}
                style={styles.input}
                data-testid="capacity-limit"
                onChange={(event) => {
                  setCapacity(event.target.value);
                  invalidateResult();
                }}
              />
            </div>

            <div style={styles.field}>
              <label htmlFor="departure-time" style={styles.label}>
                Departure time
              </label>
              <input
                id="departure-time"
                type="time"
                value={departureTime}
                style={styles.input}
                data-testid="departure-time"
                onChange={(event) => {
                  setDepartureTime(event.target.value);
                  invalidateResult();
                }}
              />
            </div>

            <button
              type="button"
              style={styles.button}
              data-testid="optimize-route"
              onClick={optimize}
            >
              Optimize Route
            </button>
          </div>
        </section>

        {error && (
          <section style={styles.panel}>
            <p role="alert" style={styles.error} data-testid="route-error">
              {error}
            </p>
          </section>
        )}

        {result && (
          <section style={styles.panel} data-testid="route-result">
            <h2 style={styles.heading}>Optimized Route</h2>

            <div style={styles.row}>
              <div style={styles.metric}>
                <span style={styles.muted}>Total distance</span>
                <h2 data-testid="route-distance">{result.distance} units</h2>
              </div>

              <div style={styles.metric}>
                <span style={styles.muted}>Capacity used</span>
                <h2 data-testid="capacity-used">
                  {result.totalDemand} / {capacity} units
                </h2>
              </div>
            </div>

            <h3>Visit sequence</h3>

            <div data-testid="route-stops">
              <div style={styles.routeStop}>
                <strong>Start: {result.fixedStart}</strong>
                <p style={styles.muted}>
                  Departure: {formatClock(result.departureMinutes)}
                </p>
              </div>

              {result.route.map((stop, index) => (
                <article
                  key={stop.id}
                  style={styles.routeStop}
                  data-testid="route-stop"
                >
                  <strong>
                    {index + 1}. Stop {stop.id}
                  </strong>
                  <p style={styles.muted}>
                    Arrival: {formatClock(stop.arrivalMinutes)}
                  </p>
                  <p style={styles.muted}>
                    Service starts: {formatClock(stop.serviceStartMinutes)}
                  </p>
                  <p style={styles.muted}>
                    Waiting: {stop.waitMinutes} minutes
                  </p>
                  <p style={styles.muted}>
                    Travel: {stop.travelMinutes} minutes · Demand: {stop.demand}{" "}
                    units
                  </p>
                </article>
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
