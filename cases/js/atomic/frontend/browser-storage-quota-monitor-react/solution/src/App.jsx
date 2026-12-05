import { useCallback, useEffect, useMemo, useState } from "react";

const OWNED_PREFIX = "app-data:";

function readOwnedEntries() {
  const entries = [];

  try {
    for (let index = 0; index < localStorage.length; index += 1) {
      const key = localStorage.key(index);

      if (!key || !key.startsWith(OWNED_PREFIX)) continue;

      const value = localStorage.getItem(key) ?? "";

      entries.push({
        key,
        size: new Blob([value]).size,
      });
    }
  } catch {
    return [];
  }

  return entries.sort((a, b) => a.key.localeCompare(b.key));
}

function formatBytes(value) {
  if (!Number.isFinite(value) || value < 0) return "Unavailable";
  if (value < 1024) return `${Math.round(value)} B`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KB`;
  if (value < 1024 * 1024 * 1024) {
    return `${(value / (1024 * 1024)).toFixed(1)} MB`;
  }

  return `${(value / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

function getPressure(percentage) {
  if (percentage >= 90) {
    return {
      label: "Critical",
      description:
        "Storage usage is critically high. Consider cleaning up application data.",
    };
  }

  if (percentage >= 75) {
    return {
      label: "Elevated",
      description:
        "Storage usage is elevated. Review application data for cleanup.",
    };
  }

  return {
    label: "Normal",
    description: "Storage usage is within the normal range.",
  };
}

export function App() {
  const [estimate, setEstimate] = useState(null);
  const [estimateError, setEstimateError] = useState("");
  const [loading, setLoading] = useState(false);
  const [entries, setEntries] = useState(() => readOwnedEntries());
  const [selectedKeys, setSelectedKeys] = useState([]);

  const refreshEstimate = useCallback(async () => {
    if (
      !navigator.storage ||
      typeof navigator.storage.estimate !== "function"
    ) {
      setEstimate(null);
      setEstimateError("Storage estimation is not supported by this browser.");
      return;
    }

    setLoading(true);
    setEstimateError("");

    try {
      const result = await navigator.storage.estimate();

      setEstimate({
        usage: Number.isFinite(result.usage) ? result.usage : null,
        quota: Number.isFinite(result.quota) ? result.quota : null,
      });
    } catch {
      setEstimate(null);
      setEstimateError("Unable to retrieve storage estimates. Try refreshing.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshEstimate();
  }, [refreshEstimate]);

  const usage = estimate?.usage;
  const quota = estimate?.quota;

  const validQuota =
    Number.isFinite(quota) && quota > 0 && Number.isFinite(usage);

  const percentage = validQuota
    ? Math.min(100, Math.max(0, (usage / quota) * 100))
    : null;

  const pressure = percentage === null ? null : getPressure(percentage);

  const totalOwnedSize = useMemo(
    () => entries.reduce((total, entry) => total + entry.size, 0),
    [entries],
  );

  const allSelected =
    entries.length > 0 &&
    entries.every((entry) => selectedKeys.includes(entry.key));

  function toggleEntry(key) {
    setSelectedKeys((current) =>
      current.includes(key)
        ? current.filter((item) => item !== key)
        : [...current, key],
    );
  }

  function toggleSelectAll() {
    setSelectedKeys(allSelected ? [] : entries.map((entry) => entry.key));
  }

  async function cleanupSelected() {
    const keysToRemove = selectedKeys.filter((key) =>
      key.startsWith(OWNED_PREFIX),
    );

    if (keysToRemove.length === 0) return;

    keysToRemove.forEach((key) => localStorage.removeItem(key));

    setEntries(readOwnedEntries());
    setSelectedKeys([]);

    await refreshEstimate();
  }

  return (
    <main
      data-testid="storage-monitor"
      style={{
        maxWidth: 960,
        margin: "40px auto",
        padding: 24,
        fontFamily: "Arial, sans-serif",
        color: "#172033",
      }}
    >
      <header style={{ marginBottom: 24 }}>
        <p style={{ color: "#64748b", fontSize: 12, letterSpacing: 1 }}>
          BROWSER STORAGE
        </p>
        <h1 style={{ margin: "0 0 8px" }}>Storage Quota Monitor</h1>
        <p style={{ color: "#64748b", margin: 0 }}>
          Monitor browser storage pressure and manage application-owned data.
        </p>
      </header>

      <section
        aria-label="Storage usage overview"
        style={{
          border: "1px solid #e2e8f0",
          borderRadius: 12,
          padding: 20,
          marginBottom: 24,
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 12,
            flexWrap: "wrap",
          }}
        >
          <h2 style={{ margin: 0, fontSize: 18 }}>Storage usage</h2>
          <button
            type="button"
            data-testid="storage-refresh"
            onClick={refreshEstimate}
            disabled={loading}
            style={{
              padding: "9px 14px",
              borderRadius: 8,
              border: "1px solid #cbd5e1",
              background: "white",
              cursor: loading ? "wait" : "pointer",
            }}
          >
            {loading ? "Refreshing..." : "Refresh"}
          </button>
        </div>

        {estimateError ? (
          <p role="alert" style={{ color: "#b91c1c" }}>
            {estimateError}
          </p>
        ) : (
          <>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
                gap: 16,
                margin: "20px 0",
              }}
            >
              <div>
                <strong data-testid="storage-usage">
                  {estimate
                    ? formatBytes(usage)
                    : loading
                      ? "Loading..."
                      : "Unavailable"}
                </strong>
                <div style={{ color: "#64748b", fontSize: 13 }}>Used</div>
              </div>

              <div>
                <strong data-testid="storage-quota">
                  {estimate
                    ? formatBytes(quota)
                    : loading
                      ? "Loading..."
                      : "Unavailable"}
                </strong>
                <div style={{ color: "#64748b", fontSize: 13 }}>Quota</div>
              </div>

              <div>
                <strong data-testid="storage-percentage">
                  {percentage === null
                    ? "Unavailable"
                    : `${percentage.toFixed(1)}%`}
                </strong>
                <div style={{ color: "#64748b", fontSize: 13 }}>Usage</div>
              </div>
            </div>

            <div
              role="progressbar"
              aria-label="Storage usage"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={percentage ?? 0}
              style={{
                height: 12,
                borderRadius: 20,
                background: "#e2e8f0",
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  width: `${percentage ?? 0}%`,
                  height: "100%",
                  background:
                    percentage >= 90
                      ? "#dc2626"
                      : percentage >= 75
                        ? "#d97706"
                        : "#16a34a",
                  transition: "width 0.2s ease",
                }}
              />
            </div>

            <div
              data-testid="storage-pressure"
              style={{
                marginTop: 16,
                padding: 12,
                borderRadius: 8,
                background:
                  pressure?.label === "Critical"
                    ? "#fef2f2"
                    : pressure?.label === "Elevated"
                      ? "#fffbeb"
                      : "#f0fdf4",
                color:
                  pressure?.label === "Critical"
                    ? "#991b1b"
                    : pressure?.label === "Elevated"
                      ? "#92400e"
                      : "#166534",
              }}
            >
              <strong>{pressure?.label ?? "Unavailable"}</strong>
              <p style={{ margin: "5px 0 0", fontSize: 13 }}>
                {pressure?.description ??
                  "A storage pressure estimate is unavailable."}
              </p>
            </div>
          </>
        )}
      </section>

      <section>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 12,
            flexWrap: "wrap",
            marginBottom: 12,
          }}
        >
          <div>
            <h2 style={{ margin: "0 0 5px", fontSize: 18 }}>
              Application-owned data
            </h2>
            <p style={{ margin: 0, color: "#64748b", fontSize: 13 }}>
              Only entries with the <code>app-data:</code> prefix can be
              removed.
            </p>
          </div>

          <button
            type="button"
            data-testid="cleanup-selected"
            disabled={selectedKeys.length === 0}
            onClick={cleanupSelected}
            style={{
              padding: "10px 14px",
              border: 0,
              borderRadius: 8,
              background: selectedKeys.length ? "#b91c1c" : "#cbd5e1",
              color: "white",
              cursor: selectedKeys.length ? "pointer" : "not-allowed",
            }}
          >
            Clean up selected ({selectedKeys.length})
          </button>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 12,
            marginBottom: 12,
          }}
        >
          <label>
            <input
              type="checkbox"
              data-testid="owned-select-all"
              checked={allSelected}
              disabled={entries.length === 0}
              onChange={toggleSelectAll}
            />{" "}
            Select all
          </label>

          <span data-testid="owned-entry-count">
            {entries.length} entries · {formatBytes(totalOwnedSize)}
          </span>
        </div>

        <div data-testid="owned-data-list" style={{ display: "grid", gap: 10 }}>
          {entries.length === 0 ? (
            <p role="status">No application-owned data found.</p>
          ) : (
            entries.map((entry) => (
              <article
                key={entry.key}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  padding: 14,
                  border: "1px solid #e2e8f0",
                  borderRadius: 8,
                }}
              >
                <input
                  type="checkbox"
                  aria-label={`Select ${entry.key}`}
                  checked={selectedKeys.includes(entry.key)}
                  onChange={() => toggleEntry(entry.key)}
                />
                <strong style={{ flex: 1, overflowWrap: "anywhere" }}>
                  {entry.key}
                </strong>
                <span style={{ color: "#64748b", fontSize: 13 }}>
                  {formatBytes(entry.size)}
                </span>
              </article>
            ))
          )}
        </div>
      </section>
    </main>
  );
}
