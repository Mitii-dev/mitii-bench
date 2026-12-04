import React, { useState } from "react";

export const DEFAULT_RULES = {
  apiKey: true,
  jwt: true,
  password: true,
  creditCard: true,
  privateKey: true,
};

const CATEGORY_ORDER = [
  "PRIVATE_KEY",
  "JWT",
  "API_KEY",
  "PASSWORD",
  "CREDIT_CARD",
  "CUSTOM_SECRET",
];

function isValidLuhn(value) {
  const digits = value.replace(/\D/g, "");

  if (digits.length < 13 || digits.length > 19) {
    return false;
  }

  let sum = 0;
  let shouldDouble = false;

  for (let index = digits.length - 1; index >= 0; index -= 1) {
    let digit = Number(digits[index]);

    if (shouldDouble) {
      digit *= 2;

      if (digit > 9) {
        digit -= 9;
      }
    }

    sum += digit;
    shouldDouble = !shouldDouble;
  }

  return sum % 10 === 0;
}

function collectRegexMatches(text, regex, category, matches) {
  for (const match of text.matchAll(regex)) {
    const value = match[0];

    if (!value) {
      continue;
    }

    matches.push({
      type: category,
      value,
      start: match.index,
      end: match.index + value.length,
    });
  }
}

function collectAssignmentMatches(text, regex, category, matches) {
  for (const match of text.matchAll(regex)) {
    const value = match[3];

    if (!value) {
      continue;
    }

    const start = match.index + match[0].lastIndexOf(value);

    matches.push({
      type: category,
      value,
      start,
      end: start + value.length,
    });
  }
}

function collectCustomMatches(text, customSecrets, matches) {
  for (const secret of customSecrets) {
    if (typeof secret !== "string" || !secret.length) {
      continue;
    }

    let start = 0;

    while (start < text.length) {
      const index = text.indexOf(secret, start);

      if (index === -1) {
        break;
      }

      matches.push({
        type: "CUSTOM_SECRET",
        value: secret,
        start: index,
        end: index + secret.length,
      });

      start = index + secret.length;
    }
  }
}

