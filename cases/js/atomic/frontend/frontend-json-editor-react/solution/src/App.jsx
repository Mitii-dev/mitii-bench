import React, { useMemo, useState } from "react";

const INITIAL_JSON = JSON.stringify(
  {
    name: "Mitii Bench",
    version: 1,
    active: true,
    settings: {
      theme: "dark",
      retries: 3,
    },
    tags: ["benchmark", "react"],
  },
  null,
  2,
);

const INITIAL_SCHEMA = JSON.stringify(
  {
    type: "object",
    required: ["name", "version"],
    properties: {
      name: { type: "string", minLength: 1 },
      version: { type: "number", minimum: 1 },
      active: { type: "boolean" },
      settings: {
        type: "object",
        properties: {
          theme: { type: "string", enum: ["light", "dark"] },
          retries: { type: "number", minimum: 0, maximum: 10 },
        },
      },
      tags: { type: "array", items: { type: "string" } },
    },
  },
  null,
  2,
);

const styles = {
  app: {
    minHeight: "100vh",
    padding: 24,
    background: "#10131b",
    color: "#e8ecf4",
    fontFamily: "Inter, system-ui, sans-serif",
  },
  panel: {
    background: "#191e2a",
    border: "1px solid #30394b",
    borderRadius: 10,
    padding: 16,
    minWidth: 0,
  },
  button: {
    padding: "8px 12px",
    borderRadius: 6,
    border: "1px solid #46516a",
    background: "#252d3d",
    color: "#e8ecf4",
    cursor: "pointer",
  },
  activeButton: {
    background: "#7659d6",
    border: "1px solid #9279ec",
  },
  input: {
    width: "100%",
    boxSizing: "border-box",
    padding: 9,
    borderRadius: 6,
    border: "1px solid #46516a",
    background: "#111722",
    color: "#e8ecf4",
  },
  textarea: {
    width: "100%",
    minHeight: 360,
    boxSizing: "border-box",
    resize: "vertical",
    padding: 14,
    borderRadius: 7,
    border: "1px solid #46516a",
    background: "#0e1420",
    color: "#d9e2f2",
    fontFamily: "ui-monospace, SFMono-Regular, Consolas, monospace",
    fontSize: 13,
    lineHeight: 1.6,
  },
  muted: { color: "#9ba8bd", fontSize: 13 },
  error: { color: "#ff9292", fontSize: 13 },
  success: { color: "#80d9a7", fontSize: 13 },
};

function parseJson(source) {
  try {
    return { valid: true, value: JSON.parse(source), error: null };
  } catch (error) {
    const message = error.message || "Invalid JSON";
    let index = null;

    // Engines that include an error position.
    const position = message.match(/position\s+(\d+)/i);

    if (position) {
      index = Number(position[1]);
    }

    // Fallback for engines that omit the position.
    if (index === null) {
      const missingValue = /:\s*([}\]])/.exec(source);

      if (missingValue) {
        index =
          missingValue.index + missingValue[0].lastIndexOf(missingValue[1]);
      } else {
        const unexpected = message.match(/Unexpected token\s+['"](.?)['"]/i);

        if (unexpected) {
          const token = unexpected[1];
          const tokenIndex = source.lastIndexOf(token);

          if (tokenIndex !== -1) {
            index = tokenIndex;
          }
        }
      }
    }

    if (index === null) {
      index = source.length;
    }

    index = Math.max(0, Math.min(index, source.length));

    const beforeError = source.slice(0, index);
    const lines = beforeError.split("\n");

    return {
      valid: false,
      value: null,
      error: {
        message,
        line: lines.length,
        column: lines[lines.length - 1].length + 1,
      },
    };
  }
}

function typeOf(value) {
  if (value === null) return "null";
  if (Array.isArray(value)) return "array";
  return typeof value;
}

function getAtPath(value, path) {
  return path.reduce((current, key) => current?.[key], value);
}

