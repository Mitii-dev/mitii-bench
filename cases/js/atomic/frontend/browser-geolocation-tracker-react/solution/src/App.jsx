import { useEffect, useRef, useState } from "react";

const styles = {
  page: {
    minHeight: "100vh",
    padding: "40px 20px",
    boxSizing: "border-box",
    background: "#0f172a",
    color: "#e2e8f0",
    fontFamily: "Inter, system-ui, sans-serif",
  },
  panel: {
    maxWidth: "760px",
    margin: "0 auto",
    padding: "30px",
    border: "1px solid #334155",
    borderRadius: "16px",
    background: "#1e293b",
    boxShadow: "0 20px 50px rgba(0,0,0,.2)",
  },
  title: {
    margin: "0 0 8px",
    fontSize: "28px",
  },
  muted: {
    color: "#94a3b8",
    lineHeight: 1.6,
  },
  section: {
    borderTop: "1px solid #334155",
    marginTop: "24px",
    paddingTop: "22px",
  },
  status: {
    display: "inline-block",
    padding: "8px 12px",
    borderRadius: "999px",
    background: "#0f172a",
    color: "#7dd3fc",
    textTransform: "capitalize",
    fontWeight: 600,
  },
  consent: {
    display: "flex",
    alignItems: "flex-start",
    gap: "10px",
    marginTop: "20px",
    lineHeight: 1.5,
  },
  controls: {
    display: "flex",
    flexWrap: "wrap",
    gap: "10px",
    marginTop: "20px",
  },
  button: {
    border: 0,
    borderRadius: "8px",
    padding: "11px 16px",
    fontSize: "14px",
    fontWeight: 600,
    cursor: "pointer",
  },
  primary: {
    background: "#38bdf8",
    color: "#082f49",
  },
  secondary: {
    background: "#334155",
    color: "#f8fafc",
  },
  danger: {
    background: "#ef4444",
    color: "#fff",
  },
  disabled: {
    opacity: 0.45,
    cursor: "not-allowed",
  },
  metrics: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
    gap: "12px",
    marginTop: "20px",
  },
  metric: {
    padding: "16px",
    borderRadius: "10px",
    background: "#0f172a",
    minWidth: 0,
  },
  metricLabel: {
    color: "#94a3b8",
    fontSize: "13px",
    marginBottom: "8px",
  },
  metricValue: {
    fontSize: "18px",
    fontWeight: 700,
    overflowWrap: "anywhere",
  },
  error: {
    marginTop: "18px",
    padding: "12px 14px",
    borderRadius: "8px",
    background: "#451a1a",
    color: "#fecaca",
  },
  history: {
    display: "grid",
    gap: "10px",
    marginTop: "16px",
  },
  point: {
    padding: "14px",
    borderRadius: "8px",
    background: "#0f172a",
    fontSize: "13px",
    lineHeight: 1.6,
    overflowWrap: "anywhere",
  },
  empty: {
    color: "#94a3b8",
    padding: "18px",
    textAlign: "center",
    background: "#0f172a",
    borderRadius: "8px",
  },
};

const initialStatus = "idle";

const errorMessages = {
  1: "Permission denied. Please allow location access in your browser.",
  2: "Your current location is unavailable. Please try again.",
  3: "Location request timed out. Please try again.",
};

