import React, { useMemo, useState } from "react";

const TYPES = {
  int32: { wire: 0, kind: "varint" },
  int64: { wire: 0, kind: "varint" },
  uint32: { wire: 0, kind: "varint" },
  uint64: { wire: 0, kind: "varint" },
  sint32: { wire: 0, kind: "zigzag32" },
  sint64: { wire: 0, kind: "zigzag64" },
  bool: { wire: 0, kind: "bool" },
  fixed64: { wire: 1, kind: "fixed64" },
  sfixed64: { wire: 1, kind: "sfixed64" },
  double: { wire: 1, kind: "double" },
  string: { wire: 2, kind: "string" },
  bytes: { wire: 2, kind: "bytes" },
  fixed32: { wire: 5, kind: "fixed32" },
  sfixed32: { wire: 5, kind: "sfixed32" },
  float: { wire: 5, kind: "float" },
};

const WIRE_NAMES = {
  0: "Varint",
  1: "64-bit",
  2: "Length-delimited",
  5: "32-bit",
};

const DEFAULT_SCHEMA = `syntax = "proto3";

message User {
  int32 id = 1;
  string name = 2;
  bool active = 3;
  sint32 score = 4;
  double balance = 5;
  bytes avatar = 6;
}`;

const DEFAULT_PAYLOAD = JSON.stringify(
  {
    id: 42,
    name: "Ada",
    active: true,
    score: -7,
    balance: 19.95,
    avatar: "AQID",
  },
  null,
  2,
);

