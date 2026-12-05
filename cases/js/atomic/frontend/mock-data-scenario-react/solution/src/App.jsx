import { useState } from "react";

const INITIAL_SCENARIOS = [
  {
    id: "list-users",
    name: "List users",
    method: "GET",
    path: "/api/users",
    status: 200,
    responseMode: "collection",
  },
  {
    id: "get-first-user",
    name: "Get first user",
    method: "GET",
    path: "/api/users/1",
    status: 200,
    responseMode: "first",
  },
  {
    id: "empty-users",
    name: "Empty users",
    method: "GET",
    path: "/api/users/empty",
    status: 200,
    responseMode: "empty",
  },
  {
    id: "service-error",
    name: "Service error",
    method: "GET",
    path: "/api/status",
    status: 503,
    responseMode: "error",
  },
];

const NAMES = [
  "Alex Morgan",
  "Jordan Lee",
  "Taylor Smith",
  "Casey Brown",
  "Riley Davis",
  "Jamie Wilson",
  "Morgan Clark",
  "Avery Taylor",
];

const ROLES = ["admin", "editor", "viewer"];
const METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE"];
const RESPONSE_MODES = ["collection", "first", "empty", "error"];

const styles = {
  page: {
    maxWidth: 1000,
    margin: "0 auto",
    padding: 24,
    color: "#172033",
    fontFamily: "Arial, sans-serif",
  },
  description: {
    color: "#64748b",
    lineHeight: 1.5,
  },
  field: {
    display: "flex",
    flexDirection: "column",
    gap: 7,
    marginBottom: 16,
  },
  input: {
    boxSizing: "border-box",
    width: "100%",
    padding: 11,
    border: "1px solid #cbd5e1",
    borderRadius: 7,
    fontSize: 14,
  },
  textarea: {
    boxSizing: "border-box",
    width: "100%",
    minHeight: 220,
    padding: 12,
    border: "1px solid #cbd5e1",
    borderRadius: 8,
    fontFamily: "monospace",
    fontSize: 13,
    resize: "vertical",
  },
  button: {
    padding: "11px 18px",
    border: 0,
    borderRadius: 7,
    background: "#1d4ed8",
    color: "#fff",
    fontWeight: 600,
    cursor: "pointer",
  },
  error: {
    marginTop: 16,
    padding: 13,
    borderRadius: 8,
    background: "#fef2f2",
    color: "#b91c1c",
  },
  section: {
    marginTop: 28,
  },
  record: {
    padding: 12,
    border: "1px solid #e2e8f0",
    borderRadius: 8,
    marginBottom: 9,
    background: "#fff",
  },
  code: {
    fontFamily: "monospace",
    fontSize: 13,
    overflowWrap: "anywhere",
  },
  scenario: {
    padding: 16,
    border: "1px solid #e2e8f0",
    borderRadius: 8,
    marginBottom: 12,
  },
  metadata: {
    display: "flex",
    flexWrap: "wrap",
    gap: 12,
    color: "#64748b",
    fontSize: 13,
  },
  response: {
    padding: 12,
    borderRadius: 7,
    background: "#f8fafc",
    overflowX: "auto",
    whiteSpace: "pre-wrap",
    overflowWrap: "anywhere",
    fontSize: 12,
  },
};

