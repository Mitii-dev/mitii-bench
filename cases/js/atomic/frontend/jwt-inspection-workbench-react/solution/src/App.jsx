import React, { useState } from "react";

function decodeBase64Url(segment) {
  if (!segment || !/^[A-Za-z0-9_-]+$/.test(segment)) {
    throw new Error("Invalid or empty Base64URL segment.");
  }

  const base64 = segment.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);

  let binary;

  try {
    binary = atob(padded);
  } catch {
    throw new Error("Invalid Base64URL encoding.");
  }

  const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));

  return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
}

function decodeJsonSegment(segment, label) {
  const decoded = decodeBase64Url(segment);

  let value;

  try {
    value = JSON.parse(decoded);
  } catch {
    throw new Error(`The JWT ${label} segment contains invalid JSON.`);
  }

  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    throw new Error(`The JWT ${label} must be a JSON object.`);
  }

  return value;
}

function inspectTimeClaim(payload, claim, now) {
  if (!(claim in payload)) {
    return {
      present: false,
      value: null,
      status: "missing",
      message: `${claim} claim is not present.`,
    };
  }

  const value = payload[claim];

  if (typeof value !== "number" || !Number.isFinite(value)) {
    return {
      present: true,
      value,
      status: "invalid",
      message: `${claim} must be a numeric Unix timestamp in seconds.`,
    };
  }

  const date = new Date(value * 1000);

  if (!Number.isFinite(date.getTime())) {
    return {
      present: true,
      value,
      status: "invalid",
      message: `${claim} contains an invalid timestamp.`,
    };
  }

  if (claim === "exp") {
    const expired = value * 1000 <= now;

    return {
      present: true,
      value,
      date: date.toISOString(),
      status: expired ? "expired" : "active",
      message: expired
        ? `Token expired on ${date.toISOString()}.`
        : `Token expires on ${date.toISOString()}.`,
    };
  }

  if (claim === "nbf") {
    const notYetValid = value * 1000 > now;

    return {
      present: true,
      value,
      date: date.toISOString(),
      status: notYetValid ? "not-yet-valid" : "active",
      message: notYetValid
        ? `Token is not valid until ${date.toISOString()}.`
        : `Token became valid on ${date.toISOString()}.`,
    };
  }

  return {
    present: true,
    value,
    date: date.toISOString(),
    status: "available",
    message: `Token was issued at ${date.toISOString()}.`,
  };
}

export function inspectJwt(token, now = Date.now()) {
  const result = {
    valid: false,
    header: null,
    payload: null,
    signature: "",
    errors: [],
    warnings: [],
    claims: {
      exp: null,
      nbf: null,
      iat: null,
    },
  };

  if (typeof token !== "string" || !token.trim()) {
    result.errors.push("Enter a JWT to inspect.");
    return result;
  }

  const segments = token.trim().split(".");

  if (segments.length !== 3) {
    result.errors.push(
      `Invalid JWT structure: expected 3 segments but received ${segments.length}.`,
    );
    return result;
  }

  const [headerSegment, payloadSegment, signatureSegment] = segments;

  if (!headerSegment) {
    result.errors.push("The JWT header segment is empty.");
  }

  if (!payloadSegment) {
    result.errors.push("The JWT payload segment is empty.");
  }

  result.signature = signatureSegment;

  if (!signatureSegment) {
    result.warnings.push(
      "The JWT has an empty signature and may be an unsecured token.",
    );
  }

  if (result.errors.length) {
    return result;
  }

  try {
    result.header = decodeJsonSegment(headerSegment, "header");
  } catch (error) {
    result.errors.push(error.message);
  }

  try {
    result.payload = decodeJsonSegment(payloadSegment, "payload");
  } catch (error) {
    result.errors.push(error.message);
  }

  if (result.errors.length) {
    return result;
  }

  if (
    typeof result.header.alg === "string" &&
    result.header.alg.toLowerCase() === "none"
  ) {
    result.warnings.push(
      'The JWT uses the "none" algorithm and does not provide cryptographic signature protection.',
    );
  }

  if (
    result.header.alg !== undefined &&
    (typeof result.header.alg !== "string" || !result.header.alg.trim())
  ) {
    result.warnings.push("The JWT header has an invalid alg value.");
  }

  if (
    result.header.typ !== undefined &&
    typeof result.header.typ !== "string"
  ) {
    result.warnings.push("The JWT typ header value should be a string.");
  }

  for (const claim of ["exp", "nbf", "iat"]) {
    result.claims[claim] = inspectTimeClaim(result.payload, claim, now);

    if (result.claims[claim].status === "invalid") {
      result.warnings.push(result.claims[claim].message);
    }
  }

  if (result.claims.exp?.status === "expired") {
    result.warnings.push(result.claims.exp.message);
  }

  if (result.claims.nbf?.status === "not-yet-valid") {
    result.warnings.push(result.claims.nbf.message);
  }

  result.valid = true;

  return result;
}

const panelStyle = {
  background: "#111827",
  border: "1px solid #263244",
  borderRadius: "12px",
  padding: "20px",
};

const outputStyle = {
  background: "#0b1220",
  color: "#d1d5db",
  border: "1px solid #374151",
  borderRadius: "8px",
  padding: "14px",
  whiteSpace: "pre-wrap",
  overflowWrap: "anywhere",
  fontSize: "13px",
  lineHeight: 1.6,
};

function JsonSection({ testId, title, value }) {
  return (
    <section data-testid={testId} style={{ marginTop: "18px" }}>
      <h3 style={{ fontSize: "15px", marginBottom: "10px" }}>{title}</h3>
      <pre style={outputStyle}>{JSON.stringify(value, null, 2)}</pre>
    </section>
  );
}

