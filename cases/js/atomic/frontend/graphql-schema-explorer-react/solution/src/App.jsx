import React, { useMemo, useState } from "react";

const schema = [
  {
    name: "Query",
    kind: "OBJECT",
    description: "The root query type for the application.",
    fields: [
      {
        name: "user",
        type: "User",
        description: "Find a user by their unique identifier.",
        args: [
          {
            name: "id",
            type: "ID!",
            description: "The unique identifier of the user.",
          },
        ],
      },
      {
        name: "posts",
        type: "[Post!]!",
        description: "Retrieve posts, optionally filtered by author.",
        args: [
          {
            name: "authorId",
            type: "ID",
            description: "Filter posts by their author's identifier.",
          },
          {
            name: "limit",
            type: "Int",
            description: "Maximum number of posts to return.",
          },
        ],
      },
      {
        name: "post",
        type: "Post",
        description: "Find a post by its identifier.",
        args: [
          {
            name: "id",
            type: "ID!",
            description: "The post identifier.",
          },
        ],
      },
    ],
  },
  {
    name: "User",
    kind: "OBJECT",
    description: "A registered user in the application.",
    fields: [
      {
        name: "id",
        type: "ID!",
        description: "The unique user identifier.",
        args: [],
      },
      {
        name: "name",
        type: "String!",
        description: "The user's display name.",
        args: [],
      },
      {
        name: "email",
        type: "String!",
        description: "The user's email address.",
        args: [],
      },
      {
        name: "createdAt",
        type: "DateTime!",
        description: "When the user account was created.",
        args: [],
      },
      {
        name: "posts",
        type: "[Post!]!",
        description: "Posts authored by this user.",
        args: [
          {
            name: "limit",
            type: "Int",
            description: "Maximum number of posts to return.",
          },
        ],
      },
    ],
  },
  {
    name: "Post",
    kind: "OBJECT",
    description: "A content post created by a user.",
    fields: [
      {
        name: "id",
        type: "ID!",
        description: "The unique post identifier.",
        args: [],
      },
      {
        name: "title",
        type: "String!",
        description: "The post title.",
        args: [],
      },
      {
        name: "body",
        type: "String!",
        description: "The post content.",
        args: [],
      },
      {
        name: "author",
        type: "User!",
        description: "The user who created this post.",
        args: [],
      },
      {
        name: "comments",
        type: "[Comment!]!",
        description: "Comments associated with this post.",
        args: [
          {
            name: "limit",
            type: "Int",
            description: "Maximum number of comments to return.",
          },
        ],
      },
      {
        name: "createdAt",
        type: "DateTime!",
        description: "When the post was created.",
        args: [],
      },
    ],
  },
  {
    name: "Comment",
    kind: "OBJECT",
    description: "A comment written on a post.",
    fields: [
      {
        name: "id",
        type: "ID!",
        description: "The unique comment identifier.",
        args: [],
      },
      {
        name: "body",
        type: "String!",
        description: "The comment text.",
        args: [],
      },
      {
        name: "author",
        type: "User!",
        description: "The user who wrote the comment.",
        args: [],
      },
      {
        name: "post",
        type: "Post!",
        description: "The post containing this comment.",
        args: [],
      },
      {
        name: "createdAt",
        type: "DateTime!",
        description: "When the comment was created.",
        args: [],
      },
    ],
  },
  {
    name: "ID",
    kind: "SCALAR",
    description: "A unique identifier represented as a string.",
    fields: [],
  },
  {
    name: "String",
    kind: "SCALAR",
    description: "A UTF-8 character sequence.",
    fields: [],
  },
  {
    name: "Int",
    kind: "SCALAR",
    description: "A signed 32-bit integer.",
    fields: [],
  },
  {
    name: "DateTime",
    kind: "SCALAR",
    description: "A date and time represented in ISO 8601 format.",
    fields: [],
  },
];