function parseSchema(source) {
  const cleaned = source
    .replace(/\/\/.*$/gm, "")
    .replace(/\/\*[\s\S]*?\*\//g, "");
  const messageMatches = [
    ...cleaned.matchAll(/\bmessage\s+([A-Za-z_]\w*)\s*\{([\s\S]*?)\}/g),
  ];

  if (messageMatches.length !== 1) {
    throw new Error(
      "Declare exactly one message with a matching closing brace.",
    );
  }

  const [, messageName, body] = messageMatches[0];
  const fields = [];
  const statements = body
    .split(";")
    .map((part) => part.trim())
    .filter(Boolean);

  for (const statement of statements) {
    const match = statement.match(
      /^(?:(?:optional|required)\s+)?([A-Za-z_]\w*)\s+([A-Za-z_]\w*)\s*=\s*(\d+)$/,
    );

    if (!match) {
      throw new Error(
        `Invalid or unsupported field declaration: "${statement}".`,
      );
    }

    const [, type, name, numberText] = match;
    const number = Number(numberText);

    if (!TYPES[type]) {
      throw new Error(`Unsupported field type "${type}" on field "${name}".`);
    }
    if (
      number < 1 ||
      number > 536870911 ||
      (number >= 19000 && number <= 19999)
    ) {
      throw new Error(`Field "${name}" has an invalid field number.`);
    }
    if (fields.some((field) => field.name === name)) {
      throw new Error(`Duplicate field name "${name}".`);
    }
    if (fields.some((field) => field.number === number)) {
      throw new Error(`Duplicate field number ${number}.`);
    }

    fields.push({ type, name, number, wire: TYPES[type].wire });
  }

  if (fields.length === 0) {
    throw new Error("The message must declare at least one supported field.");
  }

  fields.sort((a, b) => a.number - b.number);
  return { messageName, fields };
}

function encodeVarint(input) {
  let value = BigInt(input);
  if (value < 0n) value = BigInt.asUintN(64, value);

  const bytes = [];
  while (value > 127n) {
    bytes.push(Number(value & 127n) | 128);
    value >>= 7n;
  }
  bytes.push(Number(value));
  return bytes;
}

function decodeVarint(bytes, state) {
  let result = 0n;
  let shift = 0n;

  while (state.offset < bytes.length && shift < 70n) {
    const byte = bytes[state.offset++];
    result |= BigInt(byte & 127) << shift;
    if ((byte & 128) === 0) return result;
    shift += 7n;
  }

  throw new Error("Malformed or truncated varint.");
}

function zigzagEncode(value, bits) {
  const number = BigInt(value);
  return (number << 1n) ^ (number >> BigInt(bits - 1));
}

function zigzagDecode(value) {
  return (value >> 1n) ^ -(value & 1n);
}

function toBytes(value) {
  if (typeof TextEncoder !== "undefined")
    return [...new TextEncoder().encode(value)];
  return [...unescape(encodeURIComponent(value))].map((char) =>
    char.charCodeAt(0),
  );
}

function fromBytes(bytes) {
  const array = Uint8Array.from(bytes);
  if (typeof TextDecoder !== "undefined")
    return new TextDecoder("utf-8", { fatal: true }).decode(array);
  return decodeURIComponent(escape(String.fromCharCode(...array)));
}

function base64ToBytes(value) {
  const normalized = value.replace(/\s/g, "");
  if (
    !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(
      normalized,
    )
  ) {
    throw new Error("Enter valid base64 data.");
  }
  try {
    return [...atob(normalized)].map((char) => char.charCodeAt(0));
  } catch {
    throw new Error("Unable to decode base64 input.");
  }
}

function bytesToBase64(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function hex(bytes) {
  return bytes.map((byte) => byte.toString(16).padStart(2, "0")).join(" ");
}

function requireInteger(value, type, fieldName) {
  if (
    (typeof value !== "number" && typeof value !== "string") ||
    String(value).trim() === "" ||
    !/^-?\d+$/.test(String(value))
  ) {
    throw new Error(`Field "${fieldName}" must be an integer.`);
  }

  const number = BigInt(value);
  const ranges = {
    int32: [-2147483648n, 2147483647n],
    uint32: [0n, 4294967295n],
    sint32: [-2147483648n, 2147483647n],
    int64: [-(1n << 63n), (1n << 63n) - 1n],
    uint64: [0n, (1n << 64n) - 1n],
    sint64: [-(1n << 63n), (1n << 63n) - 1n],
    fixed32: [0n, 4294967295n],
    sfixed32: [-2147483648n, 2147483647n],
    fixed64: [0n, (1n << 64n) - 1n],
    sfixed64: [-(1n << 63n), (1n << 63n) - 1n],
  };

  const [min, max] = ranges[type];
  if (number < min || number > max) {
    throw new Error(`Field "${fieldName}" is outside the ${type} range.`);
  }
  return number;
}

function littleEndian(value, size) {
  let number = BigInt.asUintN(size * 8, BigInt(value));
  const bytes = [];
  for (let i = 0; i < size; i++) {
    bytes.push(Number(number & 255n));
    number >>= 8n;
  }
  return bytes;
}

function encodeField(field, value) {
  const { type, name, number } = field;
  const tag = encodeVarint((BigInt(number) << 3n) | BigInt(field.wire));
  let data = [];

  if (type === "string") {
    if (typeof value !== "string")
      throw new Error(`Field "${name}" must be a string.`);
    const content = toBytes(value);
    data = [...encodeVarint(content.length), ...content];
  } else if (type === "bytes") {
    if (typeof value !== "string")
      throw new Error(`Field "${name}" must be a base64 string.`);
    const content = base64ToBytes(value);
    data = [...encodeVarint(content.length), ...content];
  } else if (type === "bool") {
    if (typeof value !== "boolean")
      throw new Error(`Field "${name}" must be a boolean.`);
    data = encodeVarint(value ? 1 : 0);
  } else if (type === "float" || type === "double") {
    if (typeof value !== "number" || !Number.isFinite(value)) {
      throw new Error(`Field "${name}" must be a finite number.`);
    }
    const size = type === "float" ? 4 : 8;
    const buffer = new ArrayBuffer(size);
    const view = new DataView(buffer);
    if (size === 4) view.setFloat32(0, value, true);
    else view.setFloat64(0, value, true);
    data = [...new Uint8Array(buffer)];
  } else {
    const integer = requireInteger(value, type, name);
    if (type === "sint32" || type === "sint64") {
      data = encodeVarint(zigzagEncode(integer, type === "sint32" ? 32 : 64));
    } else if (type === "fixed32" || type === "sfixed32") {
      data = littleEndian(integer, 4);
    } else if (type === "fixed64" || type === "sfixed64") {
      data = littleEndian(integer, 8);
    } else {
      data = encodeVarint(integer);
    }
  }

  return [...tag, ...data];
}

function encodeMessage(schema, payload) {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw new Error("Payload must be a JSON object.");
  }

  const knownNames = new Set(schema.fields.map((field) => field.name));
  for (const key of Object.keys(payload)) {
    if (!knownNames.has(key))
      throw new Error(`Unknown payload field "${key}".`);
  }

  return schema.fields.flatMap((field) =>
    Object.prototype.hasOwnProperty.call(payload, field.name)
      ? encodeField(field, payload[field.name])
      : [],
  );
}

function readFixed(bytes, state, size) {
  if (state.offset + size > bytes.length)
    throw new Error("Truncated fixed-width field.");
  const result = bytes.slice(state.offset, state.offset + size);
  state.offset += size;
  return result;
}

function decodeMessage(schema, bytes) {
  const byNumber = new Map(schema.fields.map((field) => [field.number, field]));
  const result = {};
  const state = { offset: 0 };

  while (state.offset < bytes.length) {
    const tag = decodeVarint(bytes, state);
    const fieldNumber = Number(tag >> 3n);
    const wire = Number(tag & 7n);

    if (fieldNumber === 0) throw new Error("Invalid protobuf field tag.");

    const field = byNumber.get(fieldNumber);
    if (field && field.wire !== wire) {
      throw new Error(`Wire type mismatch for field "${field.name}".`);
    }

    if (!field) {
      if (wire === 0) decodeVarint(bytes, state);
      else if (wire === 1) readFixed(bytes, state, 8);
      else if (wire === 2) {
        const length = Number(decodeVarint(bytes, state));
        if (!Number.isSafeInteger(length) || length < 0)
          throw new Error("Invalid unknown-field length.");
        readFixed(bytes, state, length);
      } else if (wire === 5) readFixed(bytes, state, 4);
      else throw new Error(`Unsupported wire type ${wire}.`);
      continue;
    }

    const { type, name } = field;
    let value;

    if (wire === 0) {
      const raw = decodeVarint(bytes, state);
      if (type === "bool") value = raw !== 0n;
      else if (type === "sint32" || type === "sint64") {
        const decoded = zigzagDecode(raw);
        value =
          type === "sint32"
            ? Number(BigInt.asIntN(32, decoded))
            : decoded.toString();
      } else if (type === "int32") value = Number(BigInt.asIntN(32, raw));
      else if (type === "uint32") value = Number(BigInt.asUintN(32, raw));
      else if (type === "int64") value = BigInt.asIntN(64, raw).toString();
      else value = raw.toString();
    } else if (wire === 1 || wire === 5) {
      const size = wire === 1 ? 8 : 4;
      const raw = readFixed(bytes, state, size);
      const buffer = Uint8Array.from(raw).buffer;
      const view = new DataView(buffer);

      if (type === "double") value = view.getFloat64(0, true);
      else if (type === "float") value = view.getFloat32(0, true);
      else {
        let integer = 0n;
        for (let i = raw.length - 1; i >= 0; i--)
          integer = (integer << 8n) | BigInt(raw[i]);
        if (type === "sfixed32") value = Number(BigInt.asIntN(32, integer));
        else if (type === "fixed32") value = Number(integer);
        else if (type === "sfixed64")
          value = BigInt.asIntN(64, integer).toString();
        else value = integer.toString();
      }
    } else {
      const lengthValue = decodeVarint(bytes, state);
      if (lengthValue > BigInt(Number.MAX_SAFE_INTEGER))
        throw new Error("Field length is too large.");
      const content = readFixed(bytes, state, Number(lengthValue));
      value = type === "string" ? fromBytes(content) : bytesToBase64(content);
    }

    result[name] = value;
  }

  return result;
}

function App() {
  const [schemaText, setSchemaText] = useState(DEFAULT_SCHEMA);
  const [payloadText, setPayloadText] = useState(DEFAULT_PAYLOAD);
  const [decodeInput, setDecodeInput] = useState("");
  const [schema, setSchema] = useState(() => parseSchema(DEFAULT_SCHEMA));
  const [schemaError, setSchemaError] = useState("");
  const [operationError, setOperationError] = useState("");
  const [encoded, setEncoded] = useState(null);
  const [decoded, setDecoded] = useState(null);

  const inspect = () => {
    try {
      const nextSchema = parseSchema(schemaText);
      setSchema(nextSchema);
      setSchemaError("");
      setOperationError("");
      setEncoded(null);
      setDecoded(null);
    } catch (error) {
      setSchema(null);
      setSchemaError(error.message);
      setEncoded(null);
      setDecoded(null);
    }
  };

  const encode = () => {
    try {
      if (!schema) throw new Error("Inspect a valid schema before encoding.");
      const payload = JSON.parse(payloadText);
      const bytes = encodeMessage(schema, payload);
      const base64 = bytesToBase64(bytes);
      setEncoded({ bytes, base64, hex: hex(bytes) });
      setOperationError("");
      setDecodeInput(base64);
    } catch (error) {
      setEncoded(null);
      setOperationError(error.message || "Unable to encode payload.");
    }
  };

  const decode = () => {
    try {
      if (!schema) throw new Error("Inspect a valid schema before decoding.");
      const bytes = base64ToBytes(decodeInput);
      const value = decodeMessage(schema, bytes);
      setDecoded(JSON.stringify(value, null, 2));
      setOperationError("");
    } catch (error) {
      setDecoded(null);
      setOperationError(error.message || "Unable to decode payload.");
    }
  };

  const styles = {
    page: {
      maxWidth: 1080,
      margin: "32px auto",
      padding: 20,
      color: "#172033",
      fontFamily: "system-ui, sans-serif",
    },
    panel: {
      border: "1px solid #d8deea",
      borderRadius: 12,
      padding: 16,
      marginTop: 16,
      background: "#fff",
    },
    textarea: {
      width: "100%",
      minHeight: 150,
      boxSizing: "border-box",
      padding: 12,
      border: "1px solid #cbd5e1",
      borderRadius: 8,
      fontFamily: "monospace",
      fontSize: 13,
    },
    button: {
      border: 0,
      borderRadius: 8,
      padding: "10px 14px",
      background: "#253b65",
      color: "white",
      cursor: "pointer",
      marginTop: 10,
    },
    label: { display: "block", fontWeight: 650, marginBottom: 8 },
    muted: { color: "#596579", fontSize: 13 },
    error: {
      color: "#b42318",
      background: "#fff1f0",
      padding: 10,
      borderRadius: 8,
      marginTop: 12,
    },
    output: {
      background: "#f4f6fa",
      borderRadius: 8,
      padding: 12,
      overflowWrap: "anywhere",
      fontFamily: "monospace",
      whiteSpace: "pre-wrap",
    },
    table: { width: "100%", borderCollapse: "collapse", textAlign: "left" },
    cell: {
      borderBottom: "1px solid #e5e9f0",
      padding: "9px 8px",
      fontSize: 14,
    },
  };

  return (
    <main style={styles.page} data-testid="protobuf-message-inspector">
      <h1 style={{ marginBottom: 4 }}>Protocol Buffer Message Inspector</h1>
      <p style={styles.muted}>
        Inspect a proto3 schema, encode JSON into protobuf bytes, and decode
        binary payloads.
      </p>

      <section style={styles.panel}>
        <h2>1. Message schema</h2>
        <label style={styles.label} htmlFor="schema-input">
          Proto3 schema
        </label>
        <textarea
          id="schema-input"
          data-testid="schema-input"
          style={styles.textarea}
          value={schemaText}
          onChange={(event) => setSchemaText(event.target.value)}
          spellCheck="false"
        />
        <button
          type="button"
          style={styles.button}
          data-testid="inspect-schema"
          onClick={inspect}
        >
          Inspect schema
        </button>
        {schemaError && (
          <p role="alert" style={styles.error} data-testid="schema-error">
            {schemaError}
          </p>
        )}

        {schema && (
          <div data-testid="field-wire-types" style={{ marginTop: 16 }}>
            <h3>{schema.messageName}</h3>
            <div style={{ overflowX: "auto" }}>
              <table style={styles.table}>
                <thead>
                  <tr>
                    {["Field", "Type", "Number", "Wire type"].map((heading) => (
                      <th key={heading} style={styles.cell}>
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {schema.fields.map((field) => (
                    <tr key={field.number}>
                      <td style={styles.cell}>{field.name}</td>
                      <td style={styles.cell}>
                        <code>{field.type}</code>
                      </td>
                      <td style={styles.cell}>{field.number}</td>
                      <td style={styles.cell}>
                        {WIRE_NAMES[field.wire]} ({field.wire})
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      <section style={styles.panel}>
        <h2>2. Encode JSON payload</h2>
        <label style={styles.label} htmlFor="payload-input">
          JSON payload
        </label>
        <textarea
          id="payload-input"
          data-testid="payload-input"
          style={styles.textarea}
          value={payloadText}
          onChange={(event) => setPayloadText(event.target.value)}
          spellCheck="false"
        />
        <button
          type="button"
          style={styles.button}
          data-testid="encode-payload"
          onClick={encode}
        >
          Encode payload
        </button>
        {encoded && (
          <div data-testid="encoded-output" style={{ marginTop: 16 }}>
            <h3>Encoded protobuf</h3>
            <p style={styles.muted}>Hexadecimal</p>
            <div style={styles.output} data-testid="encoded-hex">
              {encoded.hex || "(empty message)"}
            </div>
            <p style={styles.muted}>Base64</p>
            <div style={styles.output} data-testid="encoded-base64">
              {encoded.base64}
            </div>
            <p style={styles.muted}>{encoded.bytes.length} byte(s)</p>
          </div>
        )}
      </section>

      <section style={styles.panel}>
        <h2>3. Decode protobuf payload</h2>
        <label style={styles.label} htmlFor="decode-input">
          Base64-encoded protobuf bytes
        </label>
        <textarea
          id="decode-input"
          data-testid="decode-input"
          style={{ ...styles.textarea, minHeight: 90 }}
          value={decodeInput}
          onChange={(event) => setDecodeInput(event.target.value)}
          spellCheck="false"
        />
        <button
          type="button"
          style={styles.button}
          data-testid="decode-payload"
          onClick={decode}
        >
          Decode payload
        </button>
        {decoded !== null && (
          <div data-testid="decoded-output" style={{ marginTop: 16 }}>
            <h3>Decoded JSON</h3>
            <pre style={styles.output}>{decoded}</pre>
          </div>
        )}
      </section>

      {operationError && (
        <p role="alert" style={styles.error} data-testid="operation-error">
          {operationError}
        </p>
      )}
    </main>
  );
}

export { App };
