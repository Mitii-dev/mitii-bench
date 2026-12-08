import React, { useMemo, useState } from "react";

const INITIAL_CUES = [
  {
    id: 1,
    start: 0,
    end: 2,
    text: "Welcome to the subtitle timing editor.",
  },
  {
    id: 2,
    start: 2.5,
    end: 4.5,
    text: "Edit the timing of each subtitle cue.",
  },
  {
    id: 3,
    start: 5,
    end: 7.5,
    text: "Export your subtitles when you are ready.",
  },
];

const styles = {
  page: {
    minHeight: "100vh",
    background: "#101827",
    color: "#e5e7eb",
    padding: "32px 16px",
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
    marginBottom: "20px",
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
    flexWrap: "wrap",
    gap: "12px",
    alignItems: "center",
  },
  input: {
    width: "100%",
    boxSizing: "border-box",
    padding: "10px",
    background: "#111827",
    border: "1px solid #4b5563",
    borderRadius: "6px",
    color: "#f9fafb",
  },
  button: {
    padding: "10px 16px",
    background: "#2563eb",
    color: "white",
    border: 0,
    borderRadius: "6px",
    cursor: "pointer",
    fontWeight: 600,
  },
  disabledButton: {
    opacity: 0.45,
    cursor: "not-allowed",
  },
  cue: {
    background: "#111827",
    border: "1px solid #374151",
    borderRadius: "8px",
    padding: "16px",
    marginTop: "12px",
  },
  field: {
    flex: "1 1 180px",
    minWidth: "150px",
  },
  label: {
    display: "block",
    fontSize: "13px",
    color: "#9ca3af",
    marginBottom: "6px",
  },
  error: {
    color: "#fca5a5",
    fontSize: "13px",
    marginTop: "8px",
  },
  success: {
    color: "#86efac",
    fontSize: "13px",
  },
  overlap: {
    color: "#fbbf24",
    background: "#422006",
    padding: "8px 12px",
    borderRadius: "6px",
    marginTop: "8px",
    fontSize: "13px",
  },
  output: {
    width: "100%",
    minHeight: "220px",
    boxSizing: "border-box",
    padding: "12px",
    background: "#111827",
    border: "1px solid #4b5563",
    borderRadius: "6px",
    color: "#d1fae5",
    fontFamily: "monospace",
    resize: "vertical",
  },
};

function isValidCue(cue) {
  return (
    Number.isFinite(cue.start) &&
    Number.isFinite(cue.end) &&
    cue.start >= 0 &&
    cue.end > cue.start
  );
}

function detectOverlaps(cues) {
  const validCues = cues
    .filter(isValidCue)
    .slice()
    .sort((a, b) => a.start - b.start || a.end - b.end);

  const overlaps = [];

  for (let i = 0; i < validCues.length; i += 1) {
    for (let j = i + 1; j < validCues.length; j += 1) {
      const first = validCues[i];
      const second = validCues[j];

      if (second.start >= first.end) {
        break;
      }

      if (first.start < second.end && second.start < first.end) {
        overlaps.push({
          firstId: first.id,
          secondId: second.id,
        });
      }
    }
  }

  return overlaps;
}

function formatTimestamp(seconds, separator) {
  const totalMilliseconds = Math.round(seconds * 1000);

  const hours = Math.floor(totalMilliseconds / 3600000);
  const minutes = Math.floor((totalMilliseconds % 3600000) / 60000);
  const wholeSeconds = Math.floor((totalMilliseconds % 60000) / 1000);
  const milliseconds = totalMilliseconds % 1000;

  const pad = (value, length = 2) => String(value).padStart(length, "0");

  return (
    `${pad(hours)}:${pad(minutes)}:${pad(wholeSeconds)}` +
    `${separator}${pad(milliseconds, 3)}`
  );
}

function formatSrt(cues) {
  return cues
    .slice()
    .sort((a, b) => a.start - b.start || a.end - b.end)
    .map((cue, index) => {
      return [
        String(index + 1),
        `${formatTimestamp(cue.start, ",")} --> ${formatTimestamp(cue.end, ",")}`,
        cue.text,
      ].join("\n");
    })
    .join("\n\n");
}

