import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App } from "../src/App.jsx";

afterEach(cleanup);

describe("Diagram Rule Validator", () => {
  it("renders the initial graph and validation controls", () => {
    render(<App />);

    expect(screen.getByTestId("diagram-validator")).toBeInTheDocument();
    expect(screen.getByTestId("node-list")).toHaveTextContent("Start");
    expect(screen.getByTestId("node-list")).toHaveTextContent("Worker");
    expect(screen.getByTestId("connection-list")).toHaveTextContent("Start");
    expect(screen.getByTestId("required-start-api-rule")).toBeChecked();
    expect(screen.getByTestId("cycle-detection-rule")).toBeChecked();
  });

  it("reports a node whose type is not allowed", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByTestId("validate-diagram"));

    expect(screen.getByTestId("validation-summary")).toHaveTextContent(
      "Validation failed",
    );
    expect(screen.getByTestId("validation-findings")).toHaveTextContent(
      'Worker uses disallowed node type "Worker".',
    );
  });

  it("allows users to configure permitted node types", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByTestId("allowed-type-worker"));
    await user.click(screen.getByTestId("validate-diagram"));

    expect(screen.getByTestId("validation-summary")).toHaveTextContent(
      "Validation passed",
    );
    expect(screen.getByTestId("validation-findings")).toHaveTextContent(
      "No rule violations found",
    );
  });

  it("reports a missing required connection", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(
      screen.getByRole("button", {
        name: "Remove connection Start to API",
      }),
    );
    await user.click(screen.getByTestId("validate-diagram"));

    expect(screen.getByTestId("validation-findings")).toHaveTextContent(
      "Required connection Start → API is missing.",
    );
  });

  it("does not report a disabled required-connection rule", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(
      screen.getByRole("button", {
        name: "Remove connection Start to API",
      }),
    );
    await user.click(screen.getByTestId("required-start-api-rule"));
    await user.click(screen.getByTestId("allowed-type-worker"));
    await user.click(screen.getByTestId("validate-diagram"));

    expect(screen.getByTestId("validation-summary")).toHaveTextContent(
      "Validation passed",
    );
  });

  it("detects a directed cycle", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.selectOptions(
      screen.getByTestId("connection-source-select"),
      "database",
    );
    await user.selectOptions(
      screen.getByTestId("connection-target-select"),
      "start",
    );
    await user.click(screen.getByRole("button", { name: "Add connection" }));
    await user.click(screen.getByTestId("validate-diagram"));

    expect(screen.getByTestId("validation-findings")).toHaveTextContent(
      "The diagram contains a directed cycle.",
    );
  });

  it("does not report a cycle when cycle detection is disabled", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.selectOptions(
      screen.getByTestId("connection-source-select"),
      "database",
    );
    await user.selectOptions(
      screen.getByTestId("connection-target-select"),
      "start",
    );
    await user.click(screen.getByRole("button", { name: "Add connection" }));
    await user.click(screen.getByTestId("cycle-detection-rule"));
    await user.click(screen.getByTestId("allowed-type-worker"));
    await user.click(screen.getByTestId("validate-diagram"));

    expect(screen.getByTestId("validation-summary")).toHaveTextContent(
      "Validation passed",
    );
  });

  it("adds a node and makes it available as a connection endpoint", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByTestId("node-label-input"), "Queue");
    await user.selectOptions(screen.getByTestId("node-type-select"), "Service");
    await user.click(screen.getByRole("button", { name: "Add node" }));

    expect(screen.getByTestId("node-list")).toHaveTextContent("Queue");

    const targetSelect = screen.getByTestId("connection-target-select");
    expect(
      within(targetSelect).getByRole("option", { name: "Queue" }),
    ).toBeInTheDocument();
  });

  it("rejects duplicate node labels", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByTestId("node-label-input"), "API");
    await user.click(screen.getByRole("button", { name: "Add node" }));

    expect(screen.getByTestId("form-error")).toHaveTextContent(
      "A node with this label already exists.",
    );
    expect(screen.getByTestId("node-list")).toHaveTextContent("API");
    expect(
      screen.getByTestId("node-list").querySelectorAll("strong"),
    ).toHaveLength(4);
  });

  it("rejects duplicate connections", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("button", { name: "Add connection" }));

    expect(screen.getByTestId("form-error")).toHaveTextContent(
      "This connection already exists.",
    );
    expect(screen.getByTestId("connection-list")).toHaveTextContent(
      "Start → API",
    );
    expect(
      screen.getByTestId("connection-list").querySelectorAll("button"),
    ).toHaveLength(2);
  });

  it("clears stale validation results when the graph changes", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByTestId("validate-diagram"));
    expect(screen.getByTestId("validation-summary")).toBeInTheDocument();

    await user.click(screen.getByTestId("allowed-type-worker"));

    expect(screen.queryByTestId("validation-summary")).not.toBeInTheDocument();
  });

  it("reports success when all enabled rules pass", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByTestId("allowed-type-worker"));
    await user.click(screen.getByTestId("validate-diagram"));

    expect(screen.getByTestId("validation-summary")).toHaveTextContent(
      "Validation passed",
    );
    expect(screen.getByTestId("validation-summary")).toHaveTextContent(
      "0 errors found",
    );
  });
});