function setAtPath(value, path, nextValue) {
  if (path.length === 0) return nextValue;

  const [head, ...tail] = path;
  const copy = Array.isArray(value) ? [...value] : { ...value };
  copy[head] = setAtPath(value[head], tail, nextValue);
  return copy;
}

function validateSchema(value, schema, path = "$") {
  const errors = [];

  if (!schema || typeof schema !== "object" || Array.isArray(schema)) {
    return [{ path, message: "Schema must be an object" }];
  }

  const actualType = typeOf(value);
  const expectedType = schema.type;

  if (expectedType) {
    const matches =
      expectedType === actualType ||
      (expectedType === "integer" &&
        typeof value === "number" &&
        Number.isInteger(value));

    if (!matches) {
      return [
        {
          path,
          message: `Expected ${expectedType}, received ${actualType}`,
        },
      ];
    }
  }

  if (schema.enum && !schema.enum.some((item) => Object.is(item, value))) {
    errors.push({
      path,
      message: `Value must be one of: ${schema.enum
        .map((item) => JSON.stringify(item))
        .join(", ")}`,
    });
  }

  if (typeof value === "number") {
    if (schema.minimum !== undefined && value < schema.minimum) {
      errors.push({
        path,
        message: `Must be greater than or equal to ${schema.minimum}`,
      });
    }
    if (schema.maximum !== undefined && value > schema.maximum) {
      errors.push({
        path,
        message: `Must be less than or equal to ${schema.maximum}`,
      });
    }
  }

  if (typeof value === "string") {
    if (schema.minLength !== undefined && value.length < schema.minLength) {
      errors.push({
        path,
        message: `Must contain at least ${schema.minLength} characters`,
      });
    }
    if (schema.maxLength !== undefined && value.length > schema.maxLength) {
      errors.push({
        path,
        message: `Must contain no more than ${schema.maxLength} characters`,
      });
    }
  }

  if (value && typeof value === "object" && !Array.isArray(value)) {
    const required = Array.isArray(schema.required) ? schema.required : [];

    required.forEach((key) => {
      if (!Object.prototype.hasOwnProperty.call(value, key)) {
        errors.push({
          path: `${path}.${key}`,
          message: "Required property is missing",
        });
      }
    });

    if (schema.properties && typeof schema.properties === "object") {
      Object.entries(schema.properties).forEach(([key, childSchema]) => {
        if (Object.prototype.hasOwnProperty.call(value, key)) {
          errors.push(
            ...validateSchema(value[key], childSchema, `${path}.${key}`),
          );
        }
      });
    }
  }

  if (Array.isArray(value) && schema.items) {
    value.forEach((item, index) => {
      errors.push(...validateSchema(item, schema.items, `${path}[${index}]`));
    });
  }

  return errors;
}

function searchJson(value, query, path = "$") {
  if (!query) return [];

  const results = [];
  const normalizedQuery = query.toLowerCase();

  if (Array.isArray(value)) {
    value.forEach((item, index) => {
      results.push(...searchJson(item, query, `${path}[${index}]`));
    });
    return results;
  }

  if (value && typeof value === "object") {
    Object.entries(value).forEach(([key, child]) => {
      const childPath = `${path}.${key}`;

      if (key.toLowerCase().includes(normalizedQuery)) {
        results.push({
          path: childPath,
          value: JSON.stringify(child),
        });
      }

      results.push(...searchJson(child, query, childPath));
    });
    return results;
  }

  if (String(value).toLowerCase().includes(normalizedQuery)) {
    results.push({ path, value: JSON.stringify(value) });
  }

  return results;
}

