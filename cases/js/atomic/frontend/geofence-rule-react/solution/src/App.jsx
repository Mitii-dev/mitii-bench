import React, { useState } from "react";

const styles = {
  page: {
    minHeight: "100vh",
    padding: "32px 20px",
    background: "#f4f6fa",
    color: "#172033",
    fontFamily: "Inter, system-ui, sans-serif",
  },
  container: {
    maxWidth: "1050px",
    margin: "0 auto",
  },
  panel: {
    background: "#ffffff",
    border: "1px solid #e2e7ef",
    borderRadius: "12px",
    padding: "22px",
    marginBottom: "18px",
  },
  heading: {
    margin: "0 0 8px",
    fontSize: "25px",
  },
  subtitle: {
    margin: "0 0 22px",
    color: "#647084",
    fontSize: "14px",
  },
  sectionTitle: {
    margin: "0 0 16px",
    fontSize: "17px",
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
    gap: "14px",
  },
  field: {
    display: "flex",
    flexDirection: "column",
    gap: "6px",
    marginBottom: "14px",
  },
  label: {
    fontSize: "13px",
    fontWeight: 600,
    color: "#39465c",
  },
  input: {
    width: "100%",
    boxSizing: "border-box",
    padding: "10px 12px",
    border: "1px solid #cbd3df",
    borderRadius: "7px",
    fontSize: "14px",
    background: "#fff",
    color: "#172033",
  },
  textarea: {
    width: "100%",
    boxSizing: "border-box",
    minHeight: "110px",
    resize: "vertical",
    padding: "10px 12px",
    border: "1px solid #cbd3df",
    borderRadius: "7px",
    fontSize: "14px",
    fontFamily: "monospace",
    lineHeight: 1.6,
  },
  button: {
    border: 0,
    borderRadius: "7px",
    padding: "10px 16px",
    background: "#2458c6",
    color: "#fff",
    fontSize: "14px",
    fontWeight: 600,
    cursor: "pointer",
  },
  secondaryButton: {
    border: "1px solid #cbd3df",
    borderRadius: "7px",
    padding: "9px 14px",
    background: "#fff",
    color: "#26344a",
    fontSize: "13px",
    fontWeight: 600,
    cursor: "pointer",
  },
  item: {
    border: "1px solid #e2e7ef",
    borderRadius: "9px",
    padding: "14px",
    marginBottom: "10px",
  },
  muted: {
    color: "#68758a",
    fontSize: "13px",
  },
  error: {
    padding: "10px 12px",
    marginBottom: "14px",
    borderRadius: "7px",
    background: "#fff0f0",
    color: "#b42318",
    fontSize: "13px",
  },
  event: {
    display: "grid",
    gridTemplateColumns: "80px 1fr",
    gap: "10px",
    padding: "12px 0",
    borderBottom: "1px solid #edf0f5",
    fontSize: "13px",
  },
};

function parseCoordinatePair(value) {
  const parts = value.split(",").map((part) => part.trim());

  if (parts.length !== 2 || parts.some((part) => part === "")) {
    return null;
  }

  const latitude = Number(parts[0]);
  const longitude = Number(parts[1]);

  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180
  ) {
    return null;
  }

  return { latitude, longitude };
}

function parseCoordinateLines(value) {
  const lines = value
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length === 0) {
    throw new Error("Enter at least one sample coordinate.");
  }

  const coordinates = lines.map(parseCoordinatePair);

  if (coordinates.some((coordinate) => coordinate === null)) {
    throw new Error(
      "Every sample must be a valid latitude,longitude pair.",
    );
  }

  return coordinates;
}

function haversineDistanceMeters(pointA, pointB) {
  const earthRadius = 6371000;
  const toRadians = (degrees) => (degrees * Math.PI) / 180;

  const latitudeDifference = toRadians(
    pointB.latitude - pointA.latitude,
  );
  const longitudeDifference = toRadians(
    pointB.longitude - pointA.longitude,
  );

  const latitudeA = toRadians(pointA.latitude);
  const latitudeB = toRadians(pointB.latitude);

  const value =
    Math.sin(latitudeDifference / 2) ** 2 +
    Math.cos(latitudeA) *
      Math.cos(latitudeB) *
      Math.sin(longitudeDifference / 2) ** 2;

  const boundedValue = Math.min(1, Math.max(0, value));

  return (
    2 *
    earthRadius *
    Math.atan2(
      Math.sqrt(boundedValue),
      Math.sqrt(1 - boundedValue),
    )
  );
}

function isPointOnSegment(point, start, end) {
  const cross =
    (point.longitude - start.longitude) *
      (end.latitude - start.latitude) -
    (point.latitude - start.latitude) *
      (end.longitude - start.longitude);

  if (Math.abs(cross) > 1e-10) {
    return false;
  }

  const dot =
    (point.longitude - start.longitude) *
      (end.longitude - start.longitude) +
    (point.latitude - start.latitude) *
      (end.latitude - start.latitude);

  if (dot < 0) {
    return false;
  }

  const squaredLength =
    (end.longitude - start.longitude) ** 2 +
    (end.latitude - start.latitude) ** 2;

  return dot <= squaredLength;
}

