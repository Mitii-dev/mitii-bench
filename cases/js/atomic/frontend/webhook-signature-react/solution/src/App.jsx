import { useRef, useState } from "react";

const encoder = new TextEncoder();

function toHex(buffer) {
  return Array.from(new Uint8Array(buffer))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

function safeEqual(left, right) {
  if (left.length !== right.length) return false;

  let difference = 0;

  for (let index = 0; index < left.length; index += 1) {
    difference |= left.charCodeAt(index) ^ right.charCodeAt(index);
  }

  return difference === 0;
}

async function createHmac(payload, secret, timestamp) {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );

  const message = `${timestamp}.${payload}`;

  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    encoder.encode(message),
  );

  return toHex(signature);
}

function parseSignatureHeader(header) {
  const match = header.trim().match(/^t=(\d+),v1=([a-fA-F0-9]{64})$/);

  if (!match) return null;

  return {
    timestamp: Number(match[1]),
    signature: match[2].toLowerCase(),
  };
}

const inputStyle = {
  width: "100%",
  boxSizing: "border-box",
  padding: "10px 12px",
  borderRadius: 7,
  border: "1px solid #334155",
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

const buttonStyle = {
  padding: "10px 15px",
  border: 0,
  borderRadius: 7,
  background: "#2563eb",
  color: "#fff",
  fontWeight: 600,
  cursor: "pointer",
};

export function App() {
  const [payload, setPayload] = useState(
    JSON.stringify(
      {
        id: "evt_1001",
        type: "payment.succeeded",
        data: {
          paymentId: "pay_501",
          amount: 149.99,
        },
      },
      null,
      2,
    ),
  );

  const [secret, setSecret] = useState("whsec_demo_secret");
  const [timestamp, setTimestamp] = useState(
    String(Math.floor(Date.now() / 1000)),
  );
  const [tolerance, setTolerance] = useState("300");
  const [signatureInput, setSignatureInput] = useState("");
  const [generatedSignature, setGeneratedSignature] = useState("");
  const [generationError, setGenerationError] = useState("");
  const [verification, setVerification] = useState(null);
  const [generating, setGenerating] = useState(false);
  const [verifying, setVerifying] = useState(false);

  // Signatures are consumed only after successful verification.
  const consumedSignatures = useRef(new Set());
  const actionLock = useRef(false);

  const generateSignature = async () => {
    if (actionLock.current) return;

    actionLock.current = true;
    setGenerating(true);
    setGenerationError("");
    setVerification(null);

    try {
      if (!payload || !secret) {
        throw new Error("Payload and shared secret are required.");
      }

      const parsedTimestamp = Number(timestamp);

      if (!Number.isSafeInteger(parsedTimestamp) || parsedTimestamp <= 0) {
        throw new Error("Enter a valid Unix timestamp in seconds.");
      }

      const signature = await createHmac(payload, secret, parsedTimestamp);

      const header = `t=${parsedTimestamp},v1=${signature}`;

      setGeneratedSignature(header);
      setSignatureInput(header);
    } catch (error) {
      setGenerationError(error.message || "Signature generation failed.");
    } finally {
      setGenerating(false);
      actionLock.current = false;
    }
  };

  const verifySignature = async () => {
    if (actionLock.current) return;

    actionLock.current = true;
    setVerifying(true);
    setVerification(null);

    const fail = (message) => {
      setVerification({ valid: false, message });
    };

    try {
      if (!payload || !secret || !signatureInput.trim()) {
        fail("Payload, secret, and signature header are required.");
        return;
      }

      const parsed = parseSignatureHeader(signatureInput);

      if (!parsed) {
        fail("Malformed signature header.");
        return;
      }

      const toleranceSeconds = Number(tolerance);

      if (!Number.isSafeInteger(toleranceSeconds) || toleranceSeconds < 0) {
        fail("Timestamp tolerance must be a non-negative integer.");
        return;
      }

      const currentTimestamp = Math.floor(Date.now() / 1000);
      const age = Math.abs(currentTimestamp - parsed.timestamp);

      if (age > toleranceSeconds) {
        fail("Timestamp is outside the allowed tolerance.");
        return;
      }

      const expectedSignature = await createHmac(
        payload,
        secret,
        parsed.timestamp,
      );

      if (!safeEqual(expectedSignature, parsed.signature)) {
        fail("Signature verification failed.");
        return;
      }

      const replayKey = `${parsed.timestamp}:${parsed.signature}`;

      if (consumedSignatures.current.has(replayKey)) {
        fail("Replay detected: this signature has already been used.");
        return;
      }

      consumedSignatures.current.add(replayKey);

      setVerification({
        valid: true,
        message: "Signature verified successfully.",
      });
    } catch {
      fail("Unable to verify the signature.");
    } finally {
      setVerifying(false);
      actionLock.current = false;
    }
  };

  const panelStyle = {
    background: "#172033",
    border: "1px solid #29364d",
    borderRadius: 10,
    padding: 20,
    minWidth: 0,
  };

  return (
    <main
      data-testid="webhook-signature-lab"
      style={{
        minHeight: "100vh",
        padding: 24,
        background: "#0b1120",
        color: "#e2e8f0",
        fontFamily: "Arial, sans-serif",
      }}
    >
      <header style={{ marginBottom: 24 }}>
        <h1 style={{ margin: "0 0 8px" }}>
          Webhook Signature Verification Lab
        </h1>
        <p style={{ color: "#94a3b8", fontSize: 14 }}>
          Generate and verify HMAC-SHA256 webhook signatures.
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
          <h2 style={{ marginTop: 0, fontSize: 18 }}>Signing Configuration</h2>

          <div style={{ marginBottom: 16 }}>
            <label htmlFor="payload" style={labelStyle}>
              Raw JSON Payload
            </label>
            <textarea
              id="payload"
              data-testid="payload-input"
              value={payload}
              onChange={(event) => setPayload(event.target.value)}
              rows={9}
              style={{
                ...inputStyle,
                resize: "vertical",
                fontFamily: "monospace",
              }}
            />
          </div>

          <div style={{ marginBottom: 16 }}>
            <label htmlFor="secret" style={labelStyle}>
              Shared Secret
            </label>
            <input
              id="secret"
              data-testid="secret-input"
              type="password"
              value={secret}
              onChange={(event) => setSecret(event.target.value)}
              style={inputStyle}
            />
          </div>

          <div style={{ marginBottom: 16 }}>
            <label htmlFor="timestamp" style={labelStyle}>
              Unix Timestamp (seconds)
            </label>
            <input
              id="timestamp"
              data-testid="timestamp-input"
              type="number"
              value={timestamp}
              onChange={(event) => setTimestamp(event.target.value)}
              style={inputStyle}
            />
          </div>

          <div style={{ marginBottom: 16 }}>
            <label htmlFor="tolerance" style={labelStyle}>
              Timestamp Tolerance (seconds)
            </label>
            <input
              id="tolerance"
              data-testid="tolerance-input"
              type="number"
              min="0"
              value={tolerance}
              onChange={(event) => setTolerance(event.target.value)}
              style={inputStyle}
            />
          </div>

          <button
            type="button"
            data-testid="generate-signature"
            onClick={generateSignature}
            disabled={generating || verifying}
            style={{
              ...buttonStyle,
              opacity: generating || verifying ? 0.6 : 1,
            }}
          >
            {generating ? "Generating..." : "Generate Signature"}
          </button>

          {generationError && (
            <p role="alert" style={{ color: "#fca5a5" }}>
              {generationError}
            </p>
          )}

          <div style={{ marginTop: 20 }}>
            <label style={labelStyle}>Generated Signature Header</label>
            <pre
              data-testid="generated-signature"
              style={{
                padding: 12,
                background: "#0b1120",
                borderRadius: 7,
                whiteSpace: "pre-wrap",
                overflowWrap: "anywhere",
                color: "#93c5fd",
                fontSize: 12,
              }}
            >
              {generatedSignature || "No signature generated yet."}
            </pre>
          </div>
        </section>

        <section style={panelStyle}>
          <h2 style={{ marginTop: 0, fontSize: 18 }}>Signature Verification</h2>

          <div style={{ marginBottom: 16 }}>
            <label htmlFor="signature" style={labelStyle}>
              Signature Header
            </label>
            <textarea
              id="signature"
              data-testid="signature-input"
              value={signatureInput}
              onChange={(event) => setSignatureInput(event.target.value)}
              rows={4}
              placeholder="t=1700000000,v1=..."
              style={{
                ...inputStyle,
                resize: "vertical",
                fontFamily: "monospace",
              }}
            />
          </div>

          <button
            type="button"
            data-testid="verify-signature"
            onClick={verifySignature}
            disabled={generating || verifying}
            style={{
              ...buttonStyle,
              background: "#0f766e",
              opacity: generating || verifying ? 0.6 : 1,
            }}
          >
            {verifying ? "Verifying..." : "Verify Signature"}
          </button>

          <div
            data-testid="verification-result"
            role="status"
            aria-live="polite"
            style={{
              marginTop: 20,
              padding: 14,
              borderRadius: 8,
              background: verification
                ? verification.valid
                  ? "#123b32"
                  : "#451f2a"
                : "#0b1120",
              border: `1px solid ${
                verification
                  ? verification.valid
                    ? "#15803d"
                    : "#991b1b"
                  : "#334155"
              }`,
              minHeight: 48,
            }}
          >
            {verification ? (
              <>
                <strong>
                  {verification.valid
                    ? "Valid signature"
                    : "Verification failed"}
                </strong>
                <p style={{ marginBottom: 0, fontSize: 13 }}>
                  {verification.message}
                </p>
              </>
            ) : (
              <span style={{ color: "#94a3b8" }}>
                No verification performed yet.
              </span>
            )}
          </div>

          <div
            style={{
              marginTop: 20,
              padding: 14,
              borderRadius: 8,
              background: "#0b1120",
              color: "#94a3b8",
              fontSize: 13,
              lineHeight: 1.6,
            }}
          >
            <strong style={{ color: "#cbd5e1" }}>Verification rules</strong>
            <ul style={{ paddingLeft: 18, marginBottom: 0 }}>
              <li>HMAC-SHA256 over timestamp.payload</li>
              <li>Timestamp must be within the configured tolerance</li>
              <li>Future timestamps beyond tolerance are rejected</li>
              <li>A valid signature can only be accepted once per session</li>
            </ul>
          </div>
        </section>
      </div>
    </main>
  );
}