function TreeNode({ value, path = [], onChange }) {
  const currentType = typeOf(value);
  const pathLabel =
    path.length === 0
      ? "$"
      : path.reduce(
          (label, part) =>
            typeof part === "number" ? `${label}[${part}]` : `${label}.${part}`,
          "$",
        );

  if (currentType === "object" || currentType === "array") {
    const entries = Array.isArray(value)
      ? value.map((item, index) => [index, item])
      : Object.entries(value);

    return (
      <details open style={{ marginLeft: path.length ? 16 : 0, padding: 4 }}>
        <summary style={{ cursor: "pointer", color: "#b8a6ff" }}>
          {path.length ? path[path.length - 1] : "Root"}{" "}
          <span style={styles.muted}>
            {currentType} ({entries.length})
          </span>
        </summary>
        {entries.length === 0 ? (
          <div style={styles.muted}>Empty {currentType}</div>
        ) : (
          entries.map(([key, child]) => (
            <div key={`${pathLabel}-${key}`} style={{ marginTop: 8 }}>
              <div style={{ ...styles.muted, marginBottom: 3 }}>
                {Array.isArray(value) ? `[${key}]` : key}
              </div>
              <TreeNode
                value={child}
                path={[...path, key]}
                onChange={onChange}
              />
            </div>
          ))
        )}
      </details>
    );
  }

  if (currentType === "boolean") {
    return (
      <label style={{ display: "flex", gap: 8, alignItems: "center" }}>
        <input
          type="checkbox"
          aria-label={`Edit ${pathLabel}`}
          data-testid={`tree-value-${pathLabel}`}
          checked={value}
          onChange={(event) => onChange(path, event.target.checked)}
        />
        <span>{String(value)}</span>
      </label>
    );
  }

  if (currentType === "number") {
    return (
      <input
        aria-label={`Edit ${pathLabel}`}
        data-testid={`tree-value-${pathLabel}`}
        type="number"
        style={{ ...styles.input, maxWidth: 220 }}
        value={value}
        onChange={(event) => {
          if (event.target.value !== "") {
            onChange(path, Number(event.target.value));
          }
        }}
      />
    );
  }

  if (currentType === "string") {
    return (
      <input
        aria-label={`Edit ${pathLabel}`}
        data-testid={`tree-value-${pathLabel}`}
        type="text"
        style={{ ...styles.input, maxWidth: 360 }}
        value={value}
        onChange={(event) => onChange(path, event.target.value)}
      />
    );
  }

  return <span style={styles.muted}>null</span>;
}

