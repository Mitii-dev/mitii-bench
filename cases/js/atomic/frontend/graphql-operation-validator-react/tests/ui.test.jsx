import { afterEach, describe, expect, it } from "vitest";
import { render, screen, cleanup, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App } from "../src/App.jsx";

afterEach(() => {
  cleanup();
});

const DEFAULT_SCHEMA = `
type Query {
  user(id: ID!): User
  users(limit: Int): [User!]!
}

type User {
  id: ID!
  name: String!
  age: Int
}
`;

async function setup(schema = DEFAULT_SCHEMA) {
  const user = userEvent.setup();
  render(<App />);

  const schemaEditor = screen.getByTestId("schema-editor");
  fireEvent.change(schemaEditor, {
    target: { value: schema },
  });

  return user;
}

async function validateOperation(user, operation) {
  const operationEditor = screen.getByTestId("operation-editor");

  fireEvent.change(operationEditor, {
    target: { value: operation },
  });

  await user.click(screen.getByTestId("validate-operation"));
}

describe("GraphQL Operation Validator", () => {
  it("renders the validator interface", () => {
    render(<App />);

    expect(screen.getByTestId("graphql-validator")).toBeInTheDocument();
    expect(screen.getByTestId("schema-editor")).toBeInTheDocument();
    expect(screen.getByTestId("operation-editor")).toBeInTheDocument();
    expect(screen.getByTestId("validate-operation")).toBeInTheDocument();
  });

  it("accepts a valid GraphQL operation", async () => {
    const user = await setup();

    await validateOperation(
      user,
      `query {
        user(id: "1") {
          id
          name
        }
      }`,
    );

    expect(screen.getByTestId("validation-status")).toHaveTextContent(
      /validation successful/i,
    );
  });

  it("detects unknown fields", async () => {
    const user = await setup();

    await validateOperation(
      user,
      `query {
        user(id: "1") {
          id
          unknownField
        }
      }`,
    );

    expect(screen.getByTestId("validation-errors")).toHaveTextContent(
      /unknownField/i,
    );
  });

  it("detects invalid arguments", async () => {
    const user = await setup();

    await validateOperation(
      user,
      `query {
        user(id: "1", invalidArg: "test") {
          id
        }
      }`,
    );

    expect(screen.getByTestId("validation-errors")).toHaveTextContent(
      /invalidArg/i,
    );
  });

  it("detects incompatible argument types", async () => {
    const user = await setup();

    await validateOperation(
      user,
      `query {
        user(id: true) {
          id
        }
      }`,
    );

    expect(screen.getByTestId("validation-errors")).toHaveTextContent(/ID/i);
  });

  it("detects invalid field selections", async () => {
    const user = await setup();

    await validateOperation(
      user,
      `query {
        user(id: true)
      }`,
    );

    expect(screen.getByTestId("validation-errors")).toHaveTextContent(
      /selection of subfields/i,
    );
  });

  it("detects multiple errors in one operation", async () => {
    const user = await setup();

    await validateOperation(
      user,
      `query {
        unknownRoot
        user(id: "1", invalidArg: "x") {
          unknownField
        }
      }`,
    );

    const errors = screen.getByTestId("validation-errors");

    expect(errors).toHaveTextContent(/unknownRoot/i);
    expect(errors).toHaveTextContent(/invalidArg/i);
    expect(errors).toHaveTextContent(/unknownField/i);
  });

  it("reports malformed GraphQL syntax", async () => {
    const user = await setup();

    await validateOperation(
      user,
      `query {
        user(id: "1") {
          id
      `,
    );

    expect(screen.getByTestId("validation-status")).toHaveTextContent(
      /validation failed/i,
    );
  });

  it("reports invalid schema definitions", async () => {
    const user = await setup();

    fireEvent.change(screen.getByTestId("schema-editor"), {
      target: {
        value: "type Query { user(id: UnknownType): User }",
      },
    });

    await user.click(screen.getByTestId("validate-operation"));

    expect(screen.getByTestId("validation-status")).toHaveTextContent(
      /validation failed/i,
    );
  });

  it("prevents validation when inputs are empty", async () => {
    const user = await setup();

    await user.clear(screen.getByTestId("operation-editor"));
    await user.click(screen.getByTestId("validate-operation"));

    expect(screen.getByTestId("validation-status")).toHaveTextContent(
      /required/i,
    );
  });

  it("clears previous results when an editor changes", async () => {
    const user = await setup();

    await validateOperation(user, `query { user(id: "1") { unknownField } }`);

    expect(screen.getByTestId("validation-results")).toHaveTextContent(
      /validation failed/i,
    );

    await user.type(screen.getByTestId("operation-editor"), " ");

    expect(screen.getByTestId("validation-results")).not.toHaveTextContent(
      /validation failed/i,
    );
  });

  it("resets both editors and validation results", async () => {
    const user = await setup();

    await validateOperation(user, `query { user(id: "1") { unknownField } }`);

    await user.click(screen.getByTestId("reset-operation"));

    expect(screen.getByTestId("operation-editor").value).toContain("GetUser");

    expect(screen.getByTestId("schema-editor").value).toContain("type Query");

    expect(screen.getByTestId("validation-results")).not.toHaveTextContent(
      /validation failed/i,
    );
  });
});