const styles = {
  app: {
    minHeight: "100vh",
    background: "#f5f7fb",
    color: "#172033",
    fontFamily: "Inter, system-ui, sans-serif",
    padding: "24px",
    boxSizing: "border-box",
  },
  shell: {
    maxWidth: "1400px",
    margin: "0 auto",
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "16px",
    flexWrap: "wrap",
    marginBottom: "24px",
  },
  brand: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
  },
  logo: {
    width: "42px",
    height: "42px",
    borderRadius: "12px",
    display: "grid",
    placeItems: "center",
    background: "#263b80",
    color: "#fff",
    fontWeight: 800,
    fontSize: "20px",
  },
  muted: {
    color: "#718096",
  },
  workspace: {
    display: "flex",
    flexWrap: "wrap",
    gap: "20px",
    alignItems: "flex-start",
  },
  panel: {
    background: "#fff",
    border: "1px solid #e4e9f2",
    borderRadius: "14px",
    boxShadow: "0 5px 20px rgba(25, 40, 75, 0.04)",
  },
  sidebar: {
    padding: "18px",
    flex: "1 1 220px",
  },
  input: {
    width: "100%",
    boxSizing: "border-box",
    padding: "11px 12px",
    border: "1px solid #dce3ef",
    borderRadius: "9px",
    fontSize: "14px",
    outlineColor: "#6479c8",
    margin: "12px 0 16px",
  },
  typeButton: {
    width: "100%",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "8px",
    padding: "10px",
    border: "1px solid transparent",
    borderRadius: "8px",
    background: "transparent",
    textAlign: "left",
    cursor: "pointer",
    color: "#34415c",
    marginBottom: "4px",
  },
  selectedType: {
    background: "#eef1ff",
    border: "1px solid #D79A62",
    color: "#30469a",
  },
  kind: {
    fontSize: "10px",
    fontWeight: 700,
    letterSpacing: "0.06em",
    color: "#8792a8",
  },
  content: {
    padding: "24px",
    minWidth: 0,
    flex: "3 1 560px",
  },
  breadcrumb: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    flexWrap: "wrap",
    fontSize: "13px",
    color: "#718096",
    marginBottom: "18px",
  },
  heading: {
    display: "flex",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "10px",
    marginBottom: "8px",
  },
  pill: {
    padding: "5px 9px",
    borderRadius: "6px",
    background: "#edf1ff",
    color: "#4659a9",
    fontSize: "11px",
    fontWeight: 700,
  },
  field: {
    border: "1px solid #e7ebf3",
    borderRadius: "10px",
    padding: "15px",
    marginTop: "12px",
  },
  fieldTop: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "12px",
    flexWrap: "wrap",
  },
  reference: {
    border: 0,
    background: "#edf1ff",
    color: "#4055a5",
    borderRadius: "6px",
    padding: "5px 8px",
    cursor: "pointer",
    fontFamily: "monospace",
    fontSize: "12px",
  },
  argument: {
    background: "#f7f8fb",
    borderRadius: "8px",
    padding: "10px",
    marginTop: "8px",
    fontSize: "13px",
  },
  button: {
    border: "1px solid #dce3ef",
    background: "#fff",
    color: "#34415c",
    borderRadius: "8px",
    padding: "8px 12px",
    cursor: "pointer",
    fontSize: "13px",
  },
};

function getNamedType(typeName) {
  return typeName.replace(/[\[\]!]/g, "");
}

function isNavigableType(typeName) {
  const name = getNamedType(typeName);
  const target = schema.find((item) => item.name === name);
  return target?.kind === "OBJECT";
}

