import React, { useState } from "react";
import { buildSchema, parse, validate } from "graphql";

const INITIAL_SCHEMA = `type Query {
  user(id: ID!): User
  users(limit: Int): [User!]!
}

type User {
  id: ID!
  name: String!
  age: Int
}`;

const INITIAL_OPERATION = `query GetUser {
  user(id: "1") {
    id
    name
    age
  }
}`;

const styles = {
  page: {
    minHeight: "100vh",
    background: "#0b1020",
    color: "#e5e7eb",
    padding: "32px",
    fontFamily: "Inter, system-ui, sans-serif",
  },
  container: {
    maxWidth: "1200px",
    margin: "0 auto",
  },
  heading: {
    fontSize: "28px",
    marginBottom: "8px",
  },
  description: {
    color: "#94a3b8",
    marginBottom: "28px",
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
    gap: "20px",
  },
  panel: {
    background: "#151d31",
    border: "1px solid #29354d",
    borderRadius: "12px",
    padding: "20px",
  },
  label: {
    display: "block",
    fontWeight: 600,
    marginBottom: "12px",
  },
  textarea: {
    width: "100%",
    minHeight: "260px",
    resize: "vertical",
    boxSizing: "border-box",
    padding: "14px",
    borderRadius: "8px",
    border: "1px solid #394762",
    background: "#0b1222",
    color: "#e2e8f0",
    fontFamily: "monospace",
    fontSize: "13px",
    lineHeight: 1.6,
  },
  actions: {
    display: "flex",
    gap: "12px",
    marginTop: "20px",
  },
  button: {
    padding: "11px 20px",
    borderRadius: "8px",
    border: "none",
    cursor: "pointer",
    fontWeight: 600,
  },
  primary: {
    background: "#6366f1",
    color: "#fff",
  },
  secondary: {
    background: "#29354d",
    color: "#e2e8f0",
  },
  results: {
    marginTop: "24px",
  },
  error: {
    padding: "12px",
    marginTop: "10px",
    borderRadius: "8px",
    background: "#351d29",
    border: "1px solid #783747",
    color: "#fca5a5",
    fontSize: "13px",
  },
  success: {
    padding: "14px",
    borderRadius: "8px",
    background: "#14372d",
    border: "1px solid #28634d",
    color: "#86efac",
  },
};

export function App() {
  const [schema, setSchema] = useState(INITIAL_SCHEMA);
  const [operation, setOperation] = useState(INITIAL_OPERATION);
  const [result, setResult] = useState(null);

  const handleValidation = () => {
    setResult(null);

    if (!schema.trim() || !operation.trim()) {
      const missingFields = [];

      if (!schema.trim()) missingFields.push("Schema");
      if (!operation.trim()) missingFields.push("Operation");

      const message =
        missingFields.length === 1
          ? `${missingFields[0]} is required.`
          : `${missingFields.join(" and ")} are required.`;

      setResult({
        status: "error",
        message,
        errors: [{ message, locations: [] }],
      });

      return;
    }
    try {
      const graphqlSchema = buildSchema(schema);
      const document = parse(operation);

      const errors = validate(graphqlSchema, document);

      if (errors.length > 0) {
        setResult({
          status: "error",
          errors: errors.map((error) => ({
            message: error.message,
            locations: error.locations || [],
          })),
        });
        return;
      }

      setResult({
        status: "success",
        errors: [],
      });
    } catch (error) {
      setResult({
        status: "error",
        errors: [
          {
            message: error.message || "Unable to validate GraphQL document.",
            locations: error.locations || [],
          },
        ],
      });
    }
  };

  const handleReset = () => {
    setSchema(INITIAL_SCHEMA);
    setOperation(INITIAL_OPERATION);
    setResult(null);
  };

  return (
    <main style={styles.page} data-testid="graphql-validator">
      <div style={styles.container}>
        <header>
          <h1 style={styles.heading}>GraphQL Operation Validator</h1>
          <p style={styles.description}>
            Validate GraphQL operations against your schema and identify errors
            before execution.
          </p>
        </header>

        <section style={styles.grid}>
          <div style={styles.panel}>
            <label htmlFor="schema-editor" style={styles.label}>
              GraphQL Schema
            </label>

            <textarea
              id="schema-editor"
              data-testid="schema-editor"
              aria-label="GraphQL Schema"
              value={schema}
              onChange={(event) => {
                setSchema(event.target.value);
                setResult(null);
              }}
              style={styles.textarea}
              spellCheck={false}
            />
          </div>

          <div style={styles.panel}>
            <label htmlFor="operation-editor" style={styles.label}>
              GraphQL Operation
            </label>

            <textarea
              id="operation-editor"
              data-testid="operation-editor"
              aria-label="GraphQL Operation"
              value={operation}
              onChange={(event) => {
                setOperation(event.target.value);
                setResult(null);
              }}
              style={styles.textarea}
              spellCheck={false}
            />
          </div>
        </section>

        <div style={styles.actions}>
          <button
            type="button"
            data-testid="validate-operation"
            onClick={handleValidation}
            style={{ ...styles.button, ...styles.primary }}
          >
            Validate Operation
          </button>

          <button
            type="button"
            data-testid="reset-operation"
            onClick={handleReset}
            style={{ ...styles.button, ...styles.secondary }}
          >
            Reset
          </button>
        </div>

        <section
          style={styles.results}
          data-testid="validation-results"
          aria-live="polite"
        >
          {result && (
            <>
              <h2>Validation Results</h2>

              <div
                data-testid="validation-status"
                role="status"
                style={
                  result.status === "success" ? styles.success : styles.error
                }
              >
                {result.status === "success"
                  ? "Validation successful. No errors found."
                  : result.message ||
                    `Validation failed. ${result.errors.length} error(s) found.`}
              </div>

              {result.errors.length > 0 && (
                <div data-testid="validation-errors">
                  {result.errors.map((error, index) => (
                    <div key={`${index}-${error.message}`} style={styles.error}>
                      <strong>Error {index + 1}</strong>
                      <p>{error.message}</p>

                      {(error.locations ?? []).map(
                        (location, locationIndex) => (
                          <small key={locationIndex}>
                            Line {location.line}, Column {location.column}
                          </small>
                        ),
                      )}
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </main>
  );
}
