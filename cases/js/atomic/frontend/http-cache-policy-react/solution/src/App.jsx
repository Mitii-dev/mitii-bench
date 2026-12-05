import { useMemo, useState } from "react";

function parseCacheControl(header) {
  const directives = {};

  header
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean)
    .forEach((part) => {
      const separator = part.indexOf("=");
      const name = (separator === -1 ? part : part.slice(0, separator))
        .trim()
        .toLowerCase();

      const value =
        separator === -1
          ? true
          : part
              .slice(separator + 1)
              .trim()
              .replace(/^"|"$/g, "");

      if (name) directives[name] = value;
    });

  const maxAgeValue = directives["max-age"];
  const maxAge =
    typeof maxAgeValue === "string" && /^\d+$/.test(maxAgeValue)
      ? Number(maxAgeValue)
      : null;

  return {
    directives,
    maxAge,
    noCache: Object.hasOwn(directives, "no-cache"),
    noStore: Object.hasOwn(directives, "no-store"),
    mustRevalidate: Object.hasOwn(directives, "must-revalidate"),
    isPublic: Object.hasOwn(directives, "public"),
    isPrivate: Object.hasOwn(directives, "private"),
  };
}

function parseNonNegativeNumber(value) {
  if (value.trim() === "") return 0;

  const number = Number(value);

  return Number.isFinite(number) && number >= 0 ? number : null;
}

function calculateFreshness(policy, ageHeader, elapsed) {
  const age = parseNonNegativeNumber(ageHeader);
  const elapsedSeconds = parseNonNegativeNumber(elapsed);

  if (age === null || elapsedSeconds === null) {
    return {
      currentAge: null,
      status: "Invalid age",
      message: "Age and elapsed time must be non-negative numbers.",
      canReuse: false,
    };
  }

  const currentAge = age + elapsedSeconds;

  if (policy.noStore) {
    return {
      currentAge,
      status: "Not cacheable",
      message: "no-store prevents this response from being stored or reused.",
      canReuse: false,
    };
  }

  if (policy.noCache) {
    return {
      currentAge,
      status: "Revalidation required",
      message: "no-cache requires successful validation before every reuse.",
      canReuse: false,
    };
  }

  if (policy.maxAge === null) {
    return {
      currentAge,
      status: "Freshness unknown",
      message: "No valid max-age directive provides a freshness lifetime.",
      canReuse: false,
    };
  }

  if (currentAge < policy.maxAge) {
    return {
      currentAge,
      status: "Fresh",
      message: "The response is within its max-age freshness lifetime.",
      canReuse: true,
    };
  }

  return {
    currentAge,
    status: policy.mustRevalidate ? "Stale — must revalidate" : "Stale",
    message: policy.mustRevalidate
      ? "A stale response cannot be reused without successful validation."
      : "The response has exceeded max-age and needs revalidation.",
    canReuse: false,
  };
}

