import React, { useEffect, useRef, useState } from "react";

const PRESETS = ["MP4 - 1080p", "MP4 - 720p", "WebM - 1080p", "MP3 - Audio"];

const JOB_DURATION = 1200;

const initialJobs = [];

const styles = {
  page: {
    minHeight: "100vh",
    background: "#10131b",
    color: "#eef2ff",
    padding: "32px 16px",
    fontFamily: "Inter, system-ui, sans-serif",
  },
  panel: {
    maxWidth: 1050,
    margin: "0 auto",
  },
  card: {
    background: "#191f2b",
    border: "1px solid #30394a",
    borderRadius: 12,
    padding: 20,
    marginBottom: 18,
  },
  input: {
    width: "100%",
    boxSizing: "border-box",
    background: "#101722",
    color: "#eef2ff",
    border: "1px solid #3a4558",
    borderRadius: 7,
    padding: "10px 12px",
    marginTop: 6,
  },
  button: {
    background: "#d58b4c",
    color: "#171717",
    border: 0,
    borderRadius: 7,
    padding: "10px 15px",
    fontWeight: 700,
    cursor: "pointer",
  },
  secondaryButton: {
    background: "#30394a",
    color: "#eef2ff",
    border: 0,
    borderRadius: 7,
    padding: "9px 13px",
    cursor: "pointer",
  },
};

