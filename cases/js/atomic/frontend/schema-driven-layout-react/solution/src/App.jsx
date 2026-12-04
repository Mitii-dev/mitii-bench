import { useMemo, useState } from "react";

const DEFAULT_SCHEMA = {
  page: {
    title: "Product Overview",
    description: "A configurable page rendered from a JSON schema.",
  },
  blocks: {
    welcome: {
      type: "heading",
      props: {
        text: "Welcome to the platform",
        level: 2,
      },
    },
    contact: {
      type: "card",
      props: {
        title: "Get in touch",
        description: "Our team is ready to help you.",
      },
    },
  },
  widgets: [
    {
      id: "intro",
      type: "text",
      props: {
        text: "This page is generated from a configurable schema.",
      },
    },
    {
      id: "welcome-instance",
      type: "reuse",
      block: "welcome",
    },
    {
      id: "feature-card",
      type: "card",
      props: {
        title: "Reusable components",
        description: "Build pages from small, configurable blocks.",
      },
    },
    {
      id: "contact-instance",
      type: "reuse",
      block: "contact",
    },
  ],
};

const INITIAL_JSON = JSON.stringify(DEFAULT_SCHEMA, null, 2);

function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function validateSchema(schema) {
  const errors = [];

  if (!isObject(schema)) {
    return ["The schema root must be a JSON object."];
  }

  if (!isObject(schema.page)) {
    errors.push("The page property must be an object.");
  } else if (
    typeof schema.page.title !== "string" ||
    !schema.page.title.trim()
  ) {
    errors.push("Page title must be a non-empty string.");
  }

  if (!isObject(schema.blocks)) {
    errors.push("The blocks property must be an object.");
  }

  if (!Array.isArray(schema.widgets)) {
    errors.push("The widgets property must be an array.");
  }

  if (!isObject(schema.blocks) || !Array.isArray(schema.widgets)) {
    return errors;
  }

  Object.entries(schema.blocks).forEach(([name, block]) => {
    if (!isObject(block)) {
      errors.push(`Reusable block "${name}" must be an object.`);
      return;
    }

    if (typeof block.type !== "string" || !block.type.trim()) {
      errors.push(`Reusable block "${name}" must have a non-empty type.`);
    }

    if (!isObject(block.props)) {
      errors.push(`Reusable block "${name}" must have a props object.`);
    }
  });

  const seenIds = new Set();

  schema.widgets.forEach((widget, index) => {
    const label = `Widget at index ${index}`;

    if (!isObject(widget)) {
      errors.push(`${label} must be an object.`);
      return;
    }

    if (typeof widget.id !== "string" || !widget.id.trim()) {
      errors.push(`${label} must have a non-empty string id.`);
    } else if (seenIds.has(widget.id)) {
      errors.push(`Widget ID "${widget.id}" must be unique.`);
    } else {
      seenIds.add(widget.id);
    }

    if (typeof widget.type !== "string" || !widget.type.trim()) {
      errors.push(`${label} must have a non-empty string type.`);
    }

    if (
      Object.prototype.hasOwnProperty.call(widget, "props") &&
      !isObject(widget.props)
    ) {
      errors.push(`${label} props must be an object when supplied.`);
    }

    if (
      widget.type === "reuse" &&
      (typeof widget.block !== "string" ||
        !Object.prototype.hasOwnProperty.call(schema.blocks, widget.block))
    ) {
      errors.push(
        `${label} references a missing reusable block "${widget.block ?? ""}".`,
      );
    }
  });

  return errors;
}

function WidgetContent({ type, props = {}, blockName }) {
  switch (type) {
    case "heading": {
      const requestedLevel = Number(props.level);
      const level =
        Number.isInteger(requestedLevel) &&
        requestedLevel >= 1 &&
        requestedLevel <= 6
          ? requestedLevel
          : 2;

      const HeadingTag = `h${level}`;

      return (
        <HeadingTag style={{ margin: "0 0 8px", color: "#172033" }}>
          {props.text ?? ""}
        </HeadingTag>
      );
    }

    case "text":
      return (
        <p style={{ margin: "0 0 12px", lineHeight: 1.6, color: "#475569" }}>
          {props.text ?? ""}
        </p>
      );

    case "card":
      return (
        <section
          style={{
            padding: 16,
            border: "1px solid #dbe3ee",
            borderRadius: 10,
            background: "#ffffff",
            marginBottom: 12,
          }}
        >
          <h3 style={{ margin: "0 0 8px", color: "#172033" }}>
            {props.title ?? ""}
          </h3>
          <p style={{ margin: 0, lineHeight: 1.5, color: "#475569" }}>
            {props.description ?? ""}
          </p>
        </section>
      );

    case "button":
      return (
        <button
          type="button"
          style={{
            border: 0,
            borderRadius: 8,
            padding: "10px 16px",
            background: "#245b82",
            color: "#ffffff",
            fontWeight: 600,
            cursor: "pointer",
            marginBottom: 12,
          }}
        >
          {props.label ?? "Button"}
        </button>
      );

    default:
      return (
        <div
          data-testid="unknown-widget"
          style={{
            padding: 12,
            border: "1px dashed #d97706",
            borderRadius: 8,
            background: "#fffbeb",
            color: "#92400e",
            marginBottom: 12,
          }}
        >
          Unsupported widget: <strong>{type}</strong>
        </div>
      );
  }
}