function normalizeEtag(value) {
  const etag = value.trim();

  if (!etag) return "";

  return etag.replace(/^W\//i, "");
}

function isValidDate(value) {
  if (!value.trim()) return false;

  return Number.isFinite(Date.parse(value));
}

function evaluateRevalidation({
  cachedEtag,
  originEtag,
  cachedLastModified,
  originLastModified,
}) {
  const storedEtag = cachedEtag.trim();
  const currentEtag = originEtag.trim();

  // If-None-Match takes precedence over If-Modified-Since.
  if (storedEtag) {
    const matches =
      storedEtag === "*" ||
      (Boolean(currentEtag) &&
        normalizeEtag(storedEtag) === normalizeEtag(currentEtag));

    return {
      status: matches ? 304 : 200,
      label: matches ? "304 Not Modified" : "200 OK",
      validator: "ETag (If-None-Match)",
      message: matches
        ? "The origin representation matches the cached ETag."
        : "The origin ETag differs from the cached ETag.",
    };
  }

  if (isValidDate(cachedLastModified) && isValidDate(originLastModified)) {
    const cachedTime = Date.parse(cachedLastModified);
    const originTime = Date.parse(originLastModified);

    // HTTP dates have one-second precision.
    const matches =
      Math.floor(originTime / 1000) <= Math.floor(cachedTime / 1000);

    return {
      status: matches ? 304 : 200,
      label: matches ? "304 Not Modified" : "200 OK",
      validator: "Last-Modified (If-Modified-Since)",
      message: matches
        ? "The origin resource has not changed since the cached modification date."
        : "The origin resource has a newer modification date.",
    };
  }

  return {
    status: 200,
    label: "200 OK",
    validator: "None",
    message:
      "No usable conditional validator is available; the origin returns the full representation.",
  };
}

const fieldStyle = {
  width: "100%",
  boxSizing: "border-box",
  padding: "10px 12px",
  border: "1px solid #334155",
  borderRadius: 7,
  background: "#0f172a",
  color: "#e2e8f0",
  fontSize: 14,
};

const labelStyle = {
  display: "block",
  marginBottom: 7,
  color: "#cbd5e1",
  fontSize: 13,
  fontWeight: 600,
};

const panelStyle = {
  background: "#172033",
  border: "1px solid #29364d",
  borderRadius: 10,
  padding: 20,
  minWidth: 0,
};

function Field({ id, label, value, onChange, testId, type = "text" }) {
  return (
    <div style={{ marginBottom: 15 }}>
      <label htmlFor={id} style={labelStyle}>
        {label}
      </label>
      <input
        id={id}
        data-testid={testId}
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        style={fieldStyle}
      />
    </div>
  );
}

export function App() {
  const [cacheControl, setCacheControl] = useState("public, max-age=60");
  const [age, setAge] = useState("10");
  const [elapsed, setElapsed] = useState("20");
  const [cachedEtag, setCachedEtag] = useState('"v1"');
  const [originEtag, setOriginEtag] = useState('"v1"');
  const [cachedLastModified, setCachedLastModified] = useState(
    "Wed, 21 Oct 2015 07:28:00 GMT",
  );
  const [originLastModified, setOriginLastModified] = useState(
    "Wed, 21 Oct 2015 07:28:00 GMT",
  );
  const [revalidation, setRevalidation] = useState(null);

  const policy = useMemo(() => parseCacheControl(cacheControl), [cacheControl]);

  const freshness = useMemo(
    () => calculateFreshness(policy, age, elapsed),
    [policy, age, elapsed],
  );

  const directiveNames = Object.keys(policy.directives);

  const runRevalidation = () => {
    if (policy.noStore) return;

    if (freshness.currentAge === null) {
      setRevalidation({
        status: "Invalid",
        label: "Revalidation unavailable",
        validator: "None",
        message: "Correct the age and elapsed-time inputs before revalidating.",
      });
      return;
    }

    setRevalidation(
      evaluateRevalidation({
        cachedEtag,
        originEtag,
        cachedLastModified,
        originLastModified,
      }),
    );
  };

  const freshnessColor = freshness.status === "Fresh" ? "#86efac" : "#fbbf24";

  return (
    <main
      data-testid="http-cache-policy-simulator"
      style={{
        minHeight: "100vh",
        padding: 24,
        background: "#0b1120",
        color: "#e2e8f0",
        fontFamily: "Arial, sans-serif",
      }}
    >
      <header style={{ marginBottom: 24 }}>
        <h1 style={{ margin: "0 0 8px" }}>HTTP Cache Policy Simulator</h1>
        <p style={{ color: "#94a3b8", fontSize: 14 }}>
          Explore response freshness, cache directives, and conditional
          revalidation.
        </p>
      </header>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
          gap: 18,
          alignItems: "start",
        }}
      >
        <section style={panelStyle}>
          <h2 style={{ marginTop: 0, fontSize: 18 }}>Cache Policy</h2>

          <Field
            id="cache-control"
            label="Cache-Control"
            value={cacheControl}
            onChange={setCacheControl}
            testId="cache-control-input"
          />

          <Field
            id="age"
            label="Age (seconds)"
            value={age}
            onChange={setAge}
            testId="age-input"
            type="number"
          />

          <Field
            id="elapsed"
            label="Elapsed Since Stored (seconds)"
            value={elapsed}
            onChange={setElapsed}
            testId="elapsed-input"
            type="number"
          />

          <h3 style={{ fontSize: 15 }}>Parsed Directives</h3>
          <div
            data-testid="cache-directives"
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 7,
              minHeight: 30,
            }}
          >
            {directiveNames.length ? (
              directiveNames.map((name) => (
                <span
                  key={name}
                  style={{
                    padding: "5px 9px",
                    borderRadius: 12,
                    background: "#263954",
                    color: "#bfdbfe",
                    fontSize: 12,
                  }}
                >
                  {name}
                  {policy.directives[name] !== true
                    ? `=${policy.directives[name]}`
                    : ""}
                </span>
              ))
            ) : (
              <span style={{ color: "#94a3b8", fontSize: 13 }}>
                No directives
              </span>
            )}
          </div>

          <div
            style={{
              marginTop: 20,
              padding: 14,
              borderRadius: 8,
              background: "#0b1120",
            }}
          >
            <div style={{ color: "#94a3b8", fontSize: 12 }}>
              Calculated current age
            </div>
            <strong
              data-testid="current-age"
              style={{ display: "block", fontSize: 25, marginTop: 5 }}
            >
              {freshness.currentAge === null
                ? "Invalid"
                : `${freshness.currentAge} seconds`}
            </strong>

            <div style={{ marginTop: 14, color: "#94a3b8", fontSize: 12 }}>
              Freshness state
            </div>
            <strong
              data-testid="freshness-status"
              style={{
                display: "block",
                marginTop: 5,
                color: freshnessColor,
              }}
            >
              {freshness.status}
            </strong>
            <p style={{ color: "#cbd5e1", fontSize: 13, lineHeight: 1.5 }}>
              {freshness.message}
            </p>
          </div>
        </section>

        <section style={panelStyle}>
          <h2 style={{ marginTop: 0, fontSize: 18 }}>Cache Validators</h2>

          <Field
            id="cached-etag"
            label="Cached ETag"
            value={cachedEtag}
            onChange={setCachedEtag}
            testId="etag-input"
          />

          <Field
            id="origin-etag"
            label="Current Origin ETag"
            value={originEtag}
            onChange={setOriginEtag}
            testId="origin-etag-input"
          />

          <Field
            id="cached-last-modified"
            label="Cached Last-Modified"
            value={cachedLastModified}
            onChange={setCachedLastModified}
            testId="last-modified-input"
          />

          <Field
            id="origin-last-modified"
            label="Current Origin Last-Modified"
            value={originLastModified}
            onChange={setOriginLastModified}
            testId="origin-last-modified-input"
          />

          <button
            type="button"
            data-testid="revalidate-cache"
            onClick={runRevalidation}
            disabled={policy.noStore}
            style={{
              padding: "10px 15px",
              border: 0,
              borderRadius: 7,
              background: policy.noStore ? "#475569" : "#0f766e",
              color: "#fff",
              fontWeight: 600,
              cursor: policy.noStore ? "not-allowed" : "pointer",
              opacity: policy.noStore ? 0.6 : 1,
            }}
          >
            Revalidate Cache
          </button>

          {policy.noStore && (
            <p role="note" style={{ color: "#fbbf24", fontSize: 13 }}>
              Revalidation is unavailable because this response uses no-store.
            </p>
          )}

          <div
            data-testid="revalidation-result"
            role="status"
            aria-live="polite"
            style={{
              marginTop: 20,
              padding: 14,
              borderRadius: 8,
              background: revalidation
                ? revalidation.status === 304
                  ? "#123b32"
                  : revalidation.status === 200
                    ? "#26334c"
                    : "#451f2a"
                : "#0b1120",
              border: "1px solid #334155",
              minHeight: 80,
            }}
          >
            {revalidation ? (
              <>
                <strong>{revalidation.label}</strong>
                <p style={{ margin: "9px 0", fontSize: 13 }}>
                  Validator: {revalidation.validator}
                </p>
                <p style={{ margin: 0, color: "#cbd5e1", fontSize: 13 }}>
                  {revalidation.message}
                </p>
              </>
            ) : (
              <span style={{ color: "#94a3b8", fontSize: 13 }}>
                Run revalidation to see the simulated origin response.
              </span>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}

