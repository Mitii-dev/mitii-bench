import React, { useEffect, useSyncExternalStore, useState } from "react";

const CACHE_TTL = 3000;
const REQUEST_DELAY = 150;
const MAX_RETRIES = 2;
const CACHE_KEYS = ["users", "projects"];

const RESOURCE_DATA = {
  users: [
    { id: 1, name: "Avery Johnson", role: "Administrator" },
    { id: 2, name: "Morgan Lee", role: "Editor" },
    { id: 3, name: "Taylor Smith", role: "Viewer" },
  ],
  projects: [
    { id: 1, name: "Website Redesign", status: "In progress" },
    { id: 2, name: "Mobile Application", status: "Planning" },
    { id: 3, name: "Analytics Platform", status: "Completed" },
  ],
};

const cache = new Map();
const failureBudget = new Map();
const requestCounts = new Map();

function createSnapshot() {
  return {
    data: null,
    error: null,
    status: "idle",
    updatedAt: 0,
    requestCount: 0,
    attempt: 0,
  };
}

function getRecord(key) {
  if (!cache.has(key)) {
    cache.set(key, {
      snapshot: createSnapshot(),
      listeners: new Set(),
      promise: null,
      generation: 0,
    });
  }

  return cache.get(key);
}

function notify(record) {
  for (const listener of record.listeners) {
    listener();
  }
}

function updateSnapshot(record, updates) {
  record.snapshot = {
    ...record.snapshot,
    ...updates,
  };

  notify(record);
}

function subscribe(key, listener) {
  const record = getRecord(key);
  record.listeners.add(listener);

  return () => {
    record.listeners.delete(listener);
  };
}

function getSnapshot(key) {
  return getRecord(key).snapshot;
}

function isFresh(snapshot, now = Date.now()) {
  return Boolean(
    snapshot.data &&
    snapshot.updatedAt > 0 &&
    now - snapshot.updatedAt < CACHE_TTL,
  );
}

function simulateRequest(key) {
  const nextCount = (requestCounts.get(key) ?? 0) + 1;
  requestCounts.set(key, nextCount);

  const record = getRecord(key);

  updateSnapshot(record, {
    requestCount: nextCount,
  });

  return new Promise((resolve, reject) => {
    window.setTimeout(() => {
      const remainingFailures = failureBudget.get(key) ?? 0;

      if (remainingFailures > 0) {
        failureBudget.set(key, remainingFailures - 1);
        reject(new Error(`Request failed for ${key}.`));
        return;
      }

      resolve(RESOURCE_DATA[key].map((item) => ({ ...item })));
    }, REQUEST_DELAY);
  });
}