export function detectSecrets(text, rules = DEFAULT_RULES, customSecrets = []) {
  if (typeof text !== "string" || !text.length) {
    return [];
  }

  const enabledRules = {
    ...DEFAULT_RULES,
    ...rules,
  };

  const secrets = Array.isArray(customSecrets)
    ? customSecrets
    : typeof customSecrets === "string"
      ? customSecrets.split(/\r?\n/)
      : [];

  const matches = [];

  if (enabledRules.privateKey) {
    const privateKeyRegex =
      /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----[\s\S]*?-----END (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/g;

    collectRegexMatches(text, privateKeyRegex, "PRIVATE_KEY", matches);
  }

  if (enabledRules.jwt) {
    const jwtRegex =
      /\beyJ[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]{5,}\b/g;

    collectRegexMatches(text, jwtRegex, "JWT", matches);
  }

  if (enabledRules.apiKey) {
    const apiKeyPatterns = [
      /\bAKIA[0-9A-Z]{16}\b/g,
      /\bgh[pousr]_[A-Za-z0-9]{20,}\b/g,
      /\b(?:sk|rk)_(?:live|test)_[A-Za-z0-9]{12,}\b/g,
      /\bsk-[A-Za-z0-9_-]{20,}\b/g,
      /\bBearer\s+[A-Za-z0-9._~+/-]{12,}={0,}/gi,
    ];

    for (const regex of apiKeyPatterns) {
      collectRegexMatches(text, regex, "API_KEY", matches);
    }

    const apiAssignmentRegex =
      /\b(api[_-]?key|access[_-]?token|auth[_-]?token)\s*[:=]\s*(['"]?)([^\s,'";]+)\2/gi;

    collectAssignmentMatches(text, apiAssignmentRegex, "API_KEY", matches);
  }

  if (enabledRules.password) {
    const passwordRegex =
      /\b(password|passwd|pwd|secret)\s*[:=]\s*(['"]?)([^\s,'";]+)\2/gi;

    collectAssignmentMatches(text, passwordRegex, "PASSWORD", matches);
  }

  if (enabledRules.creditCard) {
    const cardRegex = /\b(?:\d[ -]?){13,19}\b/g;

    for (const match of text.matchAll(cardRegex)) {
      if (!isValidLuhn(match[0])) {
        continue;
      }

      matches.push({
        type: "CREDIT_CARD",
        value: match[0],
        start: match.index,
        end: match.index + match[0].length,
      });
    }
  }

  collectCustomMatches(text, secrets, matches);

  const priority = new Map(
    CATEGORY_ORDER.map((category, index) => [category, index]),
  );

  matches.sort(
    (a, b) =>
      a.start - b.start ||
      b.end - a.end ||
      (priority.get(a.type) ?? CATEGORY_ORDER.length) -
        (priority.get(b.type) ?? CATEGORY_ORDER.length),
  );

  const nonOverlappingMatches = [];
  let previousEnd = -1;

  for (const match of matches) {
    if (match.start < previousEnd) {
      continue;
    }

    nonOverlappingMatches.push(match);
    previousEnd = match.end;
  }

  return nonOverlappingMatches;
}

export function redactText(text, rules = DEFAULT_RULES, customSecrets = []) {
  const matches = detectSecrets(text, rules, customSecrets);
  const counts = {};
  let redactedText = "";
  let cursor = 0;

  for (const match of matches) {
    redactedText += text.slice(cursor, match.start);
    redactedText += `[REDACTED:${match.type}]`;

    counts[match.type] = (counts[match.type] || 0) + 1;
    cursor = match.end;
  }

  redactedText += text.slice(cursor);

  return {
    redactedText,
    counts,
    totalRedactions: matches.length,
  };
}

const RULE_OPTIONS = [
  {
    key: "apiKey",
    label: "API keys and access tokens",
    testId: "rule-api-key",
  },
  { key: "jwt", label: "JWT tokens", testId: "rule-jwt" },
  { key: "password", label: "Passwords and secrets", testId: "rule-password" },
  {
    key: "creditCard",
    label: "Credit card numbers",
    testId: "rule-credit-card",
  },
  { key: "privateKey", label: "PEM private keys", testId: "rule-private-key" },
];

export function App() {
  const [sourceText, setSourceText] = useState("");
  const [customSecrets, setCustomSecrets] = useState("");
  const [rules, setRules] = useState(DEFAULT_RULES);
  const [result, setResult] = useState(null);

  const handleRuleChange = (key, checked) => {
    setRules((current) => ({
      ...current,
      [key]: checked,
    }));

    setResult(null);
  };

  const handleRedact = () => {
    const secrets = customSecrets
      .split(/\r?\n/)
      .map((secret) => secret.trim())
      .filter(Boolean);

    setResult(redactText(sourceText, rules, secrets));
  };

  const handleClear = () => {
    setSourceText("");
    setCustomSecrets("");
    setResult(null);
  };

  const panelStyle = {
    background: "#111827",
    border: "1px solid #263244",
    borderRadius: "12px",
    padding: "20px",
  };

  const inputStyle = {
    width: "100%",
    boxSizing: "border-box",
    background: "#0b1220",
    color: "#e5e7eb",
    border: "1px solid #374151",
    borderRadius: "8px",
    padding: "12px",
    fontSize: "14px",
    lineHeight: 1.6,
    resize: "vertical",
  };

  const buttonStyle = {
    border: "none",
    borderRadius: "8px",
    padding: "11px 18px",
    fontSize: "14px",
    fontWeight: 600,
    cursor: "pointer",
  };

  return (
    <main
      data-testid="secret-redaction-engine"
      style={{
        minHeight: "100vh",
        boxSizing: "border-box",
        padding: "32px 16px",
        background: "#080d18",
        color: "#e5e7eb",
        fontFamily: "Inter, system-ui, sans-serif",
      }}
    >
      <div style={{ maxWidth: "1000px", margin: "0 auto" }}>
        <header style={{ marginBottom: "28px" }}>
          <div
            style={{
              color: "#f59e0b",
              fontSize: "12px",
              fontWeight: 700,
              letterSpacing: "2px",
              marginBottom: "10px",
            }}
          >
            SECURITY TOOLKIT
          </div>

          <h1 style={{ fontSize: "30px", margin: "0 0 10px" }}>
            Sensitive Data Redaction
          </h1>

          <p style={{ color: "#9ca3af", lineHeight: 1.6, margin: 0 }}>
            Detect sensitive values in logs and text, redact them, and preserve
            the surrounding safe context.
          </p>
        </header>

        <section style={{ ...panelStyle, marginBottom: "20px" }}>
          <h2 style={{ fontSize: "17px", marginTop: 0 }}>Detection rules</h2>

          <p style={{ color: "#9ca3af", fontSize: "13px" }}>
            Select which types of sensitive data should be detected.
          </p>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
              gap: "14px",
            }}
          >
            {RULE_OPTIONS.map((rule) => (
              <label
                key={rule.key}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                  color: "#d1d5db",
                  fontSize: "14px",
                  cursor: "pointer",
                }}
              >
                <input
                  type="checkbox"
                  data-testid={rule.testId}
                  checked={rules[rule.key]}
                  onChange={(event) =>
                    handleRuleChange(rule.key, event.target.checked)
                  }
                />
                {rule.label}
              </label>
            ))}
          </div>
        </section>

        <section style={{ ...panelStyle, marginBottom: "20px" }}>
          <label
            htmlFor="source-text"
            style={{
              display: "block",
              fontWeight: 600,
              marginBottom: "10px",
            }}
          >
            Source text or logs
          </label>

          <textarea
            id="source-text"
            data-testid="source-text"
            value={sourceText}
            onChange={(event) => {
              setSourceText(event.target.value);
              setResult(null);
            }}
            placeholder={
              "Paste logs or text here...\nExample: 2026-12-04 INFO api_key=sk_live_example123456789"
            }
            rows={9}
            style={inputStyle}
          />

          <label
            htmlFor="custom-secrets"
            style={{
              display: "block",
              fontWeight: 600,
              margin: "20px 0 10px",
            }}
          >
            Custom secrets
          </label>

          <textarea
            id="custom-secrets"
            data-testid="custom-secrets"
            value={customSecrets}
            onChange={(event) => {
              setCustomSecrets(event.target.value);
              setResult(null);
            }}
            placeholder={"Enter one custom secret per line"}
            rows={3}
            style={inputStyle}
          />

          <div
            style={{
              display: "flex",
              gap: "10px",
              flexWrap: "wrap",
              marginTop: "18px",
            }}
          >
            <button
              type="button"
              data-testid="redact-button"
              onClick={handleRedact}
              style={{
                ...buttonStyle,
                background: "#d97706",
                color: "#111827",
              }}
            >
              Redact sensitive data
            </button>

            <button
              type="button"
              data-testid="clear-button"
              onClick={handleClear}
              style={{
                ...buttonStyle,
                background: "#273449",
                color: "#e5e7eb",
              }}
            >
              Clear all
            </button>
          </div>
        </section>

        <section style={panelStyle}>
          <h2 style={{ fontSize: "17px", marginTop: 0 }}>Redaction results</h2>

          {result && (
            <>
              <div
                data-testid="redaction-total"
                style={{
                  color: "#fbbf24",
                  fontSize: "14px",
                  fontWeight: 700,
                  marginBottom: "14px",
                }}
              >
                {result.totalRedactions} total redaction
                {result.totalRedactions === 1 ? "" : "s"}
              </div>

              <div
                data-testid="redaction-summary"
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: "8px",
                  marginBottom: "18px",
                }}
              >
                {Object.entries(result.counts).map(([category, count]) => (
                  <span
                    key={category}
                    style={{
                      background: "#253449",
                      color: "#fbbf24",
                      borderRadius: "6px",
                      padding: "7px 10px",
                      fontSize: "12px",
                    }}
                  >
                    {category}: {count}
                  </span>
                ))}
              </div>

              <pre
                data-testid="redacted-output"
                style={{
                  ...inputStyle,
                  minHeight: "100px",
                  whiteSpace: "pre-wrap",
                  overflowWrap: "anywhere",
                  margin: 0,
                }}
              >
                {result.redactedText}
              </pre>

              {result.totalRedactions === 0 && (
                <p
                  data-testid="redaction-empty-state"
                  style={{ color: "#9ca3af", fontSize: "13px" }}
                >
                  No configured secrets were detected. Your text remains
                  unchanged.
                </p>
              )}
            </>
          )}

          {!result && (
            <p style={{ color: "#9ca3af", fontSize: "14px", marginBottom: 0 }}>
              Enter text and run redaction to view the results.
            </p>
          )}
        </section>
      </div>
    </main>
  );
}