export function App() {
  const [consent, setConsent] = useState(false);
  const [status, setStatus] = useState(initialStatus);
  const [error, setError] = useState("");
  const [points, setPoints] = useState([]);
  const [startedAt, setStartedAt] = useState("");

  const watchIdRef = useRef(null);
  const generationRef = useRef(0);

  const stopWatching = () => {
    generationRef.current += 1;

    if (watchIdRef.current !== null) {
      navigator.geolocation?.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
  };

  const handlePosition = (position) => {
    const { latitude, longitude, accuracy } = position.coords;

    const point = {
      latitude,
      longitude,
      accuracy,
      timestamp: new Date(position.timestamp || Date.now()).toISOString(),
    };

    setPoints((current) => [...current, point]);
    setStatus("tracking");
    setError("");
  };

  const handleLocationError = (locationError) => {
    stopWatching();
    setStatus("error");

    setError(
      errorMessages[locationError.code] ||
        locationError.message ||
        "Unable to retrieve your location.",
    );
  };

  const startWatching = ({ newSession = false } = {}) => {
    if (!consent || status === "requesting" || status === "tracking") {
      return;
    }

    if (!navigator.geolocation?.watchPosition) {
      setStatus("error");
      setError("Geolocation is not supported by this browser.");
      return;
    }

    stopWatching();

    if (newSession) {
      setPoints([]);
      setStartedAt(new Date().toISOString());
    }

    setError("");
    setStatus("requesting");

    const generation = generationRef.current;

    try {
      const watchId = navigator.geolocation.watchPosition(
        (position) => {
          if (generationRef.current !== generation) {
            return;
          }

          handlePosition(position);
        },
        (locationError) => {
          if (generationRef.current !== generation) {
            return;
          }

          handleLocationError(locationError);
        },
        {
          enableHighAccuracy: true,
          maximumAge: 0,
          timeout: 15000,
        },
      );

      if (generationRef.current === generation) {
        watchIdRef.current = watchId;
      } else {
        navigator.geolocation.clearWatch(watchId);
      }
    } catch (locationError) {
      if (generationRef.current === generation) {
        handleLocationError(locationError);
      }
    }
  };

  const startTracking = () => {
    startWatching({ newSession: true });
  };

  const pauseTracking = () => {
    if (status !== "tracking" && status !== "requesting") {
      return;
    }

    stopWatching();
    setStatus("paused");
    setError("");
  };

  const resumeTracking = () => {
    if (status !== "paused") {
      return;
    }

    startWatching();
  };

  const endSession = () => {
    stopWatching();
    setStatus("completed");
    setError("");
  };

  const handleConsentChange = (event) => {
    const granted = event.target.checked;

    setConsent(granted);

    if (!granted) {
      stopWatching();

      if (status !== "idle" && status !== "completed") {
        setStatus("idle");
      }
    }
  };

  const exportData = () => {
    if (points.length === 0) {
      return;
    }

    const exportPayload = {
      startedAt,
      exportedAt: new Date().toISOString(),
      points,
    };

    const blob = new Blob([JSON.stringify(exportPayload, null, 2)], {
      type: "application/json",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "geolocation-session.json";
    link.click();

    URL.revokeObjectURL(url);
  };

  useEffect(() => {
    return () => {
      stopWatching();
    };
  }, []);

  const buttonStyle = (variant, disabled) => ({
    ...styles.button,
    ...styles[variant],
    ...(disabled ? styles.disabled : {}),
  });

  const latestPoint = points[points.length - 1];

  return (
    <main style={styles.page}>
      <section style={styles.panel}>
        <h1 style={styles.title}>Geolocation Session Tracker</h1>

        <p style={styles.muted}>
          Track your location during a session, monitor accuracy, and export
          your recorded location history.
        </p>

        <div style={{ marginTop: "20px" }}>
          <span style={styles.status}>Status: {status}</span>
        </div>

        <label style={styles.consent}>
          <input
            type="checkbox"
            checked={consent}
            onChange={handleConsentChange}
          />
          <span>
            I consent to sharing my location with this application while
            tracking is active.
          </span>
        </label>

        <div style={styles.controls}>
          <button
            type="button"
            style={buttonStyle(
              "primary",
              !consent ||
                status === "requesting" ||
                status === "tracking" ||
                status === "paused",
            )}
            disabled={
              !consent ||
              status === "requesting" ||
              status === "tracking" ||
              status === "paused"
            }
            onClick={startTracking}
          >
            Start Tracking
          </button>

          <button
            type="button"
            style={buttonStyle(
              "secondary",
              status !== "tracking" && status !== "requesting",
            )}
            disabled={status !== "tracking" && status !== "requesting"}
            onClick={pauseTracking}
          >
            Pause
          </button>

          <button
            type="button"
            style={buttonStyle("secondary", status !== "paused")}
            disabled={status !== "paused"}
            onClick={resumeTracking}
          >
            Resume
          </button>

          <button
            type="button"
            style={buttonStyle(
              "danger",
              status !== "tracking" &&
                status !== "requesting" &&
                status !== "paused",
            )}
            disabled={
              status !== "tracking" &&
              status !== "requesting" &&
              status !== "paused"
            }
            onClick={endSession}
          >
            End Session
          </button>
        </div>

        {error && (
          <div role="alert" style={styles.error}>
            {error}
          </div>
        )}

        <section style={styles.section}>
          <h2>Current Location</h2>

          {latestPoint ? (
            <div style={styles.metrics}>
              <div style={styles.metric}>
                <div style={styles.metricLabel}>Latitude</div>
                <div style={styles.metricValue}>
                  {latestPoint.latitude.toFixed(6)}
                </div>
              </div>

              <div style={styles.metric}>
                <div style={styles.metricLabel}>Longitude</div>
                <div style={styles.metricValue}>
                  {latestPoint.longitude.toFixed(6)}
                </div>
              </div>

              <div style={styles.metric}>
                <div style={styles.metricLabel}>Accuracy</div>
                <div style={styles.metricValue}>
                  ±{Math.round(latestPoint.accuracy)} m
                </div>
              </div>
            </div>
          ) : (
            <p style={styles.empty}>No location has been recorded yet.</p>
          )}

          {latestPoint && (
            <p style={styles.muted}>
              Last updated: {new Date(latestPoint.timestamp).toLocaleString()}
            </p>
          )}
        </section>

        <section style={styles.section}>
          <h2>Session History</h2>

          <p style={styles.muted}>Recorded location points: {points.length}</p>

          {points.length > 0 ? (
            <div style={styles.history}>
              {points.map((point, index) => (
                <article
                  key={`${point.timestamp}-${index}`}
                  style={styles.point}
                >
                  <strong>Point {index + 1}</strong>
                  <div>Latitude: {point.latitude}</div>
                  <div>Longitude: {point.longitude}</div>
                  <div>Accuracy: ±{Math.round(point.accuracy)} m</div>
                  <div>
                    Recorded: {new Date(point.timestamp).toLocaleString()}
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <p style={styles.empty}>Your location history will appear here.</p>
          )}

          <button
            type="button"
            style={{
              ...buttonStyle("primary", points.length === 0),
              marginTop: "18px",
            }}
            disabled={points.length === 0}
            onClick={exportData}
          >
            Export Data
          </button>
        </section>
      </section>
    </main>
  );
}