function ClaimSection({ testId, title, claim }) {
  return (
    <section
      data-testid={testId}
      style={{
        background: "#0b1220",
        border: "1px solid #263244",
        borderRadius: "8px",
        padding: "12px",
      }}
    >
      <strong style={{ display: "block", marginBottom: "6px" }}>{title}</strong>
      <span style={{ color: "#9ca3af", fontSize: "13px" }}>
        {claim?.message || "Claim information unavailable."}
      </span>
    </section>
  );
}

export function App() {
  const [token, setToken] = useState("");
  const [result, setResult] = useState(null);

  const handleInspect = () => {
    setResult(inspectJwt(token));
  };

  const handleClear = () => {
    setToken("");
    setResult(null);
  };

  return (
    <main
      data-testid="jwt-inspection-workbench"
      style={{
        minHeight: "100vh",
        background: "#080d18",
        color: "#e5e7eb",
        padding: "32px 16px",
        boxSizing: "border-box",
        fontFamily: "Inter, system-ui, sans-serif",
      }}
    >
      <div style={{ maxWidth: "1000px", margin: "0 auto" }}>
        <header style={{ marginBottom: "26px" }}>
          <div
            style={{
              color: "#38bdf8",
              fontSize: "12px",
              fontWeight: 700,
              letterSpacing: "2px",
              marginBottom: "10px",
            }}
          >
            TOKEN ANALYSIS
          </div>

          <h1 style={{ fontSize: "30px", margin: "0 0 10px" }}>
            JWT Inspection Workbench
          </h1>

          <p style={{ color: "#9ca3af", lineHeight: 1.6, margin: 0 }}>
            Decode token claims, inspect expiry, and understand common JWT
            structure problems.
          </p>
        </header>

        <section style={{ ...panelStyle, marginBottom: "20px" }}>
          <label
            htmlFor="jwt-input"
            style={{
              display: "block",
              fontWeight: 600,
              marginBottom: "10px",
            }}
          >
            JSON Web Token
          </label>

          <textarea
            id="jwt-input"
            data-testid="jwt-input"
            value={token}
            onChange={(event) => {
              setToken(event.target.value);
              setResult(null);
            }}
            placeholder="Paste your JWT here..."
            rows={5}
            style={{
              width: "100%",
              boxSizing: "border-box",
              background: "#0b1220",
              color: "#e5e7eb",
              border: "1px solid #374151",
              borderRadius: "8px",
              padding: "12px",
              fontSize: "13px",
              lineHeight: 1.6,
              resize: "vertical",
            }}
          />

          <div style={{ display: "flex", gap: "10px", marginTop: "16px" }}>
            <button
              type="button"
              data-testid="inspect-button"
              onClick={handleInspect}
              style={{
                background: "#0284c7",
                color: "#fff",
                border: 0,
                borderRadius: "8px",
                padding: "11px 18px",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Inspect token
            </button>

            <button
              type="button"
              data-testid="clear-button"
              onClick={handleClear}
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
              Clear
            </button>
          </div>
        </section>

        {result && (
          <section data-testid="jwt-inspection-result" style={panelStyle}>
            <div
              data-testid="token-status"
              style={{
                display: "flex",
                alignItems: "center",
                gap: "10px",
                marginBottom: "18px",
                color: result.valid ? "#34d399" : "#f87171",
                fontWeight: 700,
              }}
            >
              {result.valid ? "Structure decoded" : "Inspection failed"}
            </div>

            <div
              style={{
                padding: "12px",
                borderRadius: "8px",
                background: "#0b1220",
                color: "#fbbf24",
                fontSize: "13px",
                marginBottom: "18px",
              }}
            >
              Decoding does not verify the token signature or establish
              authenticity.
            </div>

            {result.errors.length > 0 && (
              <section data-testid="inspection-errors">
                <h3 style={{ color: "#f87171", fontSize: "15px" }}>
                  Inspection errors
                </h3>

                <ul style={{ color: "#fca5a5", lineHeight: 1.8 }}>
                  {result.errors.map((error, index) => (
                    <li key={`${index}-${error}`}>{error}</li>
                  ))}
                </ul>
              </section>
            )}

            {result.warnings.length > 0 && (
              <section data-testid="inspection-warnings">
                <h3 style={{ color: "#fbbf24", fontSize: "15px" }}>Warnings</h3>

                <ul style={{ color: "#fcd34d", lineHeight: 1.8 }}>
                  {result.warnings.map((warning, index) => (
                    <li key={`${index}-${warning}`}>{warning}</li>
                  ))}
                </ul>
              </section>
            )}

            {result.valid && (
              <>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                    gap: "12px",
                    marginTop: "20px",
                  }}
                >
                  <ClaimSection
                    testId="claim-exp"
                    title="Expiration (exp)"
                    claim={result.claims.exp}
                  />
                  <ClaimSection
                    testId="claim-nbf"
                    title="Not before (nbf)"
                    claim={result.claims.nbf}
                  />
                  <ClaimSection
                    testId="claim-iat"
                    title="Issued at (iat)"
                    claim={result.claims.iat}
                  />
                </div>

                <JsonSection
                  testId="header-section"
                  title="Decoded header"
                  value={result.header}
                />

                <JsonSection
                  testId="payload-section"
                  title="Decoded payload"
                  value={result.payload}
                />

                <section
                  data-testid="signature-section"
                  style={{ marginTop: "18px" }}
                >
                  <h3 style={{ fontSize: "15px", marginBottom: "10px" }}>
                    Signature segment
                  </h3>
                  <pre style={outputStyle}>
                    {result.signature || "(empty signature)"}
                  </pre>
                </section>
              </>
            )}
          </section>
        )}
      </div>
    </main>
  );
}