export function App() {
  const [source, setSource] = useState(INITIAL_JSON);
  const [schemaSource, setSchemaSource] = useState(INITIAL_SCHEMA);
  const [view, setView] = useState("text");
  const [past, setPast] = useState([]);
  const [future, setFuture] = useState([]);
  const [query, setQuery] = useState("");
  const [importError, setImportError] = useState("");

  const parsed = useMemo(() => parseJson(source), [source]);
  const parsedSchema = useMemo(() => parseJson(schemaSource), [schemaSource]);

  const schemaErrors = useMemo(() => {
    if (!parsed.valid || !parsedSchema.valid) return [];
    return validateSchema(parsed.value, parsedSchema.value);
  }, [parsed, parsedSchema]);

  const searchResults = useMemo(() => {
    if (!parsed.valid) return [];
    return searchJson(parsed.value, query);
  }, [parsed, query]);

  const updateSource = (nextSource) => {
    if (nextSource === source) return;
    setPast((items) => [...items.slice(-99), source]);
    setFuture([]);
    setSource(nextSource);
  };

  const updateTreeValue = (path, nextValue) => {
    if (!parsed.valid) return;
    const nextDocument = setAtPath(parsed.value, path, nextValue);
    updateSource(JSON.stringify(nextDocument, null, 2));
  };

  const undo = () => {
    if (past.length === 0) return;
    const previous = past[past.length - 1];
    setPast((items) => items.slice(0, -1));
    setFuture((items) => [source, ...items]);
    setSource(previous);
  };

  const redo = () => {
    if (future.length === 0) return;
    const next = future[0];
    setFuture((items) => items.slice(1));
    setPast((items) => [...items, source]);
    setSource(next);
  };

  const formatJson = () => {
    if (!parsed.valid) return;
    updateSource(JSON.stringify(parsed.value, null, 2));
  };

  const importFile = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();

    reader.onload = () => {
      const content = String(reader.result ?? "");
      const result = parseJson(content);

      if (!result.valid) {
        setImportError(
          result.error.line
            ? `${result.error.message} (line ${result.error.line}, column ${result.error.column})`
            : result.error.message,
        );
        event.target.value = "";
        return;
      }

      setImportError("");
      updateSource(JSON.stringify(result.value, null, 2));
      setView("text");
      event.target.value = "";
    };

    reader.onerror = () => {
      setImportError("Unable to read the selected file.");
      event.target.value = "";
    };

    reader.readAsText(file);
  };

  const exportFile = () => {
    if (!parsed.valid) return;

    const blob = new Blob([JSON.stringify(parsed.value, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");

    anchor.href = url;
    anchor.download = "document.json";
    anchor.click();

    URL.revokeObjectURL(url);
  };

  const validationMessage = !parsed.valid
    ? "Invalid JSON"
    : !parsedSchema.valid
      ? "Invalid schema"
      : schemaErrors.length
        ? `${schemaErrors.length} schema issue(s)`
        : "Valid JSON";

  return (
    <main style={styles.app}>
      <header
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 16,
          flexWrap: "wrap",
          marginBottom: 20,
        }}
      >
        <div>
          <h1 style={{ margin: 0 }}>JSON Editor</h1>
          <p style={styles.muted}>
            Edit, inspect, validate, and manage JSON documents.
          </p>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button
            type="button"
            style={styles.button}
            data-testid="undo-button"
            disabled={!past.length}
            onClick={undo}
          >
            Undo
          </button>
          <button
            type="button"
            style={styles.button}
            data-testid="redo-button"
            disabled={!future.length}
            onClick={redo}
          >
            Redo
          </button>
          <button
            type="button"
            style={styles.button}
            data-testid="format-button"
            disabled={!parsed.valid}
            onClick={formatJson}
          >
            Format
          </button>
          <label style={styles.button}>
            Import JSON
            <input
              type="file"
              accept=".json,application/json"
              data-testid="import-input"
              aria-label="Import JSON"
              onChange={importFile}
              style={{ display: "none" }}
            />
          </label>
          <button
            type="button"
            style={styles.button}
            data-testid="export-button"
            disabled={!parsed.valid}
            onClick={exportFile}
          >
            Export JSON
          </button>
        </div>
      </header>

      <section
        style={{
          ...styles.panel,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
          flexWrap: "wrap",
          marginBottom: 16,
        }}
      >
        <div>
          <strong>Document status</strong>
          <div
            data-testid="validation-status"
            style={
              parsed.valid && parsedSchema.valid && !schemaErrors.length
                ? styles.success
                : styles.error
            }
          >
            {validationMessage}
          </div>
        </div>
        <div style={styles.muted}>
          {parsed.valid
            ? `${JSON.stringify(parsed.value).length} characters`
            : "Fix the JSON syntax to use Tree view and export."}
        </div>
      </section>

      {!parsed.valid && (
        <section
          style={{ ...styles.panel, ...styles.error, marginBottom: 16 }}
          data-testid="error-location"
          role="alert"
        >
          <strong>JSON parsing error</strong>
          <p>{parsed.error.message}</p>
          {parsed.error.line && (
            <p>
              Line {parsed.error.line}, column {parsed.error.column}
            </p>
          )}
        </section>
      )}

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "minmax(0, 1.6fr) minmax(280px, 1fr)",
          gap: 16,
          alignItems: "start",
        }}
      >
        <section style={styles.panel}>
          <div
            style={{
              display: "flex",
              gap: 8,
              marginBottom: 14,
              flexWrap: "wrap",
            }}
          >
            <button
              type="button"
              data-testid="text-view-button"
              aria-pressed={view === "text"}
              style={{
                ...styles.button,
                ...(view === "text" ? styles.activeButton : {}),
              }}
              onClick={() => setView("text")}
            >
              Text view
            </button>
            <button
              type="button"
              data-testid="tree-view-button"
              aria-pressed={view === "tree"}
              style={{
                ...styles.button,
                ...(view === "tree" ? styles.activeButton : {}),
              }}
              disabled={!parsed.valid}
              onClick={() => setView("tree")}
            >
              Tree view
            </button>
          </div>

          {view === "text" ? (
            <textarea
              data-testid="json-editor"
              aria-label="JSON text editor"
              spellCheck="false"
              style={styles.textarea}
              value={source}
              onChange={(event) => updateSource(event.target.value)}
            />
          ) : (
            <div
              data-testid="tree-view"
              style={{
                minHeight: 360,
                maxHeight: 600,
                overflow: "auto",
                padding: 10,
                border: "1px solid #46516a",
                borderRadius: 7,
                background: "#0e1420",
              }}
            >
              {parsed.valid ? (
                <TreeNode value={parsed.value} onChange={updateTreeValue} />
              ) : (
                <p style={styles.error}>Tree view requires valid JSON.</p>
              )}
            </div>
          )}
        </section>

        <div style={{ display: "grid", gap: 16 }}>
          <section style={styles.panel}>
            <h2 style={{ fontSize: 16, marginTop: 0 }}>JSON Schema</h2>
            <textarea
              data-testid="schema-editor"
              aria-label="JSON Schema editor"
              spellCheck="false"
              style={{ ...styles.textarea, minHeight: 210 }}
              value={schemaSource}
              onChange={(event) => setSchemaSource(event.target.value)}
            />
            {!parsedSchema.valid && (
              <p style={styles.error} role="alert">
                Invalid schema: {parsedSchema.error.message}
              </p>
            )}
            {parsed.valid && parsedSchema.valid && (
              <div data-testid="schema-errors" style={{ marginTop: 12 }}>
                {schemaErrors.length === 0 ? (
                  <p style={styles.success}>No schema validation errors.</p>
                ) : (
                  <>
                    <strong style={styles.error}>
                      Schema validation errors
                    </strong>
                    <ul style={{ paddingLeft: 20 }}>
                      {schemaErrors.map((error, index) => (
                        <li
                          key={`${error.path}-${index}`}
                          style={{ ...styles.error, marginTop: 6 }}
                        >
                          <code>{error.path}</code>: {error.message}
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </div>
            )}
          </section>

          <section style={styles.panel}>
            <h2 style={{ fontSize: 16, marginTop: 0 }}>Search JSON</h2>
            <input
              data-testid="search-input"
              aria-label="Search JSON"
              style={styles.input}
              placeholder="Search keys and values..."
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            <div data-testid="search-results" style={{ marginTop: 10 }}>
              {!query ? (
                <p style={styles.muted}>Enter a search term.</p>
              ) : !parsed.valid ? (
                <p style={styles.error}>Fix invalid JSON to search.</p>
              ) : searchResults.length === 0 ? (
                <p style={styles.muted}>No matches found.</p>
              ) : (
                <>
                  <p style={styles.muted}>{searchResults.length} match(es)</p>
                  <ul style={{ paddingLeft: 20 }}>
                    {searchResults.map((result, index) => (
                      <li
                        key={`${result.path}-${index}`}
                        style={{ marginBottom: 7, overflowWrap: "anywhere" }}
                      >
                        <code>{result.path}</code>
                        <div style={styles.muted}>{result.value}</div>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          </section>

          <section style={styles.panel}>
            <h2 style={{ fontSize: 16, marginTop: 0 }}>Import status</h2>
            <div data-testid="import-error" role="status">
              {importError ? (
                <p style={styles.error}>{importError}</p>
              ) : (
                <p style={styles.muted}>No import errors.</p>
              )}
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}

export default App;