function createRandom(seed) {
  let state = 2166136261;

  for (let index = 0; index < seed.length; index += 1) {
    state ^= seed.charCodeAt(index);
    state = Math.imul(state, 16777619);
  }

  return function random() {
    state += 0x6d2b79f5;
    let value = state;

    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);

    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function generateDataset(seed, count) {
  const random = createRandom(seed);

  return Array.from({ length: count }, (_, index) => {
    const name = NAMES[Math.floor(random() * NAMES.length)];
    const role = ROLES[Math.floor(random() * ROLES.length)];
    const active = random() >= 0.5;
    const suffix = Math.floor(random() * 0x100000000)
      .toString(16)
      .padStart(8, "0");

    return {
      id: index + 1,
      name,
      email: `user${index + 1}-${suffix}@example.test`,
      role,
      active,
    };
  });
}

function validateScenarios(input) {
  let parsed;

  try {
    parsed = JSON.parse(input);
  } catch {
    throw new Error("Invalid scenario JSON. Enter a valid JSON array.");
  }

  if (!Array.isArray(parsed)) {
    throw new Error("Scenario definitions must be a JSON array.");
  }

  const ids = new Set();

  parsed.forEach((scenario, index) => {
    const position = `Scenario at index ${index}`;

    if (!scenario || typeof scenario !== "object" || Array.isArray(scenario)) {
      throw new Error(`${position} must be an object.`);
    }

    if (typeof scenario.id !== "string" || !scenario.id.trim()) {
      throw new Error(`${position} must have a non-empty ID.`);
    }

    if (ids.has(scenario.id)) {
      throw new Error(`Duplicate scenario ID "${scenario.id}".`);
    }

    ids.add(scenario.id);

    if (typeof scenario.name !== "string" || !scenario.name.trim()) {
      throw new Error(`Scenario "${scenario.id}" must have a name.`);
    }

    if (!METHODS.includes(scenario.method)) {
      throw new Error(
        `Scenario "${scenario.id}" has an unsupported HTTP method.`,
      );
    }

    if (
      typeof scenario.path !== "string" ||
      !scenario.path.startsWith("/") ||
      scenario.path.startsWith("//")
    ) {
      throw new Error(
        `Scenario "${scenario.id}" must have an absolute path beginning with "/".`,
      );
    }

    if (
      !Number.isInteger(scenario.status) ||
      scenario.status < 100 ||
      scenario.status > 599
    ) {
      throw new Error(`Scenario "${scenario.id}" has an invalid HTTP status.`);
    }

    if (!RESPONSE_MODES.includes(scenario.responseMode)) {
      throw new Error(
        `Scenario "${scenario.id}" has an unsupported response mode.`,
      );
    }
  });

  return parsed.map((scenario) => ({ ...scenario }));
}

function resolveResponse(scenario, dataset) {
  switch (scenario.responseMode) {
    case "collection":
      return dataset;

    case "first":
      return dataset[0] ?? null;

    case "empty":
      return [];

    case "error":
      return { error: "Mock scenario error" };

    default:
      return null;
  }
}

function createPreviews(scenarios, dataset) {
  return scenarios.map((scenario) => ({
    ...scenario,
    response: resolveResponse(scenario, dataset),
  }));
}

export function App() {
  const [seed, setSeed] = useState("mitii-benchmark-42");
  const [count, setCount] = useState("5");
  const [scenarioInput, setScenarioInput] = useState(
    JSON.stringify(INITIAL_SCENARIOS, null, 2),
  );
  const [results, setResults] = useState(null);
  const [error, setError] = useState("");

  function handleGenerate() {
    try {
      const normalizedSeed = seed.trim();

      if (!normalizedSeed) {
        throw new Error("Seed must not be empty.");
      }

      if (count.trim() === "") {
        throw new Error("Record count is required.");
      }

      const recordCount = Number(count);

      if (
        !Number.isInteger(recordCount) ||
        recordCount < 1 ||
        recordCount > 100
      ) {
        throw new Error("Record count must be an integer from 1 to 100.");
      }

      const scenarios = validateScenarios(scenarioInput);
      const dataset = generateDataset(normalizedSeed, recordCount);
      const previews = createPreviews(scenarios, dataset);

      setResults({
        seed: normalizedSeed,
        dataset,
        previews,
      });
      setError("");
    } catch (err) {
      setResults(null);
      setError(
        err instanceof Error ? err.message : "Unable to generate mock data.",
      );
    }
  }

  return (
    <main style={styles.page} data-testid="mock-scenario-builder">
      <h1>Deterministic Mock Scenario Builder</h1>

      <p style={styles.description}>
        Generate repeatable mock datasets and preview reusable API response
        scenarios using a fixed seed.
      </p>

      <label style={styles.field}>
        <strong>Dataset seed</strong>
        <input
          style={styles.input}
          data-testid="seed-input"
          aria-label="Dataset seed"
          value={seed}
          onChange={(event) => setSeed(event.target.value)}
        />
      </label>

      <label style={styles.field}>
        <strong>Record count (1–100)</strong>
        <input
          style={styles.input}
          type="number"
          min="1"
          max="100"
          step="1"
          data-testid="record-count"
          aria-label="Record count"
          value={count}
          onChange={(event) => setCount(event.target.value)}
        />
      </label>

      <label style={styles.field}>
        <strong>Reusable API scenarios (JSON)</strong>
        <textarea
          style={styles.textarea}
          data-testid="scenarios-input"
          aria-label="Reusable API scenarios"
          spellCheck="false"
          value={scenarioInput}
          onChange={(event) => setScenarioInput(event.target.value)}
        />
      </label>

      <button
        type="button"
        style={styles.button}
        data-testid="generate-mocks"
        onClick={handleGenerate}
      >
        Generate dataset and scenarios
      </button>

      {error && (
        <div role="alert" style={styles.error} data-testid="generation-error">
          {error}
        </div>
      )}

      {results && (
        <section style={styles.section} data-testid="generation-results">
          <h2>Generated dataset</h2>
          <p style={styles.description}>
            Seed: <strong>{results.seed}</strong> · Records:{" "}
            <strong>{results.dataset.length}</strong>
          </p>

          <div data-testid="generated-dataset">
            {results.dataset.map((record) => (
              <article
                key={record.id}
                style={styles.record}
                data-testid="dataset-record"
              >
                <strong>
                  #{record.id} — {record.name}
                </strong>
                <div style={styles.code}>{record.email}</div>
                <div style={styles.metadata}>
                  <span>Role: {record.role}</span>
                  <span>Active: {String(record.active)}</span>
                </div>
              </article>
            ))}
          </div>

          <section style={styles.section} data-testid="scenario-previews">
            <h2>API scenario previews</h2>

            {results.previews.length === 0 ? (
              <p>No scenarios defined.</p>
            ) : (
              results.previews.map((scenario) => (
                <article
                  key={scenario.id}
                  style={styles.scenario}
                  data-testid="scenario-preview"
                >
                  <h3 data-testid="scenario-name">{scenario.name}</h3>

                  <div style={styles.metadata}>
                    <strong data-testid="scenario-method">
                      {scenario.method}
                    </strong>
                    <span style={styles.code} data-testid="scenario-path">
                      {scenario.path}
                    </span>
                    <span>
                      Status:{" "}
                      <strong data-testid="scenario-status">
                        {scenario.status}
                      </strong>
                    </span>
                  </div>

                  <h4>Response body</h4>
                  <pre style={styles.response} data-testid="scenario-response">
                    {JSON.stringify(scenario.response, null, 2)}
                  </pre>
                </article>
              ))
            )}
          </section>
        </section>
      )}
    </main>
  );
}
