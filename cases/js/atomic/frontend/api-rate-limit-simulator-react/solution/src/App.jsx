import React, { useState } from "react";

export const DEFAULT_CONFIG = {
  requestCount: 20,
  requestIntervalMs: 100,
  rateLimit: 5,
  windowDurationMs: 1000,
  bucketCapacity: 5,
  refillRatePerSecond: 2,
};

function normalizeConfig(config = {}) {
  const values = {
    requestCount: Number(config.requestCount ?? DEFAULT_CONFIG.requestCount),
    requestIntervalMs: Number(
      config.requestIntervalMs ?? DEFAULT_CONFIG.requestIntervalMs,
    ),
    rateLimit: Number(config.rateLimit ?? DEFAULT_CONFIG.rateLimit),
    windowDurationMs: Number(
      config.windowDurationMs ?? DEFAULT_CONFIG.windowDurationMs,
    ),
    bucketCapacity: Number(
      config.bucketCapacity ?? DEFAULT_CONFIG.bucketCapacity,
    ),
    refillRatePerSecond: Number(
      config.refillRatePerSecond ?? DEFAULT_CONFIG.refillRatePerSecond,
    ),
  };

  for (const [key, value] of Object.entries(values)) {
    if (!Number.isFinite(value) || value <= 0) {
      throw new Error(`${key} must be a positive finite number.`);
    }
  }

  if (!Number.isInteger(values.requestCount) || values.requestCount > 1000) {
    throw new Error("requestCount must be an integer between 1 and 1000.");
  }

  if (!Number.isInteger(values.rateLimit)) {
    throw new Error("rateLimit must be a positive integer.");
  }

  if (!Number.isInteger(values.bucketCapacity)) {
    throw new Error("bucketCapacity must be a positive integer.");
  }

  return values;
}

function summarizeRequests(requests) {
  const accepted = requests.filter((request) => request.allowed).length;
  const rejected = requests.length - accepted;

  return {
    requests,
    totalRequests: requests.length,
    accepted,
    rejected,
    acceptanceRate:
      requests.length === 0 ? 0 : (accepted / requests.length) * 100,
  };
}

function simulateFixedWindow(config, traffic) {
  let currentWindow = -1;
  let acceptedInWindow = 0;

  const requests = traffic.map((request) => {
    const windowIndex = Math.floor(request.timestamp / config.windowDurationMs);

    if (windowIndex !== currentWindow) {
      currentWindow = windowIndex;
      acceptedInWindow = 0;
    }

    const allowed = acceptedInWindow < config.rateLimit;

    if (allowed) {
      acceptedInWindow += 1;
    }

    return {
      ...request,
      allowed,
      reason: allowed
        ? "Request accepted within the fixed window."
        : "Fixed-window request limit reached.",
    };
  });

  return summarizeRequests(requests);
}

function simulateSlidingWindow(config, traffic) {
  const acceptedTimestamps = [];

  const requests = traffic.map((request) => {
    const windowStart = request.timestamp - config.windowDurationMs;

    while (
      acceptedTimestamps.length > 0 &&
      acceptedTimestamps[0] <= windowStart
    ) {
      acceptedTimestamps.shift();
    }

    const allowed = acceptedTimestamps.length < config.rateLimit;

    if (allowed) {
      acceptedTimestamps.push(request.timestamp);
    }

    return {
      ...request,
      allowed,
      reason: allowed
        ? "Request accepted within the sliding window."
        : "Sliding-window request limit reached.",
    };
  });

  return summarizeRequests(requests);
}

function simulateTokenBucket(config, traffic) {
  let tokens = config.bucketCapacity;
  let previousTimestamp = 0;

  const requests = traffic.map((request) => {
    const elapsedMs = request.timestamp - previousTimestamp;

    tokens = Math.min(
      config.bucketCapacity,
      tokens + (elapsedMs / 1000) * config.refillRatePerSecond,
    );

    previousTimestamp = request.timestamp;

    const allowed = tokens >= 1;

    if (allowed) {
      tokens -= 1;
    }

    return {
      ...request,
      allowed,
      reason: allowed
        ? "Request accepted; one token consumed."
        : "Request rejected because the bucket has insufficient tokens.",
    };
  });

  return summarizeRequests(requests);
}

export function simulateRateLimits(config = {}) {
  const normalized = normalizeConfig(config);

  const traffic = Array.from(
    { length: normalized.requestCount },
    (_, index) => ({
      id: `request-${index + 1}`,
      timestamp: index * normalized.requestIntervalMs,
    }),
  );

  return {
    fixedWindow: simulateFixedWindow(normalized, traffic),
    slidingWindow: simulateSlidingWindow(normalized, traffic),
    tokenBucket: simulateTokenBucket(normalized, traffic),
  };
}

