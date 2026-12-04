import { useEffect, useMemo, useState } from "react";

const CACHE_PREFIX = "app-cache:";

function readCacheEntries() {
  const entries = [];

  try {
    for (let index = 0; index < localStorage.length; index += 1) {
      const key = localStorage.key(index);

      if (!key || !key.startsWith(CACHE_PREFIX)) {
        continue;
      }

      const rawValue = localStorage.getItem(key) ?? "";
      let displayValue = rawValue;

      try {
        displayValue = JSON.stringify(JSON.parse(rawValue), null, 2);
      } catch {
        // Preserve and display non-JSON cache values as plain text.
      }

      entries.push({
        key,
        rawValue,
        displayValue,
        size: new Blob([rawValue]).size,
      });
    }
  } catch {
    return [];
  }

  return entries.sort((a, b) => a.key.localeCompare(b.key));
}

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function App() {
  const [entries, setEntries] = useState(() => readCacheEntries());
  const [search, setSearch] = useState("");
  const [selectedKeys, setSelectedKeys] = useState([]);

  useEffect(() => {
    const refresh = () => setEntries(readCacheEntries());

    window.addEventListener("storage", refresh);
    return () => window.removeEventListener("storage", refresh);
  }, []);

  const filteredEntries = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return entries;

    return entries.filter((entry) => entry.key.toLowerCase().includes(query));
  }, [entries, search]);

  const visibleKeys = filteredEntries.map((entry) => entry.key);
  const selectedVisibleCount = visibleKeys.filter((key) =>
    selectedKeys.includes(key),
  ).length;

  const allVisibleSelected =
    visibleKeys.length > 0 && selectedVisibleCount === visibleKeys.length;

  function toggleEntry(key) {
    setSelectedKeys((current) =>
      current.includes(key)
        ? current.filter((item) => item !== key)
        : [...current, key],
    );
  }

  function toggleSelectAll() {
    setSelectedKeys((current) => {
      if (allVisibleSelected) {
        return current.filter((key) => !visibleKeys.includes(key));
      }

      return [...new Set([...current, ...visibleKeys])];
    });
  }

  function removeSelected() {
    const keysToRemove = selectedKeys.filter((key) =>
      key.startsWith(CACHE_PREFIX),
    );

    if (keysToRemove.length === 0) return;

    keysToRemove.forEach((key) => localStorage.removeItem(key));

    setEntries(readCacheEntries());
    setSelectedKeys([]);
  }

  const totalSize = entries.reduce((sum, entry) => sum + entry.size, 0);

  return (
    <main
      data-testid="cache-inspector"
      style={{
        maxWidth: 960,
        margin: "40px auto",
        padding: 24,
        fontFamily: "Arial, sans-serif",
        color: "#172033",
      }}
    >
      <header style={{ marginBottom: 24 }}>
        <p style={{ color: "#64748b", marginBottom: 6 }}>APPLICATION STORAGE</p>
        <h1 style={{ margin: "0 0 8px" }}>Cache Inspection Console</h1>
        <p style={{ color: "#64748b", margin: 0 }}>
          Inspect and manage application-owned browser cache entries.
        </p>
      </header>

      <section
        aria-label="Cache summary"
        style={{
          display: "flex",
          gap: 16,
          flexWrap: "wrap",
          marginBottom: 20,
        }}
      >
        <div>
          <strong data-testid="cache-entry-count">{entries.length}</strong>
          <div style={{ color: "#64748b", fontSize: 13 }}>Total entries</div>
        </div>
        <div>
          <strong>{formatBytes(totalSize)}</strong>
          <div style={{ color: "#64748b", fontSize: 13 }}>Total size</div>
        </div>
        <div>
          <strong>{selectedKeys.length}</strong>
          <div style={{ color: "#64748b", fontSize: 13 }}>Selected</div>
        </div>
      </section>

      <section>
        <label
          htmlFor="cache-search"
          style={{ display: "block", marginBottom: 8 }}
        >
          Search cache keys
        </label>
        <input
          id="cache-search"
          data-testid="cache-search"
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Filter by cache key..."
          style={{
            width: "100%",
            boxSizing: "border-box",
            padding: 12,
            border: "1px solid #cbd5e1",
            borderRadius: 8,
            marginBottom: 16,
          }}
        />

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
          <label>
            <input
              type="checkbox"
              data-testid="cache-select-all"
              checked={allVisibleSelected}
              disabled={filteredEntries.length === 0}
              onChange={toggleSelectAll}
            />{" "}
            Select visible entries
          </label>

          <button
            type="button"
            data-testid="cache-remove-selected"
            disabled={selectedKeys.length === 0}
            onClick={removeSelected}
            style={{
              padding: "10px 14px",
              border: 0,
              borderRadius: 8,
              background: selectedKeys.length ? "#b91c1c" : "#cbd5e1",
              color: "white",
              cursor: selectedKeys.length ? "pointer" : "not-allowed",
            }}
          >
            Remove selected ({selectedKeys.length})
          </button>
        </div>

        <div
          data-testid="cache-entry-list"
          style={{ display: "grid", gap: 10 }}
        >
          {entries.length === 0 ? (
            <p role="status">No application cache entries found.</p>
          ) : filteredEntries.length === 0 ? (
            <p role="status">No cache entries match your search.</p>
          ) : (
            filteredEntries.map((entry) => (
              <article
                key={entry.key}
                data-testid="cache-entry"
                style={{
                  border: "1px solid #e2e8f0",
                  borderRadius: 10,
                  padding: 14,
                  background: "#f8fafc",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    gap: 10,
                  }}
                >
                  <input
                    type="checkbox"
                    aria-label={`Select ${entry.key}`}
                    checked={selectedKeys.includes(entry.key)}
                    onChange={() => toggleEntry(entry.key)}
                  />
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <strong style={{ overflowWrap: "anywhere" }}>
                      {entry.key}
                    </strong>
                    <div
                      style={{
                        color: "#64748b",
                        fontSize: 12,
                        margin: "5px 0 8px",
                      }}
                    >
                      {formatBytes(entry.size)}
                    </div>
                    <pre
                      style={{
                        whiteSpace: "pre-wrap",
                        overflowWrap: "anywhere",
                        margin: 0,
                        fontSize: 13,
                        color: "#334155",
                      }}
                    >
                      {entry.displayValue}
                    </pre>
                  </div>
                </div>
              </article>
            ))
          )}
        </div>

        {filteredEntries.length > 0 && (
          <p style={{ color: "#64748b", fontSize: 13 }}>
            Showing {filteredEntries.length} of {entries.length} entries
          </p>
        )}
      </section>
    </main>
  );
}
