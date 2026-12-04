import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { App } from "../src/App.jsx";

afterEach(cleanup);

const validSchema = {
  page: {
    title: "Test Page",
    description: "A page for testing.",
  },
  blocks: {
    shared: {
      type: "heading",
      props: {
        text: "Shared heading",
        level: 2,
      },
    },
  },
  widgets: [
    {
      id: "intro",
      type: "text",
      props: {
        text: "Intro content",
      },
    },
    {
      id: "shared-instance",
      type: "reuse",
      block: "shared",
    },
  ],
};

function submitSchema(schemaText) {
  fireEvent.change(screen.getByTestId("schema-editor"), {
    target: { value: schemaText },
  });
  fireEvent.click(screen.getByTestId("render-schema"));
}

describe("Schema-driven page renderer", () => {
  it("renders the initial example schema", () => {
    render(<App />);

    expect(screen.getByTestId("page-title")).toHaveTextContent(
      "Product Overview",
    );
    expect(screen.getByText("Welcome to the platform")).toBeInTheDocument();
    expect(screen.getAllByTestId("reusable-block")).toHaveLength(2);
  });

  it("renders a valid custom schema", () => {
    render(<App />);

    submitSchema(JSON.stringify(validSchema));

    expect(screen.getByTestId("page-title")).toHaveTextContent("Test Page");
    expect(screen.getByText("Intro content")).toBeInTheDocument();
    expect(screen.getByText("Shared heading")).toBeInTheDocument();
    expect(screen.getByTestId("validation-errors")).toHaveTextContent(
      "Page rendered",
    );
  });

  it("renders all supported widget types", () => {
    render(<App />);

    const schema = {
      ...validSchema,
      widgets: [
        {
          id: "heading",
          type: "heading",
          props: { text: "Heading widget", level: 3 },
        },
        {
          id: "text",
          type: "text",
          props: { text: "Text widget" },
        },
        {
          id: "card",
          type: "card",
          props: { title: "Card title", description: "Card description" },
        },
        {
          id: "button",
          type: "button",
          props: { label: "Action button" },
        },
      ],
    };

    submitSchema(JSON.stringify(schema));

    expect(
      screen.getByRole("heading", { name: "Heading widget" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Text widget")).toBeInTheDocument();
    expect(screen.getByText("Card title")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Action button" }),
    ).toBeInTheDocument();
  });

  it("shows a fallback for an unknown widget type", () => {
    render(<App />);

    const schema = {
      ...validSchema,
      widgets: [
        {
          id: "custom",
          type: "chart-widget",
          props: {},
        },
      ],
    };

    submitSchema(JSON.stringify(schema));

    expect(screen.getByTestId("unknown-widget")).toHaveTextContent(
      "chart-widget",
    );
  });

  it("renders reusable blocks wherever they are referenced", () => {
    render(<App />);

    const schema = {
      ...validSchema,
      widgets: [
        { id: "first", type: "reuse", block: "shared" },
        { id: "second", type: "reuse", block: "shared" },
      ],
    };

    submitSchema(JSON.stringify(schema));

    expect(screen.getAllByTestId("reusable-block")).toHaveLength(2);
    expect(screen.getAllByText("Shared heading")).toHaveLength(2);
  });

  it("rejects invalid JSON and keeps the editor content", () => {
    render(<App />);

    submitSchema("{ invalid json");

    expect(screen.getByTestId("validation-errors")).toHaveTextContent(
      "Invalid JSON",
    );
    expect(screen.getByTestId("schema-editor")).toHaveValue("{ invalid json");
    expect(screen.queryByTestId("page-title")).not.toBeInTheDocument();
  });

  it("rejects duplicate widget IDs", () => {
    render(<App />);

    const schema = {
      ...validSchema,
      widgets: [
        { id: "duplicate", type: "text", props: { text: "One" } },
        { id: "duplicate", type: "text", props: { text: "Two" } },
      ],
    };

    submitSchema(JSON.stringify(schema));

    expect(screen.getByTestId("validation-errors")).toHaveTextContent(
      'Widget ID "duplicate" must be unique.',
    );
    expect(screen.queryByTestId("page-title")).not.toBeInTheDocument();
  });

  it("rejects a reuse widget with a missing block reference", () => {
    render(<App />);

    const schema = {
      ...validSchema,
      widgets: [{ id: "missing", type: "reuse", block: "not-defined" }],
    };

    submitSchema(JSON.stringify(schema));

    expect(screen.getByTestId("validation-errors")).toHaveTextContent(
      "references a missing reusable block",
    );
  });

  it("rejects widgets with invalid props", () => {
    render(<App />);

    const schema = {
      ...validSchema,
      widgets: [
        {
          id: "invalid-props",
          type: "text",
          props: "not-an-object",
        },
      ],
    };

    submitSchema(JSON.stringify(schema));

    expect(screen.getByTestId("validation-errors")).toHaveTextContent(
      "props must be an object",
    );
  });

  it("does not render a page when the page title is missing", () => {
    render(<App />);

    const schema = {
      ...validSchema,
      page: { description: "No title" },
    };

    submitSchema(JSON.stringify(schema));

    expect(screen.getByTestId("validation-errors")).toHaveTextContent(
      "Page title must be a non-empty string.",
    );
    expect(screen.queryByTestId("page-title")).not.toBeInTheDocument();
  });

  it("rejects reusable blocks without a props object", () => {
    render(<App />);

    const schema = {
      ...validSchema,
      blocks: {
        invalid: {
          type: "heading",
        },
      },
    };

    submitSchema(JSON.stringify(schema));

    expect(screen.getByTestId("validation-errors")).toHaveTextContent(
      'Reusable block "invalid" must have a props object.',
    );
  });
});
