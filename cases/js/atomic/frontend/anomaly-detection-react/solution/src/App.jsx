import { useEffect, useMemo, useState } from "react";

export const TIME_SERIES = [
  { id: "obs-001", timestamp: "09:00", value: 12 },
  { id: "obs-002", timestamp: "10:00", value: 14 },
  { id: "obs-003", timestamp: "11:00", value: 13 },
  { id: "obs-004", timestamp: "12:00", value: 15 },
  { id: "obs-005", timestamp: "13:00", value: 14 },
  { id: "obs-006", timestamp: "14:00", value: 13 },
  { id: "obs-007", timestamp: "15:00", value: 45 },
  { id: "obs-008", timestamp: "16:00", value: 14 },
  { id: "obs-009", timestamp: "17:00", value: 12 },
  { id: "obs-010", timestamp: "18:00", value: 13 },
  { id: "obs-011", timestamp: "19:00", value: 52 },
  { id: "obs-012", timestamp: "20:00", value: 14 },
];

export function detectAnomalies(data, threshold = 1.8) {
  if (!Array.isArray(data) || data.length === 0) {
    return [];
  }

  const values = data.map((point) => Number(point.value));
  const mean = values.reduce((sum, value) => sum + value, 0) / values.length;

  const variance =
    values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / values.length;

  const standardDeviation = Math.sqrt(variance);
  const numericThreshold = Number(threshold);
  const safeThreshold = Number.isFinite(numericThreshold)
    ? Math.max(0, numericThreshold)
    : 1.8;

  return data.map((point) => {
    const value = Number(point.value);
    const zScore =
      standardDeviation === 0 ? 0 : (value - mean) / standardDeviation;

    return {
      ...point,
      zScore,
      isAnomaly: standardDeviation !== 0 && Math.abs(zScore) >= safeThreshold,
    };
  });
}

const styles = {
  page: {
    minHeight: "100vh",
    background: "#f4f6fa",
    color: "#172033",
    padding: "32px 20px",
    fontFamily: "Inter, system-ui, sans-serif",
  },
  container: {
    maxWidth: 1080,
    margin: "0 auto",
  },
  header: {
    marginBottom: 24,
  },
  eyebrow: {
    color: "#64748b",
    fontSize: 11,
    fontWeight: 800,
    letterSpacing: 1.5,
    textTransform: "uppercase",
  },
  title: {
    fontSize: 28,
    margin: "8px 0",
  },
  subtitle: {
    color: "#64748b",
    fontSize: 14,
    lineHeight: 1.6,
    margin: 0,
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "minmax(0, 1.5fr) minmax(280px, 0.8fr)",
    gap: 18,
    alignItems: "start",
  },
  card: {
    background: "#fff",
    border: "1px solid #e2e8f0",
    borderRadius: 14,
    padding: 20,
    boxShadow: "0 3px 12px rgba(15, 23, 42, 0.04)",
  },
  sectionTitle: {
    fontSize: 16,
    margin: "0 0 16px",
  },
  summaryGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
    gap: 10,
    marginBottom: 18,
  },
  summary: {
    background: "#f8fafc",
    border: "1px solid #edf0f4",
    borderRadius: 10,
    padding: 13,
  },
  summaryLabel: {
    display: "block",
    fontSize: 11,
    color: "#64748b",
    marginBottom: 8,
  },
  summaryValue: {
    fontSize: 24,
    fontWeight: 800,
  },
  field: {
    display: "flex",
    flexDirection: "column",
    gap: 8,
    marginBottom: 18,
  },
  label: {
    color: "#475569",
    fontSize: 13,
    fontWeight: 700,
  },
  input: {
    width: "100%",
    boxSizing: "border-box",
    border: "1px solid #cbd5e1",
    borderRadius: 8,
    padding: "10px 12px",
    fontSize: 14,
    background: "#fff",
    color: "#172033",
  },
  thresholdValue: {
    color: "#2563eb",
    fontSize: 14,
    fontWeight: 800,
  },
  observationList: {
    display: "flex",
    flexDirection: "column",
    gap: 8,
    padding: 0,
    margin: 0,
    listStyle: "none",
  },
  observation: {
    display: "grid",
    gridTemplateColumns: "1fr auto auto",
    alignItems: "center",
    gap: 12,
    border: "1px solid #e2e8f0",
    borderRadius: 9,
    padding: "11px 12px",
  },
  observationTime: {
    color: "#64748b",
    fontSize: 11,
    marginBottom: 4,
  },
  observationValue: {
    fontSize: 14,
    fontWeight: 800,
  },
  zScore: {
    color: "#64748b",
    fontSize: 12,
    fontVariantNumeric: "tabular-nums",
  },
  status: {
    borderRadius: 20,
    padding: "5px 8px",
    fontSize: 10,
    fontWeight: 800,
    whiteSpace: "nowrap",
  },
  select: {
    width: "100%",
    boxSizing: "border-box",
    border: "1px solid #cbd5e1",
    borderRadius: 8,
    padding: "10px 12px",
    fontSize: 14,
    background: "#fff",
    color: "#172033",
  },
  textarea: {
    width: "100%",
    minHeight: 120,
    resize: "vertical",
    boxSizing: "border-box",
    border: "1px solid #cbd5e1",
    borderRadius: 8,
    padding: 12,
    fontFamily: "inherit",
    fontSize: 13,
    lineHeight: 1.5,
  },
  buttonRow: {
    display: "flex",
    gap: 8,
    marginTop: 12,
  },
  button: {
    border: 0,
    borderRadius: 8,
    padding: "10px 14px",
    fontSize: 13,
    fontWeight: 700,
    cursor: "pointer",
  },
  empty: {
    background: "#f8fafc",
    color: "#64748b",
    borderRadius: 9,
    padding: 14,
    fontSize: 13,
    lineHeight: 1.5,
  },
};