function formatVtt(cues) {
  const entries = cues
    .slice()
    .sort((a, b) => a.start - b.start || a.end - b.end)
    .map((cue) => {
      return [
        `${formatTimestamp(cue.start, ".")} --> ${formatTimestamp(cue.end, ".")}`,
        cue.text,
      ].join("\n");
    });

  return `WEBVTT\n\n${entries.join("\n\n")}`;
}

export function App() {
  const [cues, setCues] = useState(INITIAL_CUES);
  const [shiftAmount, setShiftAmount] = useState("1");
  const [shiftError, setShiftError] = useState("");
  const [exportFormat, setExportFormat] = useState("srt");
  const [exportOutput, setExportOutput] = useState("");

  const overlaps = useMemo(() => detectOverlaps(cues), [cues]);

  const invalidCues = useMemo(
    () => cues.filter((cue) => !isValidCue(cue)),
    [cues],
  );

  const updateCue = (id, field, value) => {
    setCues((current) =>
      current.map((cue) =>
        cue.id === id
          ? {
              ...cue,
              [field]: field === "text" ? value : Number(value),
            }
          : cue,
      ),
    );

    setExportOutput("");
    setShiftError("");
  };

  const shiftTiming = () => {
    const offset = Number(shiftAmount);

    if (!Number.isFinite(offset)) {
      setShiftError("Enter a valid timing offset.");
      return;
    }

    const shiftedCues = cues.map((cue) => ({
      ...cue,
      start: cue.start + offset,
      end: cue.end + offset,
    }));

    if (
      shiftedCues.some(
        (cue) =>
          !Number.isFinite(cue.start) ||
          !Number.isFinite(cue.end) ||
          cue.start < 0,
      )
    ) {
      setShiftError("The shift would create a negative start time.");
      return;
    }

    setCues(shiftedCues);
    setShiftError("");
    setExportOutput("");
  };

  const exportSubtitles = () => {
    if (invalidCues.length > 0) {
      return;
    }

    const output = exportFormat === "srt" ? formatSrt(cues) : formatVtt(cues);

    setExportOutput(output);
  };

  return (
    <main style={styles.page} data-testid="subtitle-editor">
      <div style={styles.container}>
        <header style={styles.panel}>
          <h1 style={styles.heading}>Subtitle Timing Editor</h1>
          <p style={styles.muted}>
            Edit subtitle cues, detect timing conflicts, shift timelines, and
            export subtitle files.
          </p>

          <div style={styles.row}>
            <span data-testid="cue-count">Cues: {cues.length}</span>
            <span data-testid="overlap-count">Overlaps: {overlaps.length}</span>
            <span data-testid="invalid-count">
              Invalid cues: {invalidCues.length}
            </span>
          </div>
        </header>

        <section style={styles.panel}>
          <h2 style={styles.heading}>Subtitle Cues</h2>

          <div data-testid="cue-list">
            {cues.map((cue, index) => {
              const invalid = !isValidCue(cue);

              return (
                <article
                  key={cue.id}
                  style={{
                    ...styles.cue,
                    borderColor: invalid ? "#ef4444" : "#374151",
                  }}
                  data-testid="cue-item"
                >
                  <h3 style={{ marginTop: 0 }}>Cue {index + 1}</h3>

                  <div style={styles.row}>
                    <div style={styles.field}>
                      <label
                        style={styles.label}
                        htmlFor={`cue-start-${cue.id}`}
                      >
                        Start time (seconds)
                      </label>
                      <input
                        id={`cue-start-${cue.id}`}
                        type="number"
                        min="0"
                        step="0.001"
                        style={styles.input}
                        value={cue.start}
                        data-testid={`cue-start-${cue.id}`}
                        onChange={(event) =>
                          updateCue(cue.id, "start", event.target.value)
                        }
                      />
                    </div>

                    <div style={styles.field}>
                      <label style={styles.label} htmlFor={`cue-end-${cue.id}`}>
                        End time (seconds)
                      </label>
                      <input
                        id={`cue-end-${cue.id}`}
                        type="number"
                        min="0"
                        step="0.001"
                        style={styles.input}
                        value={cue.end}
                        data-testid={`cue-end-${cue.id}`}
                        onChange={(event) =>
                          updateCue(cue.id, "end", event.target.value)
                        }
                      />
                    </div>

                    <div style={styles.field}>
                      <label
                        style={styles.label}
                        htmlFor={`cue-text-${cue.id}`}
                      >
                        Subtitle text
                      </label>
                      <input
                        id={`cue-text-${cue.id}`}
                        type="text"
                        style={styles.input}
                        value={cue.text}
                        data-testid={`cue-text-${cue.id}`}
                        onChange={(event) =>
                          updateCue(cue.id, "text", event.target.value)
                        }
                      />
                    </div>
                  </div>

                  {invalid && (
                    <p style={styles.error} data-testid="cue-error">
                      End time must be greater than start time, and start time
                      cannot be negative.
                    </p>
                  )}
                </article>
              );
            })}
          </div>
        </section>

        <section style={styles.panel}>
          <h2 style={styles.heading}>Overlap Detection</h2>

          {overlaps.length === 0 ? (
            <p style={styles.success} data-testid="overlap-list">
              No overlapping cues detected.
            </p>
          ) : (
            <div data-testid="overlap-list">
              {overlaps.map((overlap) => (
                <div
                  key={`${overlap.firstId}-${overlap.secondId}`}
                  style={styles.overlap}
                >
                  Cue {overlap.firstId} overlaps Cue {overlap.secondId}
                </div>
              ))}
            </div>
          )}
        </section>

        <section style={styles.panel}>
          <h2 style={styles.heading}>Shift Timeline</h2>
          <p style={styles.muted}>
            Enter an offset in seconds. Positive values move cues later;
            negative values move them earlier.
          </p>

          <div style={styles.row}>
            <div style={{ ...styles.field, maxWidth: "240px" }}>
              <label style={styles.label} htmlFor="shift-amount">
                Shift offset (seconds)
              </label>
              <input
                id="shift-amount"
                type="number"
                step="0.001"
                style={styles.input}
                value={shiftAmount}
                data-testid="shift-amount"
                onChange={(event) => setShiftAmount(event.target.value)}
              />
            </div>

            <button
              type="button"
              style={styles.button}
              data-testid="apply-shift"
              onClick={shiftTiming}
            >
              Apply Shift
            </button>
          </div>

          {shiftError && (
            <p style={styles.error} role="alert" data-testid="shift-error">
              {shiftError}
            </p>
          )}
        </section>

        <section style={styles.panel}>
          <h2 style={styles.heading}>Export Subtitles</h2>

          <div style={styles.row}>
            <div style={{ ...styles.field, maxWidth: "240px" }}>
              <label style={styles.label} htmlFor="export-format">
                Export format
              </label>
              <select
                id="export-format"
                style={styles.input}
                value={exportFormat}
                data-testid="export-format"
                onChange={(event) => {
                  setExportFormat(event.target.value);
                  setExportOutput("");
                }}
              >
                <option value="srt">SRT</option>
                <option value="vtt">WebVTT</option>
              </select>
            </div>

            <button
              type="button"
              style={{
                ...styles.button,
                ...(invalidCues.length > 0 ? styles.disabledButton : {}),
              }}
              data-testid="export-subtitles"
              disabled={invalidCues.length > 0}
              onClick={exportSubtitles}
            >
              Generate Export
            </button>
          </div>

          {invalidCues.length > 0 && (
            <p style={styles.error}>
              Fix invalid cue timings before exporting.
            </p>
          )}

          <label
            style={{ ...styles.label, marginTop: "16px" }}
            htmlFor="export-output"
          >
            Generated subtitle content
          </label>

          <textarea
            id="export-output"
            readOnly
            value={exportOutput}
            placeholder="Generated SRT or WebVTT content will appear here."
            style={styles.output}
            data-testid="export-output"
          />
        </section>
      </div>
    </main>
  );
}