function createJobId() {
  return `job-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function App() {
  const [jobs, setJobs] = useState(initialJobs);
  const [filename, setFilename] = useState("");
  const [preset, setPreset] = useState(PRESETS[0]);
  const [simulateFailure, setSimulateFailure] = useState(false);
  const [concurrency, setConcurrency] = useState(2);
  const [maxRetries, setMaxRetries] = useState(1);
  const [error, setError] = useState("");
  const timers = useRef(new Map());
  const [isQueueStarted, setIsQueueStarted] = useState(false);

  const counts = {
    queued: jobs.filter((job) => job.status === "Queued").length,
    running: jobs.filter((job) => job.status === "Running").length,
    completed: jobs.filter((job) => job.status === "Completed").length,
    failed: jobs.filter((job) => job.status === "Failed").length,
  };

  const addJob = () => {
    const cleanName = filename.trim();

    if (!cleanName) {
      setError("Enter a media filename before adding a job.");
      return;
    }

    setJobs((current) => [
      ...current,
      {
        id: createJobId(),
        filename: cleanName,
        preset,
        status: "Queued",
        progress: 0,
        attempts: 0,
        retries: 0,
        simulateFailure,
      },
    ]);

    setFilename("");
    setSimulateFailure(false);
    setError("");
  };

  const retryJob = (jobId) => {
    setJobs((current) =>
      current.map((job) =>
        job.id === jobId && job.status === "Failed"
          ? {
              ...job,
              status: "Queued",
              progress: 0,
            }
          : job,
      ),
    );
  };

  const clearCompleted = () => {
    setJobs((current) => current.filter((job) => job.status !== "Completed"));
  };

  const startQueue = () => {
    if (jobs.some((job) => job.status === "Queued")) {
      setIsQueueStarted(true);
    }
  };

  useEffect(() => {
    if (!isQueueStarted) return;

    setJobs((current) => {
      const running = current.filter((job) => job.status === "Running").length;

      const available = Math.max(0, concurrency - running);

      if (available === 0) return current;

      let slots = available;
      let changed = false;

      const next = current.map((job) => {
        if (job.status !== "Queued" || slots === 0) return job;

        slots -= 1;
        changed = true;

        return {
          ...job,
          status: "Running",
          progress: 0,
          attempts: job.attempts + 1,
        };
      });

      return changed ? next : current;
    });
  }, [jobs, concurrency, isQueueStarted]);

  useEffect(() => {
    jobs.forEach((job) => {
      if (job.status !== "Running" || timers.current.has(job.id)) return;

      const startedAt = Date.now();

      const interval = setInterval(() => {
        const elapsed = Date.now() - startedAt;
        const progress = Math.min(
          95,
          Math.floor((elapsed / JOB_DURATION) * 100),
        );

        setJobs((current) =>
          current.map((item) =>
            item.id === job.id && item.status === "Running"
              ? { ...item, progress }
              : item,
          ),
        );
      }, 100);

      const timeout = setTimeout(() => {
        clearInterval(interval);
        timers.current.delete(job.id);

        setJobs((current) =>
          current.map((item) => {
            if (item.id !== job.id || item.status !== "Running") {
              return item;
            }

            const shouldRetry =
              item.simulateFailure &&
              item.attempts === 1 &&
              item.retries < maxRetries;

            if (shouldRetry) {
              return {
                ...item,
                status: "Queued",
                progress: 0,
                retries: item.retries + 1,
              };
            }

            if (item.simulateFailure && item.attempts === 1) {
              return {
                ...item,
                status: "Failed",
                progress: 100,
              };
            }

            return {
              ...item,
              status: "Completed",
              progress: 100,
            };
          }),
        );
      }, JOB_DURATION);

      timers.current.set(job.id, { interval, timeout });
    });
  }, [jobs, maxRetries]);

  useEffect(() => {
    if (
      jobs.length > 0 &&
      jobs.every((job) => job.status === "Completed" || job.status === "Failed")
    ) {
      setIsQueueStarted(false);
    }
  }, [jobs]);

  useEffect(
    () => () => {
      timers.current.forEach(({ interval, timeout }) => {
        clearInterval(interval);
        clearTimeout(timeout);
      });

      timers.current.clear();
    },
    [],
  );

  const selectStyle = {
    ...styles.input,
    cursor: "pointer",
  };

  return (
    <main style={styles.page} data-testid="transcode-console">
      <div style={styles.panel}>
        <header style={{ marginBottom: 24 }}>
          <p style={{ color: "#d58b4c", fontWeight: 700 }}>MEDIA OPERATIONS</p>
          <h1 style={{ margin: "5px 0", fontSize: 30 }}>
            Transcoding Job Console
          </h1>
          <p style={{ color: "#9da9bd", margin: 0 }}>
            Manage conversion jobs, execution capacity, and retries.
          </p>
        </header>

        <section style={styles.card}>
          <h2 style={{ marginTop: 0 }}>Create a transcoding job</h2>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "2fr 1fr",
              gap: 14,
            }}
          >
            <label>
              Media filename
              <input
                data-testid="media-name"
                style={styles.input}
                value={filename}
                onChange={(event) => setFilename(event.target.value)}
                placeholder="example-video.mov"
              />
            </label>

            <label>
              Output preset
              <select
                data-testid="output-preset"
                style={selectStyle}
                value={preset}
                onChange={(event) => setPreset(event.target.value)}
              >
                {PRESETS.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label
            style={{
              display: "flex",
              alignItems: "center",
              gap: 9,
              marginTop: 16,
            }}
          >
            <input
              data-testid="simulate-failure"
              type="checkbox"
              checked={simulateFailure}
              onChange={(event) => setSimulateFailure(event.target.checked)}
            />
            Simulate first-attempt failure
          </label>

          {error && (
            <p role="alert" style={{ color: "#ff9b9b" }}>
              {error}
            </p>
          )}

          <button
            data-testid="add-job"
            style={{ ...styles.button, marginTop: 16 }}
            onClick={addJob}
          >
            Add to queue
          </button>
        </section>

        <section style={styles.card}>
          <h2 style={{ marginTop: 0 }}>Queue configuration</h2>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: 14,
            }}
          >
            <label>
              Maximum concurrent jobs
              <select
                data-testid="concurrency-limit"
                style={selectStyle}
                value={concurrency}
                onChange={(event) => setConcurrency(Number(event.target.value))}
              >
                {[1, 2, 3].map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Maximum automatic retries
              <select
                data-testid="max-retries"
                style={selectStyle}
                value={maxRetries}
                onChange={(event) => setMaxRetries(Number(event.target.value))}
              >
                {[0, 1, 2].map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 10,
              marginTop: 18,
            }}
          >
            <button
              data-testid="start-queue"
              style={styles.button}
              onClick={startQueue}
              disabled={counts.queued === 0}
            >
              Start Queue
            </button>

            <button
              data-testid="clear-completed"
              style={styles.secondaryButton}
              onClick={clearCompleted}
              disabled={counts.completed === 0}
            >
              Clear Completed
            </button>
          </div>
        </section>

        <section
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(4, 1fr)",
            gap: 10,
            marginBottom: 18,
          }}
        >
          {[
            ["Queued", counts.queued, "queue-count"],
            ["Running", counts.running, "running-count"],
            ["Completed", counts.completed, "completed-count"],
            ["Failed", counts.failed, "failed-count"],
          ].map(([label, value, testId]) => (
            <div
              key={label}
              style={{
                ...styles.card,
                marginBottom: 0,
                padding: 15,
              }}
            >
              <p style={{ color: "#9da9bd", margin: 0 }}>{label}</p>
              <strong data-testid={testId} style={{ fontSize: 26 }}>
                {value}
              </strong>
            </div>
          ))}
        </section>

        <section style={styles.card}>
          <h2 style={{ marginTop: 0 }}>Job queue</h2>

          <div data-testid="job-list">
            {jobs.length === 0 ? (
              <p style={{ color: "#9da9bd" }}>
                No jobs yet. Add a media file to get started.
              </p>
            ) : (
              jobs.map((job) => (
                <article
                  key={job.id}
                  data-testid="job-item"
                  style={{
                    background: "#111722",
                    border: "1px solid #30394a",
                    borderRadius: 9,
                    padding: 15,
                    marginBottom: 12,
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      gap: 12,
                      flexWrap: "wrap",
                    }}
                  >
                    <div>
                      <strong>{job.filename}</strong>
                      <p
                        style={{
                          margin: "5px 0",
                          color: "#9da9bd",
                          fontSize: 13,
                        }}
                      >
                        {job.preset}
                      </p>
                    </div>

                    <strong
                      data-testid="job-status"
                      style={{
                        color:
                          job.status === "Completed"
                            ? "#75d6a0"
                            : job.status === "Failed"
                              ? "#ff8f8f"
                              : job.status === "Running"
                                ? "#e9b56d"
                                : "#a9b7d0",
                      }}
                    >
                      {job.status}
                    </strong>
                  </div>

                  <div
                    style={{
                      height: 8,
                      background: "#30394a",
                      borderRadius: 10,
                      overflow: "hidden",
                      margin: "12px 0 8px",
                    }}
                  >
                    <div
                      data-testid="job-progress"
                      role="progressbar"
                      aria-label={`${job.filename} progress`}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={job.progress}
                      style={{
                        height: "100%",
                        width: `${job.progress}%`,
                        background: "#d58b4c",
                        transition: "width 100ms linear",
                      }}
                    />
                  </div>

                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: 10,
                      flexWrap: "wrap",
                      fontSize: 13,
                      color: "#9da9bd",
                    }}
                  >
                    <span>
                      {job.progress}% ·{" "}
                      <span data-testid="job-attempts">
                        Attempt {job.attempts} · Retries {job.retries}
                      </span>
                    </span>

                    {job.status === "Failed" && (
                      <button
                        data-testid="retry-job"
                        style={styles.secondaryButton}
                        onClick={() => retryJob(job.id)}
                      >
                        Retry job
                      </button>
                    )}
                  </div>
                </article>
              ))
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