function isPointInPolygon(point, vertices) {
  let inside = false;

  for (
    let current = 0, previous = vertices.length - 1;
    current < vertices.length;
    previous = current++
  ) {
    const a = vertices[previous];
    const b = vertices[current];

    if (isPointOnSegment(point, a, b)) {
      return true;
    }

    const intersects =
      b.latitude > point.latitude !==
        a.latitude > point.latitude &&
      point.longitude <
        ((a.longitude - b.longitude) *
          (point.latitude - b.latitude)) /
          (a.latitude - b.latitude) +
          b.longitude;

    if (intersects) {
      inside = !inside;
    }
  }

  return inside;
}

function isInsideGeofence(point, geofence) {
  if (geofence.shape === "circle") {
    return (
      haversineDistanceMeters(point, geofence.center) <=
      geofence.radius
    );
  }

  return isPointInPolygon(point, geofence.vertices);
}

function parsePolygon(value) {
  const lines = value
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length < 3) {
    throw new Error("A polygon requires at least three vertices.");
  }

  const vertices = lines.map(parseCoordinatePair);

  if (vertices.some((vertex) => vertex === null)) {
    throw new Error(
      "Every polygon vertex must be a valid latitude,longitude pair.",
    );
  }

  return vertices;
}

function App() {
  const [name, setName] = useState("");
  const [shape, setShape] = useState("circle");
  const [circleLatitude, setCircleLatitude] = useState("37.7749");
  const [circleLongitude, setCircleLongitude] = useState("-122.4194");
  const [circleRadius, setCircleRadius] = useState("500");
  const [polygonCoordinates, setPolygonCoordinates] = useState(
    "37.7750,-122.4200\n37.7750,-122.4180\n37.7730,-122.4180\n37.7730,-122.4200",
  );

  const [geofences, setGeofences] = useState([]);
  const [sampleCoordinates, setSampleCoordinates] = useState("");
  const [states, setStates] = useState({});
  const [events, setEvents] = useState([]);
  const [error, setError] = useState("");

  function addGeofence(event) {
    event.preventDefault();
    setError("");

    const trimmedName = name.trim();

    if (!trimmedName) {
      setError("Enter a geofence name.");
      return;
    }

    if (
      geofences.some(
        (geofence) =>
          geofence.name.toLowerCase() === trimmedName.toLowerCase(),
      )
    ) {
      setError("A geofence with this name already exists.");
      return;
    }

    let geofence;

    if (shape === "circle") {
      const center = parseCoordinatePair(
        `${circleLatitude},${circleLongitude}`,
      );
      const radius = Number(circleRadius);

      if (!center) {
        setError("Enter valid circle center coordinates.");
        return;
      }

      if (!Number.isFinite(radius) || radius <= 0) {
        setError("Circle radius must be greater than zero.");
        return;
      }

      geofence = {
        id: `geofence-${Date.now()}-${geofences.length}`,
        name: trimmedName,
        shape: "circle",
        center,
        radius,
      };
    } else {
      try {
        geofence = {
          id: `geofence-${Date.now()}-${geofences.length}`,
          name: trimmedName,
          shape: "polygon",
          vertices: parsePolygon(polygonCoordinates),
        };
      } catch (validationError) {
        setError(validationError.message);
        return;
      }
    }

    setGeofences((current) => [...current, geofence]);
    setStates((current) => ({
      ...current,
      [geofence.id]: false,
    }));
    setName("");
  }

  function evaluateSamples(event) {
    event.preventDefault();
    setError("");

    if (geofences.length === 0) {
      setError("Add at least one geofence before evaluating coordinates.");
      return;
    }

    let samples;

    try {
      samples = parseCoordinateLines(sampleCoordinates);
    } catch (validationError) {
      setError(validationError.message);
      return;
    }

    // Calculate the entire batch before committing state or events.
    const nextStates = { ...states };
    const newEvents = [];

    samples.forEach((sample, sampleIndex) => {
      geofences.forEach((geofence) => {
        const wasInside = Boolean(nextStates[geofence.id]);
        const isInside = isInsideGeofence(sample, geofence);

        if (wasInside !== isInside) {
          newEvents.push({
            id: `${Date.now()}-${sampleIndex}-${geofence.id}`,
            type: isInside ? "ENTER" : "EXIT",
            geofenceName: geofence.name,
            latitude: sample.latitude,
            longitude: sample.longitude,
            sampleNumber: sampleIndex + 1,
          });
        }

        nextStates[geofence.id] = isInside;
      });
    });

    setStates(nextStates);
    setEvents((current) => [...current, ...newEvents]);
  }

  return (
    <main style={styles.page}>
      <div style={styles.container} data-testid="geofence-builder">
        <header>
          <h1 style={styles.heading}>Geofence Rule Builder</h1>
          <p style={styles.subtitle}>
            Define geographic boundaries and evaluate coordinate events.
          </p>
        </header>

        {error && (
          <div role="alert" style={styles.error} data-testid="error-message">
            {error}
          </div>
        )}

        <section style={styles.panel}>
          <h2 style={styles.sectionTitle}>Create geofence</h2>

          <form onSubmit={addGeofence}>
            <div style={styles.grid}>
              <label style={styles.field}>
                <span style={styles.label}>Geofence name</span>
                <input
                  style={styles.input}
                  data-testid="geofence-name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="e.g. Warehouse Zone"
                />
              </label>

              <label style={styles.field}>
                <span style={styles.label}>Geofence shape</span>
                <select
                  style={styles.input}
                  data-testid="geofence-shape"
                  value={shape}
                  onChange={(event) => setShape(event.target.value)}
                >
                  <option value="circle">Circle</option>
                  <option value="polygon">Polygon</option>
                </select>
              </label>
            </div>

            {shape === "circle" ? (
              <div style={styles.grid}>
                <label style={styles.field}>
                  <span style={styles.label}>Center latitude</span>
                  <input
                    style={styles.input}
                    data-testid="circle-latitude"
                    type="number"
                    step="any"
                    value={circleLatitude}
                    onChange={(event) =>
                      setCircleLatitude(event.target.value)
                    }
                  />
                </label>

                <label style={styles.field}>
                  <span style={styles.label}>Center longitude</span>
                  <input
                    style={styles.input}
                    data-testid="circle-longitude"
                    type="number"
                    step="any"
                    value={circleLongitude}
                    onChange={(event) =>
                      setCircleLongitude(event.target.value)
                    }
                  />
                </label>

                <label style={styles.field}>
                  <span style={styles.label}>Radius (meters)</span>
                  <input
                    style={styles.input}
                    data-testid="circle-radius"
                    type="number"
                    min="0"
                    step="any"
                    value={circleRadius}
                    onChange={(event) =>
                      setCircleRadius(event.target.value)
                    }
                  />
                </label>
              </div>
            ) : (
              <label style={styles.field}>
                <span style={styles.label}>
                  Polygon vertices (one latitude,longitude pair per line)
                </span>
                <textarea
                  style={styles.textarea}
                  data-testid="polygon-coordinates"
                  value={polygonCoordinates}
                  onChange={(event) =>
                    setPolygonCoordinates(event.target.value)
                  }
                />
              </label>
            )}

            <button
              style={styles.button}
              type="submit"
              data-testid="add-geofence"
            >
              Add geofence
            </button>
          </form>
        </section>

        <section style={styles.panel}>
          <h2 style={styles.sectionTitle}>Configured geofences</h2>

          <div data-testid="geofence-list">
            {geofences.length === 0 ? (
              <p style={styles.muted}>No geofences configured yet.</p>
            ) : (
              geofences.map((geofence) => (
                <div
                  key={geofence.id}
                  style={styles.item}
                  data-testid="geofence-item"
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      gap: "12px",
                      flexWrap: "wrap",
                    }}
                  >
                    <strong>{geofence.name}</strong>
                    <span style={styles.muted}>
                      {geofence.shape === "circle"
                        ? `Circle · ${geofence.radius} m radius`
                        : `Polygon · ${geofence.vertices.length} vertices`}
                    </span>
                  </div>

                  <div style={{ marginTop: "8px" }}>
                    <span style={styles.muted}>Current state: </span>
                    <strong
                      data-testid="geofence-state"
                      style={{
                        color: states[geofence.id] ? "#16804a" : "#647084",
                      }}
                    >
                      {states[geofence.id] ? "INSIDE" : "OUTSIDE"}
                    </strong>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        <section style={styles.panel}>
          <h2 style={styles.sectionTitle}>Evaluate coordinate samples</h2>

          <form onSubmit={evaluateSamples}>
            <label style={styles.field}>
              <span style={styles.label}>
                Sample coordinates (one latitude,longitude pair per line)
              </span>
              <textarea
                style={styles.textarea}
                data-testid="sample-coordinates"
                value={sampleCoordinates}
                onChange={(event) =>
                  setSampleCoordinates(event.target.value)
                }
                placeholder={"37.7749,-122.4194\n37.7800,-122.4100"}
              />
            </label>

            <button
              style={styles.button}
              type="submit"
              data-testid="evaluate-samples"
            >
              Evaluate samples
            </button>
          </form>
        </section>

        <section style={styles.panel}>
          <h2 style={styles.sectionTitle}>Entry / exit event log</h2>

          <div data-testid="event-log">
            {events.length === 0 ? (
              <p style={styles.muted}>No entry or exit events recorded.</p>
            ) : (
              [...events].reverse().map((item) => (
                <div key={item.id} style={styles.event}>
                  <strong
                    style={{
                      color: item.type === "ENTER" ? "#16804a" : "#b54708",
                    }}
                  >
                    {item.type}
                  </strong>
                  <div>
                    <strong>{item.geofenceName}</strong>
                    <div style={styles.muted}>
                      Sample {item.sampleNumber}: {item.latitude},{" "}
                      {item.longitude}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </main>
  );
}

export { App };