function wait(ms) {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

function fetchResource(key, options = {}) {
  const { force = false } = options;
  const record = getRecord(key);
  const current = record.snapshot;

  if (record.promise) {
    return record.promise;
  }

  if (!force && isFresh(current)) {
    return Promise.resolve(current.data);
  }

  const generation = record.generation;

  updateSnapshot(record, {
    status: current.data ? "refreshing" : "loading",
    error: null,
    attempt: 0,
  });

  const request = (async () => {
    for (let attempt = 0; attempt <= MAX_RETRIES; attempt += 1) {
      if (generation !== record.generation) return null;

      updateSnapshot(record, {
        attempt: attempt + 1,
      });

      try {
        const data = await simulateRequest(key);

        if (generation !== record.generation) return null;

        updateSnapshot(record, {
          data,
          error: null,
          status: "success",
          updatedAt: Date.now(),
          attempt: attempt + 1,
        });

        return data;
      } catch (error) {
        if (generation !== record.generation) return null;

        if (attempt < MAX_RETRIES) {
          await wait(150 * (attempt + 1));
        } else {
          updateSnapshot(record, {
            error: error.message,
            status: "error",
            attempt: attempt + 1,
          });
        }
      }
    }

    return null;
  })();

  record.promise = request;

  request.finally(() => {
    if (record.promise === request) {
      record.promise = null;
    }
  });

  return request;
}

function invalidateResource(key) {
  const record = getRecord(key);

  // Invalidate any in-flight result so it cannot overwrite a newer request.
  record.generation += 1;
  record.promise = null;

  updateSnapshot(record, {
    status: record.snapshot.data ? "stale" : "idle",
    updatedAt: 0,
    error: null,
    attempt: 0,
  });
}

function simulateFailures(key, count = 3) {
  failureBudget.set(key, count);
}

function getRequestCount(key) {
  return requestCounts.get(key) ?? 0;
}

export function __resetResourceCacheForTests() {
  cache.clear();
  failureBudget.clear();
  requestCounts.clear();
}

function useResource(key) {
  const snapshot = useSyncExternalStore(
    (listener) => subscribe(key, listener),
    () => getSnapshot(key),
    () => getSnapshot(key),
  );

  useEffect(() => {
    const current = getSnapshot(key);

    if (!current.data || !isFresh(current)) {
      fetchResource(key);
    }
  }, [key]);

  return snapshot;
}

function Consumer({ name, resourceKey }) {
  const resource = useResource(resourceKey);

  return (
    <section data-testid={`consumer-${name}`} style={styles.consumer}>
      <div style={styles.consumerHeading}>
        <strong>
          {name === "primary" ? "Primary consumer" : "Secondary consumer"}
        </strong>
        <span style={styles.smallText}>Shared cache</span>
      </div>

      {resource.data ? (
        <ul style={styles.dataList} data-testid="resource-data">
          {resource.data.map((item) => (
            <li key={item.id} style={styles.dataItem}>
              <strong>{item.name}</strong>
              <span style={styles.smallText}>{item.role ?? item.status}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p style={styles.smallText}>
          {resource.status === "error"
            ? "No cached data available."
            : "Waiting for resource data..."}
        </p>
      )}
    </section>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    boxSizing: "border-box",
    padding: 28,
    background: "#101827",
    color: "#e7edf6",
    fontFamily: "Inter, system-ui, sans-serif",
  },
  container: {
    maxWidth: 900,
    margin: "0 auto",
  },
  card: {
    background: "#19263a",
    border: "1px solid #30435c",
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
  },
  muted: {
    color: "#9aacc2",
    fontSize: 13,
  },
  buttons: {
    display: "flex",
    flexWrap: "wrap",
    gap: 10,
  },
  activeButton: {
    background: "#245b82",
    borderColor: "#65b8ed",
  },
  consumers: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
    gap: 12,
  },
  consumer: {
    minWidth: 0,
    background: "#111e30",
    border: "1px solid #30435c",
    borderRadius: 9,
    padding: 14,
  },
  consumerHeading: {
    display: "flex",
    justifyContent: "space-between",
    gap: 8,
    alignItems: "center",
    fontSize: 13,
  },
  smallText: {
    color: "#9aacc2",
    fontSize: 12,
  },
  dataList: {
    listStyle: "none",
    padding: 0,
    margin: "14px 0 0",
  },
  dataItem: {
    display: "flex",
    flexDirection: "column",
    gap: 4,
    padding: "10px 0",
    borderBottom: "1px solid #2a3b51",
    fontSize: 13,
  },
  status: {
    padding: 12,
    borderRadius: 8,
    background: "#20364b",
    fontSize: 13,
  },
};

export function App() {
  const [resourceKey, setResourceKey] = useState("users");
  const resource = useResource(resourceKey);

  const fresh = isFresh(resource);
  const resourceLabel = resourceKey === "users" ? "Users" : "Projects";

  function handleRefresh() {
    fetchResource(resourceKey, { force: true });
  }

  function handleInvalidate() {
    invalidateResource(resourceKey);
    fetchResource(resourceKey, { force: true });
  }

  function handleFailureSimulation() {
    simulateFailures(resourceKey, 3);
    invalidateResource(resourceKey);
    fetchResource(resourceKey, { force: true });
  }

  function handleManualRetry() {
    fetchResource(resourceKey, { force: true });
  }

  return (
    <main style={styles.page} data-testid="resource-cache">
      <div style={styles.container}>
        <header style={{ marginBottom: 24 }}>
          <p style={styles.muted}>ASYNC RESOURCE MANAGEMENT</p>
          <h1 style={{ fontSize: 30, margin: "6px 0" }}>
            Async Resource Cache
          </h1>
          <p style={styles.muted}>
            Shared requests, cache expiry, invalidation and background refresh.
          </p>
        </header>

        <section style={styles.card}>
          <p style={styles.muted}>SELECT RESOURCE</p>
          <div style={styles.buttons}>
            {CACHE_KEYS.map((key) => (
              <button
                key={key}
                type="button"
                data-testid={`select-${key}`}
                aria-pressed={resourceKey === key}
                onClick={() => setResourceKey(key)}
                style={{
                  ...styles.button,
                  ...(resourceKey === key ? styles.activeButton : {}),
                }}
              >
                {key === "users" ? "Users" : "Projects"}
              </button>
            ))}
          </div>
        </section>

        <section style={styles.card}>
          <p style={styles.muted}>CURRENT RESOURCE</p>
          <h2 style={{ margin: "4px 0 16px", fontSize: 23 }}>
            {resourceLabel}
          </h2>

          <div
            data-testid="resource-status"
            role="status"
            style={{ marginBottom: 14, fontSize: 14 }}
          >
            Status: <strong>{resource.status}</strong>
            {resource.status === "refreshing" && " — showing cached data"}
            {resource.status === "error" && ` — ${resource.error}`}
          </div>

          <div style={styles.buttons}>
            <button
              type="button"
              data-testid="refresh-resource"
              onClick={handleRefresh}
              style={styles.button}
            >
              Refresh now
            </button>

            <button
              type="button"
              data-testid="invalidate-resource"
              onClick={handleInvalidate}
              style={styles.button}
            >
              Invalidate cache
            </button>

            <button
              type="button"
              data-testid="fail-next-request"
              onClick={handleFailureSimulation}
              style={styles.button}
            >
              Simulate 3 failures
            </button>

            {resource.status === "error" && (
              <button
                type="button"
                data-testid="retry-resource"
                onClick={handleManualRetry}
                style={styles.button}
              >
                Retry manually
              </button>
            )}
          </div>
        </section>

        <section style={styles.card}>
          <h2 style={{ fontSize: 18, marginTop: 0 }}>Shared consumers</h2>
          <p style={styles.muted}>
            Both consumers subscribe to the same cache entry for {resourceLabel}
            .
          </p>

          <div style={styles.consumers}>
            <Consumer name="primary" resourceKey={resourceKey} />
            <Consumer name="secondary" resourceKey={resourceKey} />
          </div>
        </section>

        <section style={styles.card}>
          <h2 style={{ fontSize: 18, marginTop: 0 }}>Cache metrics</h2>

          <div style={{ display: "grid", gap: 10, fontSize: 14 }}>
            <div data-testid="request-count">
              Requests made: {getRequestCount(resourceKey)}
            </div>

            <div data-testid="cache-freshness">
              Cache: {resource.data ? (fresh ? "Fresh" : "Stale") : "Empty"}
              {resource.updatedAt > 0 &&
                ` · ${Math.max(0, Math.floor((Date.now() - resource.updatedAt) / 1000))}s old`}
            </div>

            <div>
              Retry attempts: {resource.attempt} / {MAX_RETRIES + 1}
            </div>

            <div>Cache lifetime: {CACHE_TTL / 1000} seconds</div>
          </div>
        </section>

        <div style={styles.status}>
          Both consumers share one cache entry. Concurrent requests for the same
          resource are deduplicated.
        </div>
      </div>
    </main>
  );
}