const FIELD_OPTIONS = [
  {
    key: "requestCount",
    label: "Total requests",
    testId: "request-count",
    min: 1,
    max: 1000,
    step: 1,
  },
  {
    key: "requestIntervalMs",
    label: "Interval between requests (ms)",
    testId: "request-interval",
    min: 1,
    max: 60000,
    step: 1,
  },
  {
    key: "rateLimit",
    label: "Requests allowed per window",
    testId: "rate-limit",
    min: 1,
    max: 1000,
    step: 1,
  },
  {
    key: "windowDurationMs",
    label: "Window duration (ms)",
    testId: "window-duration",
    min: 1,
    max: 60000,
    step: 1,
  },
  {
    key: "bucketCapacity",
    label: "Token-bucket capacity",
    testId: "bucket-capacity",
    min: 1,
    max: 1000,
    step: 1,
  },
  {
    key: "refillRatePerSecond",
    label: "Token refill rate (tokens/sec)",
    testId: "refill-rate",
    min: 0.1,
    max: 1000,
    step: 0.1,
  },
];

function Metric({ label, value, testId }) {
  return (
    <div
      style={{
        background: "#0b1220",
        border: "1px solid #263244",
        borderRadius: "8px",
        padding: "12px",
      }}
    >
      <div style={{ color: "#9ca3af", fontSize: "12px", marginBottom: "6px" }}>
        {label}
      </div>
      <strong
        data-testid={testId}
        style={{ fontSize: "22px", color: "#e5e7eb" }}
      >
        {value}
      </strong>
    </div>
  );
}

function AlgorithmResults({ testId, title, description, result }) {
  return (
    <section
      data-testid={testId}
      style={{
        background: "#111827",
        border: "1px solid #263244",
        borderRadius: "12px",
        padding: "18px",
        minWidth: 0,
      }}
    >
      <h3 style={{ fontSize: "18px", margin: "0 0 6px" }}>{title}</h3>
      <p
        style={{
          color: "#9ca3af",
          fontSize: "13px",
          lineHeight: 1.5,
          margin: "0 0 16px",
        }}
      >
        {description}
      </p>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
          gap: "8px",
        }}
      >
        <Metric
          label="Accepted"
          value={result.accepted}
          testId="accepted-count"
        />
        <Metric
          label="Rejected"
          value={result.rejected}
          testId="rejected-count"
        />
        <Metric label="Total requests" value={result.totalRequests} />
        <Metric
          label="Acceptance rate"
          value={`${result.acceptanceRate.toFixed(1)}%`}
          testId="acceptance-rate"
        />
      </div>

      <h4 style={{ fontSize: "14px", margin: "20px 0 10px" }}>
        Request timeline
      </h4>

      <div
        data-testid="request-results"
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "8px",
          maxHeight: "360px",
          overflowY: "auto",
        }}
      >
        {result.requests.map((request) => (
          <div
            key={request.id}
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: "10px",
              padding: "9px 10px",
              borderRadius: "7px",
              background: request.allowed ? "#123329" : "#3a2028",
              border: `1px solid ${request.allowed ? "#1e5945" : "#71333e"}`,
            }}
          >
            <div style={{ minWidth: 0 }}>
              <strong style={{ fontSize: "12px" }}>{request.id}</strong>
              <div
                style={{
                  color: "#aeb8c7",
                  fontSize: "11px",
                  marginTop: "4px",
                }}
              >
                {request.timestamp} ms
              </div>
              <div
                style={{
                  color: "#aeb8c7",
                  fontSize: "11px",
                  marginTop: "4px",
                  overflowWrap: "anywhere",
                }}
              >
                {request.reason}
              </div>
            </div>

            <span
              style={{
                color: request.allowed ? "#6ee7b7" : "#fca5a5",
                fontSize: "11px",
                fontWeight: 700,
                flexShrink: 0,
              }}
            >
              {request.allowed ? "ACCEPTED" : "REJECTED"}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}