function RenderWidget({ widget, blocks, ancestors = [] }) {
  if (widget.type === "reuse") {
    const blockName = widget.block;

    if (ancestors.includes(blockName)) {
      return (
        <div role="alert">Circular reusable block reference: {blockName}</div>
      );
    }

    const block = blocks[blockName];

    if (!block) {
      return (
        <div data-testid="unknown-widget">
          Missing reusable block: {blockName}
        </div>
      );
    }

    return (
      <div
        data-testid="reusable-block"
        data-block-name={blockName}
        style={{ marginBottom: 12 }}
      >
        <WidgetContent
          type={block.type}
          props={block.props}
          blockName={blockName}
        />
      </div>
    );
  }

  return <WidgetContent type={widget.type} props={widget.props} />;
}

export function App() {
  const [jsonText, setJsonText] = useState(INITIAL_JSON);
  const [schema, setSchema] = useState(DEFAULT_SCHEMA);
  const [errors, setErrors] = useState([]);
  const [isRendered, setIsRendered] = useState(true);

  const hasErrors = errors.length > 0;

  const handleRender = () => {
    let parsed;

    try {
      parsed = JSON.parse(jsonText);
    } catch (error) {
      setErrors([`Invalid JSON: ${error.message}`]);
      setIsRendered(false);
      return;
    }

    const validationErrors = validateSchema(parsed);

    setErrors(validationErrors);

    if (validationErrors.length > 0) {
      setIsRendered(false);
      return;
    }

    setSchema(parsed);
    setIsRendered(true);
  };

  const statusMessage = useMemo(() => {
    if (hasErrors) return "Schema validation failed.";
    return isRendered
      ? "Schema is valid. Page rendered."
      : "Enter a schema to render.";
  }, [hasErrors, isRendered]);

  return (
    <main
      style={{
        maxWidth: 1080,
        margin: "0 auto",
        padding: 24,
        fontFamily: "Arial, sans-serif",
        color: "#172033",
      }}
    >
      <header style={{ marginBottom: 24 }}>
        <h1 style={{ margin: "0 0 8px" }}>Schema-Driven Page Renderer</h1>
        <p style={{ margin: 0, color: "#64748b" }}>
          Configure a page with JSON, reusable blocks, and widget definitions.
        </p>
      </header>

      <section
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
          gap: 24,
          alignItems: "start",
        }}
      >
        <div>
          <label
            htmlFor="schema-editor"
            style={{ display: "block", fontWeight: 700, marginBottom: 8 }}
          >
            Page schema (JSON)
          </label>

          <textarea
            id="schema-editor"
            data-testid="schema-editor"
            value={jsonText}
            onChange={(event) => setJsonText(event.target.value)}
            spellCheck="false"
            style={{
              width: "100%",
              minHeight: 420,
              boxSizing: "border-box",
              padding: 12,
              border: "1px solid #cbd5e1",
              borderRadius: 8,
              fontFamily: "monospace",
              fontSize: 13,
              lineHeight: 1.5,
              resize: "vertical",
            }}
          />

          <button
            type="button"
            data-testid="render-schema"
            onClick={handleRender}
            style={{
              marginTop: 12,
              border: 0,
              borderRadius: 8,
              padding: "11px 18px",
              background: "#245b82",
              color: "#ffffff",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            Validate and render
          </button>

          <div
            data-testid="validation-errors"
            aria-live="polite"
            style={{
              marginTop: 16,
              padding: 12,
              borderRadius: 8,
              background: hasErrors ? "#fef2f2" : "#f0fdf4",
              color: hasErrors ? "#991b1b" : "#166534",
              border: `1px solid ${hasErrors ? "#fecaca" : "#bbf7d0"}`,
            }}
          >
            <strong>{statusMessage}</strong>

            {hasErrors && (
              <ul style={{ margin: "8px 0 0", paddingLeft: 20 }}>
                {errors.map((error, index) => (
                  <li key={`${index}-${error}`}>{error}</li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <section
          data-testid="page-renderer"
          aria-label="Rendered page"
          style={{
            minHeight: 300,
            padding: 20,
            border: "1px solid #dbe3ee",
            borderRadius: 12,
            background: "#f8fafc",
          }}
        >
          {isRendered && !hasErrors ? (
            <>
              <header style={{ marginBottom: 20 }}>
                <h2
                  data-testid="page-title"
                  style={{ margin: "0 0 8px", fontSize: 26 }}
                >
                  {schema.page.title}
                </h2>

                {schema.page.description && (
                  <p style={{ margin: 0, color: "#64748b", lineHeight: 1.5 }}>
                    {schema.page.description}
                  </p>
                )}
              </header>

              <div>
                {schema.widgets.map((widget) => (
                  <div key={widget.id} data-widget-id={widget.id}>
                    <RenderWidget widget={widget} blocks={schema.blocks} />
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div style={{ color: "#64748b" }}>
              The page will appear here after a valid schema is submitted.
            </div>
          )}
        </section>
      </section>
    </main>
  );
}