function SummaryCard({ label, value, testId, color }) {
  return (
    <div style={styles.summary}>
      <span style={styles.summaryLabel}>{label}</span>
      <strong
        style={{ ...styles.summaryValue, color: color || "#172033" }}
        data-testid={testId}
      >
        {value}
      </strong>
    </div>
  );
}

export function App() {
  const [threshold, setThreshold] = useState(1.8);
  const [selectedId, setSelectedId] = useState(TIME_SERIES[0].id);
  const [annotations, setAnnotations] = useState({});
  const [draft, setDraft] = useState("");

  const analyzedData = useMemo(
    () => detectAnomalies(TIME_SERIES, threshold),
    [threshold],
  );

  const anomalyCount = analyzedData.filter((point) => point.isAnomaly).length;
  const normalCount = analyzedData.length - anomalyCount;

  const selectedPoint = analyzedData.find((point) => point.id === selectedId);

  useEffect(() => {
    setDraft(annotations[selectedId] ?? "");
  }, [selectedId, annotations]);

  function saveAnnotation() {
    const trimmed = draft.trim();

    if (!trimmed) return;

    setAnnotations((current) => ({
      ...current,
      [selectedId]: trimmed,
    }));
  }

  function deleteAnnotation() {
    setAnnotations((current) => {
      const next = { ...current };
      delete next[selectedId];
      return next;
    });
    setDraft("");
  }

  return (
    <main style={styles.page}>
      <div style={styles.container} data-testid="anomaly-review">
        <header style={styles.header}>
          <div style={styles.eyebrow}>Observability / Signal analysis</div>
          <h1 style={styles.title}>Time-Series Anomaly Review</h1>
          <p style={styles.subtitle}>
            Inspect unusual observations, adjust detection sensitivity, and
            record analyst findings against individual data points.
          </p>
        </header>

        <section style={styles.summaryGrid} aria-label="Analysis summary">
          <SummaryCard
            label="Total observations"
            value={analyzedData.length}
            testId="observation-count"
          />
          <SummaryCard
            label="Detected anomalies"
            value={anomalyCount}
            testId="anomaly-count"
            color="#dc2626"
          />
          <SummaryCard
            label="Normal observations"
            value={normalCount}
            testId="normal-count"
            color="#15803d"
          />
        </section>

        <div style={styles.grid}>
          <section style={styles.card}>
            <h2 style={styles.sectionTitle}>Observation review</h2>

            <div style={styles.field}>
              <label htmlFor="anomaly-threshold" style={styles.label}>
                Anomaly sensitivity
                <span style={styles.thresholdValue}>
                  {" "}
                  {Number(threshold).toFixed(1)}σ
                </span>
              </label>

              <input
                id="anomaly-threshold"
                data-testid="anomaly-threshold"
                aria-label="Anomaly threshold"
                type="range"
                min="0.5"
                max="4"
                step="0.1"
                value={threshold}
                onChange={(event) => setThreshold(Number(event.target.value))}
              />
              <p style={{ ...styles.subtitle, fontSize: 12 }}>
                Observations with an absolute z-score at or above this value are
                marked as anomalies.
              </p>
            </div>

            <ul
              style={styles.observationList}
              data-testid="anomaly-list"
              aria-label="Time-series observations"
            >
              {analyzedData.map((point) => {
                const annotated = Boolean(annotations[point.id]);

                return (
                  <li
                    key={point.id}
                    style={{
                      ...styles.observation,
                      borderColor: point.isAnomaly ? "#fecaca" : "#e2e8f0",
                      background: point.isAnomaly ? "#fffafa" : "#fff",
                    }}
                  >
                    <div>
                      <div style={styles.observationTime}>
                        {point.timestamp} · {point.id}
                      </div>
                      <div style={styles.observationValue}>
                        Value: {point.value}
                      </div>
                    </div>

                    <span style={styles.zScore}>
                      z: {point.zScore.toFixed(2)}
                    </span>

                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: 5,
                      }}
                    >
                      <span
                        style={{
                          ...styles.status,
                          color: point.isAnomaly ? "#b91c1c" : "#15803d",
                          background: point.isAnomaly ? "#fee2e2" : "#dcfce7",
                        }}
                      >
                        {point.isAnomaly ? "Anomaly" : "Normal"}
                      </span>
                      {annotated && (
                        <span
                          style={{
                            ...styles.status,
                            color: "#1d4ed8",
                            background: "#dbeafe",
                          }}
                        >
                          Annotated
                        </span>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>

          <section style={styles.card}>
            <h2 style={styles.sectionTitle}>Analyst annotation</h2>

            <div style={styles.field}>
              <label htmlFor="observation-selector" style={styles.label}>
                Select observation
              </label>
              <select
                id="observation-selector"
                data-testid="observation-selector"
                aria-label="Select observation"
                value={selectedId}
                onChange={(event) => setSelectedId(event.target.value)}
                style={styles.select}
              >
                {analyzedData.map((point) => (
                  <option key={point.id} value={point.id}>
                    {point.timestamp} — {point.value} (
                    {point.isAnomaly ? "Anomaly" : "Normal"})
                  </option>
                ))}
              </select>
            </div>

            {selectedPoint && (
              <div style={styles.empty}>
                <strong>{selectedPoint.id}</strong>
                <div style={{ marginTop: 5 }}>
                  Value: {selectedPoint.value} · Z-score:{" "}
                  {selectedPoint.zScore.toFixed(2)}
                </div>
                <div style={{ marginTop: 5 }}>
                  Status: {selectedPoint.isAnomaly ? "Anomaly" : "Normal"}
                </div>
              </div>
            )}

            <div style={{ ...styles.field, marginTop: 18 }}>
              <label htmlFor="annotation-editor" style={styles.label}>
                Analyst notes
              </label>
              <textarea
                id="annotation-editor"
                data-testid="annotation-editor"
                aria-label="Analyst notes"
                placeholder="Describe the observation, possible cause, or follow-up action..."
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                style={styles.textarea}
              />
            </div>

            <div style={styles.buttonRow}>
              <button
                type="button"
                data-testid="save-annotation"
                onClick={saveAnnotation}
                style={{
                  ...styles.button,
                  background: "#2563eb",
                  color: "#fff",
                }}
              >
                Save annotation
              </button>

              <button
                type="button"
                data-testid="delete-annotation"
                onClick={deleteAnnotation}
                disabled={!annotations[selectedId]}
                style={{
                  ...styles.button,
                  background: "#f1f5f9",
                  color: annotations[selectedId] ? "#b91c1c" : "#94a3b8",
                  cursor: annotations[selectedId] ? "pointer" : "not-allowed",
                }}
              >
                Remove
              </button>
            </div>

            <p
              role="status"
              aria-live="polite"
              style={{ ...styles.subtitle, fontSize: 12, marginTop: 14 }}
            >
              {annotations[selectedId]
                ? "An annotation is saved for this observation."
                : "No annotation saved for this observation."}
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}