export function App() {
  const [config, setConfig] = useState(DEFAULT_CONFIG);
  const [results, setResults] = useState(null);
  const [error, setError] = useState("");

  const handleConfigChange = (key, value) => {
    setConfig((current) => ({
      ...current,
      [key]: value,
    }));

    setResults(null);
    setError("");
  };

  const handleSimulate = () => {
    try {
      const nextResults = simulateRateLimits(config);
      setResults(nextResults);
      setError("");
    } catch (simulationError) {
      setResults(null);
      setError(simulationError.message);
    }
  };

  const handleReset = () => {
    setConfig({ ...DEFAULT_CONFIG });
    setResults(null);
    setError("");
  };

  const panelStyle = {
    background: "#111827",
    border: "1px solid #263244",
    borderRadius: "12px",
    padding: "20px",
  };

  return (
    <main
      data-testid="api-rate-limit-simulator"
      style={{
        minHeight: "100vh",
        background: "#080d18",
        color: "#e5e7eb",
        padding: "32px 16px",
        boxSizing: "border-box",
        fontFamily: "Inter, system-ui, sans-serif",
      }}
    >
      <div style={{ maxWidth: "1200px", margin: "0 auto" }}>
        <header style={{ marginBottom: "28px" }}>
          <div
            style={{
              color: "#38bdf8",
              fontSize: "12px",
              fontWeight: 700,
              letterSpacing: "2px",
              marginBottom: "10px",
            }}
          >
            API PERFORMANCE LAB
          </div>

          <h1 style={{ fontSize: "30px", margin: "0 0 10px" }}>
            API Rate Limit Simulator
          </h1>

          <p style={{ color: "#9ca3af", lineHeight: 1.6, margin: 0 }}>
            Configure incoming traffic and compare how three rate-limiting
            algorithms handle the same requests.
          </p>
        </header>

        <section style={{ ...panelStyle, marginBottom: "22px" }}>
          <h2 style={{ fontSize: "18px", margin: "0 0 6px" }}>
            Traffic configuration
          </h2>

          <p
            style={{
              color: "#9ca3af",
              fontSize: "13px",
              margin: "0 0 18px",
            }}
          >
            The first request arrives at 0 ms. Each following request arrives
            after the configured interval.
          </p>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
              gap: "16px",
            }}
          >
            {FIELD_OPTIONS.map((field) => (
              <label
                key={field.key}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "8px",
                  color: "#d1d5db",
                  fontSize: "13px",
                  fontWeight: 600,
                }}
              >
                {field.label}
                <input
                  type="number"
                  data-testid={field.testId}
                  min={field.min}
                  max={field.max}
                  step={field.step}
                  value={config[field.key]}
                  onChange={(event) =>
                    handleConfigChange(field.key, event.target.value)
                  }
                  style={{
                    width: "100%",
                    boxSizing: "border-box",
                    background: "#0b1220",
                    color: "#e5e7eb",
                    border: "1px solid #374151",
                    borderRadius: "8px",
                    padding: "11px",
                    fontSize: "14px",
                  }}
                />
              </label>
            ))}
          </div>

          {error && (
            <p
              role="alert"
              style={{
                color: "#fca5a5",
                fontSize: "13px",
                margin: "16px 0 0",
              }}
            >
              {error}
            </p>
          )}

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "10px",
              marginTop: "20px",
            }}
          >
            <button
              type="button"
              data-testid="simulate-button"
              onClick={handleSimulate}
              style={{
                background: "#0284c7",
                color: "#fff",
                border: 0,
                borderRadius: "8px",
                padding: "11px 18px",
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              Simulate traffic
            </button>

            <button
              type="button"
              data-testid="reset-button"
              onClick={handleReset}
              style={{
                background: "#273449",
                color: "#e5e7eb",
                border: 0,
                borderRadius: "8px",
                padding: "11px 18px",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Reset
            </button>
          </div>
        </section>

        {!results && (
          <section
            data-testid="simulation-empty-state"
            style={{
              ...panelStyle,
              textAlign: "center",
              padding: "36px 20px",
            }}
          >
            <h2 style={{ fontSize: "17px", margin: "0 0 8px" }}>
              Ready to simulate
            </h2>
            <p
              style={{
                color: "#9ca3af",
                fontSize: "13px",
                margin: 0,
              }}
            >
              Configure your traffic and run the simulation to compare the three
              algorithms.
            </p>
          </section>
        )}

        {results && (
          <section data-testid="simulation-results">
            <h2 style={{ fontSize: "20px", margin: "0 0 16px" }}>
              Simulation comparison
            </h2>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
                gap: "16px",
                alignItems: "start",
              }}
            >
              <AlgorithmResults
                testId="fixed-window-results"
                title="Fixed Window"
                description="Counts accepted requests inside fixed intervals. The counter resets at each window boundary."
                result={results.fixedWindow}
              />

              <AlgorithmResults
                testId="sliding-window-results"
                title="Sliding Window"
                description="Counts accepted requests in the rolling interval before each incoming request."
                result={results.slidingWindow}
              />

              <AlgorithmResults
                testId="token-bucket-results"
                title="Token Bucket"
                description="Consumes one token per accepted request and replenishes tokens over elapsed time."
                result={results.tokenBucket}
              />
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
