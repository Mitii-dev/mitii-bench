import React, { useMemo, useState } from "react";

const DEPARTURE_MINUTES = 8 * 60;

const ITINERARIES = [
  {
    id: "blue-express",
    name: "Blue Express",
    legs: [
      {
        type: "transit",
        mode: "Bus",
        serviceId: "B12",
        durationMinutes: 14,
      },
      {
        type: "walk",
        durationMinutes: 5,
        distanceKm: 0.3,
      },
      {
        type: "transit",
        mode: "Metro",
        serviceId: "M1",
        durationMinutes: 20,
      },
    ],
  },
  {
    id: "direct-bus",
    name: "Direct Bus",
    legs: [
      {
        type: "transit",
        mode: "Bus",
        serviceId: "X5",
        durationMinutes: 52,
      },
      {
        type: "walk",
        durationMinutes: 2,
        distanceKm: 0.1,
      },
    ],
  },
  {
    id: "metro-link",
    name: "Metro Link",
    legs: [
      {
        type: "transit",
        mode: "Metro",
        serviceId: "M2",
        durationMinutes: 18,
      },
      {
        type: "walk",
        durationMinutes: 8,
        distanceKm: 0.45,
      },
      {
        type: "transit",
        mode: "Metro",
        serviceId: "M1",
        durationMinutes: 20,
      },
    ],
  },
  {
    id: "cross-town-local",
    name: "Cross-town Local",
    legs: [
      {
        type: "transit",
        mode: "Bus",
        serviceId: "C4",
        durationMinutes: 20,
      },
      {
        type: "walk",
        durationMinutes: 3,
        distanceKm: 0.15,
      },
      {
        type: "transit",
        mode: "Bus",
        serviceId: "C7",
        durationMinutes: 28,
      },
    ],
  },
];

const PRIORITIES = {
  arrival: {
    label: "Earliest arrival",
    metrics: ["arrivalMinutes", "transfers", "walkingDistanceKm"],
  },
  transfers: {
    label: "Fewest transfers",
    metrics: ["transfers", "arrivalMinutes", "walkingDistanceKm"],
  },
  walking: {
    label: "Least walking",
    metrics: ["walkingDistanceKm", "arrivalMinutes", "transfers"],
  },
};

const styles = {
  page: {
    minHeight: "100vh",
    padding: "32px 16px",
    background: "#101827",
    color: "#e5e7eb",
    fontFamily: "Arial, sans-serif",
  },
  container: {
    maxWidth: "1000px",
    margin: "0 auto",
  },
  panel: {
    padding: "22px",
    marginBottom: "18px",
    background: "#1f2937",
    border: "1px solid #374151",
    borderRadius: "12px",
  },
  heading: {
    marginTop: 0,
    color: "#f9fafb",
  },
  muted: {
    color: "#9ca3af",
    fontSize: "13px",
  },
  label: {
    display: "block",
    marginBottom: "7px",
    color: "#9ca3af",
    fontSize: "13px",
  },
  select: {
    width: "100%",
    maxWidth: "320px",
    padding: "11px",
    border: "1px solid #4b5563",
    borderRadius: "7px",
    background: "#111827",
    color: "#f9fafb",
  },
  card: {
    padding: "18px",
    marginTop: "14px",
    background: "#111827",
    border: "1px solid #374151",
    borderRadius: "10px",
  },
  recommended: {
    border: "2px solid #22c55e",
  },
  metrics: {
    display: "flex",
    flexWrap: "wrap",
    gap: "12px",
    marginTop: "16px",
  },
  metric: {
    flex: "1 1 150px",
    padding: "12px",
    background: "#1f2937",
    borderRadius: "7px",
  },
  leg: {
    display: "flex",
    justifyContent: "space-between",
    gap: "12px",
    flexWrap: "wrap",
    padding: "10px 0",
    borderBottom: "1px solid #374151",
    fontSize: "13px",
  },
  badge: {
    display: "inline-block",
    padding: "5px 9px",
    borderRadius: "20px",
    background: "#14532d",
    color: "#bbf7d0",
    fontSize: "12px",
    fontWeight: 600,
  },
};

function calculateMetrics(itinerary, departureMinutes) {
  const transitLegs = itinerary.legs.filter((leg) => leg.type === "transit");

  let transfers = 0;

  for (let index = 1; index < transitLegs.length; index += 1) {
    if (transitLegs[index].serviceId !== transitLegs[index - 1].serviceId) {
      transfers += 1;
    }
  }

  const walkingDistanceKm = itinerary.legs.reduce(
    (total, leg) => total + (leg.type === "walk" ? leg.distanceKm : 0),
    0,
  );

  const totalDurationMinutes = itinerary.legs.reduce(
    (total, leg) => total + leg.durationMinutes,
    0,
  );

  return {
    ...itinerary,
    transfers,
    walkingDistanceKm: Number(walkingDistanceKm.toFixed(2)),
    totalDurationMinutes,
    arrivalMinutes: departureMinutes + totalDurationMinutes,
  };
}