export function App() {
  const [selectedType, setSelectedType] = useState("Query");
  const [search, setSearch] = useState("");
  const [history, setHistory] = useState([]);

  const selected = schema.find((item) => item.name === selectedType);

  const filteredTypes = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return schema;

    return schema.filter((type) => {
      const typeMatches =
        type.name.toLowerCase().includes(query) ||
        type.kind.toLowerCase().includes(query) ||
        type.description.toLowerCase().includes(query);

      const fieldMatches = type.fields.some(
        (field) =>
          field.name.toLowerCase().includes(query) ||
          field.type.toLowerCase().includes(query) ||
          field.description.toLowerCase().includes(query) ||
          field.args.some(
            (arg) =>
              arg.name.toLowerCase().includes(query) ||
              arg.type.toLowerCase().includes(query),
          ),
      );

      return typeMatches || fieldMatches;
    });
  }, [search]);

  function openType(name) {
    const target = schema.find((item) => item.name === name);
    if (!target || target.kind !== "OBJECT" || target.name === selectedType) {
      return;
    }

    setHistory((previous) => [...previous, selectedType]);
    setSelectedType(name);
  }

  function goBack() {
    if (history.length === 0) return;

    setSelectedType(history[history.length - 1]);
    setHistory((previous) => previous.slice(0, -1));
  }

  function renderTypeReference(typeName) {
    const name = getNamedType(typeName);

    if (!isNavigableType(typeName)) {
      return (
        <span style={{ fontFamily: "monospace", color: "#718096" }}>
          {typeName}
        </span>
      );
    }

    return (
      <button
        type="button"
        data-testid="type-reference"
        aria-label={`Open type ${name}`}
        style={styles.reference}
        onClick={() => openType(name)}
      >
        {typeName}
      </button>
    );
  }

  return (
    <main style={styles.app} data-testid="schema-explorer">
      <div style={styles.shell}>
        <header style={styles.header}>
          <div style={styles.brand}>
            <div style={styles.logo}>G</div>
            <div>
              <h1 style={{ fontSize: "22px", margin: 0 }}>GraphQL Explorer</h1>
              <p
                style={{ ...styles.muted, margin: "4px 0 0", fontSize: "13px" }}
              >
                Explore your schema and relationships
              </p>
            </div>
          </div>

          <div style={{ ...styles.muted, fontSize: "13px" }}>
            {schema.length} schema types
          </div>
        </header>

        <div style={styles.workspace}>
          <aside style={{ ...styles.panel, ...styles.sidebar }}>
            <h2 style={{ fontSize: "15px", margin: 0 }}>Schema types</h2>
            <input
              data-testid="schema-search"
              aria-label="Search schema types and fields"
              placeholder="Search types and fields..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              style={styles.input}
            />

            <div data-testid="type-list">
              {filteredTypes.length === 0 ? (
                <p
                  data-testid="search-empty-state"
                  style={{ ...styles.muted, fontSize: "13px" }}
                >
                  No matching types or fields found.
                </p>
              ) : (
                filteredTypes.map((type) => (
                  <button
                    key={type.name}
                    type="button"
                    data-testid="type-item"
                    aria-pressed={selectedType === type.name}
                    onClick={() => {
                      if (type.kind === "OBJECT") {
                        openType(type.name);
                      } else {
                        setSelectedType(type.name);
                        setHistory([]);
                      }
                    }}
                    style={{
                      ...styles.typeButton,
                      ...(selectedType === type.name
                        ? styles.selectedType
                        : {}),
                    }}
                  >
                    <span>{type.name}</span>
                    <span style={styles.kind}>{type.kind}</span>
                  </button>
                ))
              )}
            </div>
          </aside>

          <section style={{ ...styles.panel, ...styles.content }}>
            <div style={styles.breadcrumb}>
              <button
                type="button"
                data-testid="navigation-back"
                aria-label="Go back to previous type"
                disabled={history.length === 0}
                onClick={goBack}
                style={{
                  ...styles.button,
                  opacity: history.length === 0 ? 0.45 : 1,
                  cursor: history.length === 0 ? "not-allowed" : "pointer",
                }}
              >
                ← Back
              </button>
              <span>Schema</span>
              <span>/</span>
              <strong style={{ color: "#34415c" }}>{selected?.name}</strong>
            </div>

            {selected ? (
              <div data-testid="type-details">
                <div style={styles.heading}>
                  <h2 style={{ fontSize: "25px", margin: 0 }}>
                    {selected.name}
                  </h2>
                  <span style={styles.pill}>{selected.kind}</span>
                </div>

                <p
                  style={{
                    ...styles.muted,
                    fontSize: "14px",
                    marginTop: "8px",
                  }}
                >
                  {selected.description}
                </p>

                {selected.kind === "OBJECT" ? (
                  <>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        marginTop: "28px",
                        gap: "12px",
                      }}
                    >
                      <h3 style={{ fontSize: "16px", margin: 0 }}>Fields</h3>
                      <span style={{ ...styles.muted, fontSize: "12px" }}>
                        {selected.fields.length} fields
                      </span>
                    </div>

                    <div data-testid="field-list">
                      {selected.fields.map((field) => (
                        <article
                          key={field.name}
                          data-testid="field-item"
                          style={styles.field}
                        >
                          <div style={styles.fieldTop}>
                            <strong style={{ fontSize: "14px" }}>
                              {field.name}
                            </strong>
                            {renderTypeReference(field.type)}
                          </div>

                          <p
                            style={{
                              ...styles.muted,
                              fontSize: "13px",
                              margin: "8px 0",
                            }}
                          >
                            {field.description}
                          </p>

                          {field.args.length > 0 && (
                            <div
                              data-testid="field-arguments"
                              style={{ marginTop: "12px" }}
                            >
                              <strong
                                style={{
                                  fontSize: "11px",
                                  color: "#718096",
                                  textTransform: "uppercase",
                                  letterSpacing: "0.06em",
                                }}
                              >
                                Arguments
                              </strong>

                              {field.args.map((arg) => (
                                <div key={arg.name} style={styles.argument}>
                                  <div
                                    style={{
                                      display: "flex",
                                      justifyContent: "space-between",
                                      gap: "8px",
                                    }}
                                  >
                                    <strong>{arg.name}</strong>
                                    <code>{arg.type}</code>
                                  </div>
                                  <p
                                    style={{
                                      ...styles.muted,
                                      margin: "5px 0 0",
                                    }}
                                  >
                                    {arg.description}
                                  </p>
                                  <span
                                    style={{
                                      display: "inline-block",
                                      marginTop: "6px",
                                      color: arg.type.includes("!")
                                        ? "#b45309"
                                        : "#718096",
                                      fontSize: "11px",
                                    }}
                                  >
                                    {arg.type.includes("!")
                                      ? "Required"
                                      : "Optional"}
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}
                        </article>
                      ))}
                    </div>
                  </>
                ) : (
                  <div
                    style={{
                      ...styles.field,
                      marginTop: "24px",
                      color: "#718096",
                      fontSize: "14px",
                    }}
                  >
                    Scalar types do not contain fields or object relationships.
                  </div>
                )}
              </div>
            ) : (
              <p style={styles.muted}>Select a schema type to inspect it.</p>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