function sortItineraries(itineraries, priority) {
  const metricOrder =
    PRIORITIES[priority]?.metrics ?? PRIORITIES.arrival.metrics;

  return [...itineraries].sort((first, second) => {
    for (const metric of metricOrder) {
      const difference = first[metric] - second[metric];

      if (difference !== 0) {
        return difference;
      }
    }

    return first.id.localeCompare(second.id);
  });
}

function formatTime(totalMinutes) {
  const minutesInDay = 24 * 60;
  const normalized =
    ((totalMinutes % minutesInDay) + minutesInDay) % minutesInDay;

  const hours = Math.floor(normalized / 60);
  const minutes = normalized % 60;

  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(
    2,
    "0",
  )}`;
}

function formatDistance(distance) {
  return `${distance.toFixed(2)} km`;
}

function getLegDescription(leg) {
  if (leg.type === "walk") {
    return "Walking";
  }

  return `${leg.mode} · ${leg.serviceId}`;
}

export function App() {
  const [priority, setPriority] = useState("arrival");

  const sortedItineraries = useMemo(() => {
    const calculated = ITINERARIES.map((itinerary) =>
      calculateMetrics(itinerary, DEPARTURE_MINUTES),
    );

    return sortItineraries(calculated, priority);
  }, [priority]);

  const recommendedId = sortedItineraries[0]?.id;

  return (
    <main style={styles.page} data-testid="transit-comparator">
      <div style={styles.container}>
        <header style={styles.panel}>
          <h1 style={styles.heading}>Public Transit Itinerary Builder</h1>
          <p style={styles.muted}>
            Compare sample journeys by arrival time, transfers, and walking
            distance.
          </p>

          <div>
            <span style={styles.label}>Departure time</span>
            <strong data-testid="departure-time">08:00</strong>
          </div>
        </header>

        <section style={styles.panel}>
          <h2 style={styles.heading}>Comparison Preferences</h2>

          <label htmlFor="comparison-priority" style={styles.label}>
            Rank itineraries by
          </label>

          <select
            id="comparison-priority"
            value={priority}
            style={styles.select}
            data-testid="comparison-priority"
            onChange={(event) => setPriority(event.target.value)}
          >
            {Object.entries(PRIORITIES).map(([value, option]) => (
              <option key={value} value={value}>
                {option.label}
              </option>
            ))}
          </select>

          <p style={styles.muted}>
            The first itinerary is the highest-ranked option. Ties are resolved
            using the remaining comparison metrics.
          </p>
        </section>

        <section style={styles.panel}>
          <h2 style={styles.heading}>Available Itineraries</h2>

          <div data-testid="itinerary-list">
            {sortedItineraries.map((itinerary, index) => {
              const isRecommended = itinerary.id === recommendedId;

              return (
                <article
                  key={itinerary.id}
                  style={{
                    ...styles.card,
                    ...(isRecommended ? styles.recommended : {}),
                  }}
                  data-testid="itinerary-card"
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: "10px",
                    }}
                  >
                    <div>
                      <h3
                        style={{ margin: "0 0 6px" }}
                        data-testid="itinerary-name"
                      >
                        {index + 1}. {itinerary.name}
                      </h3>
                      <span style={styles.muted}>Departure 08:00</span>
                    </div>

                    {isRecommended && (
                      <span
                        style={styles.badge}
                        data-testid="recommended-itinerary"
                      >
                        Recommended
                      </span>
                    )}
                  </div>

                  <div style={styles.metrics}>
                    <div style={styles.metric}>
                      <span style={styles.label}>Arrival time</span>
                      <strong data-testid="arrival-time">
                        {formatTime(itinerary.arrivalMinutes)}
                      </strong>
                    </div>

                    <div style={styles.metric}>
                      <span style={styles.label}>Transfers</span>
                      <strong data-testid="transfer-count">
                        {itinerary.transfers}
                      </strong>
                    </div>

                    <div style={styles.metric}>
                      <span style={styles.label}>Walking distance</span>
                      <strong data-testid="walking-distance">
                        {formatDistance(itinerary.walkingDistanceKm)}
                      </strong>
                    </div>
                  </div>

                  <div style={{ marginTop: "18px" }}>
                    <strong style={{ fontSize: "14px" }}>
                      Journey breakdown
                    </strong>

                    <div data-testid="itinerary-legs">
                      {itinerary.legs.map((leg, legIndex) => (
                        <div
                          key={`${itinerary.id}-${legIndex}`}
                          style={styles.leg}
                        >
                          <span>{getLegDescription(leg)}</span>
                          <span>
                            {leg.durationMinutes} min
                            {leg.type === "walk"
                              ? ` · ${formatDistance(leg.distanceKm)}`
                              : ""}
                          </span>
                        </div>
                      ))}
                    </div>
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
