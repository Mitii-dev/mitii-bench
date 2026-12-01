import React from "react";
import { describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App } from "../src/App.jsx";

describe("Workflow Builder", () => {
  it("renders the editor, dependency graph, preview, and version history", () => {
    render(<App />);

    expect(screen.getByTestId("workflow-builder")).toBeInTheDocument();
    expect(screen.getByTestId("workflow-nodes")).toBeInTheDocument();
    expect(screen.getByTestId("dependency-graph")).toBeInTheDocument();
    expect(screen.getByTestId("execution-preview")).toBeInTheDocument();
    expect(screen.getByTestId("version-history")).toBeInTheDocument();
    expect(screen.getByTestId("restore-version-1")).toBeInTheDocument();
  });

  it("updates a node label in the dependency graph", async () => {
    const user = userEvent.setup();
    render(<App />);

    const label = screen.getByTestId("node-label-task-1");
    await user.clear(label);
    await user.type(label, "Verify customer details");

    expect(
      within(screen.getByTestId("dependency-graph")).getByText(
        "Verify customer details",
      ),
    ).toBeInTheDocument();
  });

  it("adds a task node", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByTestId("add-task-node"));

    expect(screen.getByTestId("node-label-task-3")).toBeInTheDocument();
    expect(screen.getByTestId("node-next-task-3")).toHaveValue("end");
  });

  it("adds a condition node with true and false connections", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByTestId("add-condition-node"));

    expect(screen.getByTestId("node-field-condition-3")).toHaveValue("amount");
    expect(screen.getByTestId("node-true-condition-3")).toHaveValue("end");
    expect(screen.getByTestId("node-false-condition-3")).toHaveValue("end");
  });

  it("follows the true branch when the condition is satisfied", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByTestId("run-preview"));

    const result = screen.getByTestId("preview-result");
    expect(result).toHaveTextContent("Execution completed");
    expect(result).toHaveTextContent("Request approval");
    expect(result).toHaveTextContent("True branch selected");
    expect(result).toHaveTextContent("End workflow");
  });

  it("follows the false branch when the condition is not satisfied", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.clear(screen.getByTestId("preview-input"));
    await user.type(screen.getByTestId("preview-input"), "50");
    await user.click(screen.getByTestId("run-preview"));

    const result = screen.getByTestId("preview-result");
    expect(result).toHaveTextContent("Execution completed");
    expect(result).toHaveTextContent("False branch selected");
    expect(result).not.toHaveTextContent("Request approval");
  });

  it("detects a cycle in the workflow", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.clear(screen.getByTestId("node-next-start"));
    await user.type(screen.getByTestId("node-next-start"), "start");
    await user.click(screen.getByText("Validate workflow"));

    expect(screen.getByTestId("validation-errors")).toHaveTextContent(
      "A cycle was detected",
    );
  });

  it("detects a connection to a missing node", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.clear(screen.getByTestId("node-next-task-1"));
    await user.type(screen.getByTestId("node-next-task-1"), "missing-node");
    await user.click(screen.getByText("Validate workflow"));

    expect(screen.getByTestId("validation-errors")).toHaveTextContent(
      'connection target "missing-node" does not exist',
    );
  });

  it("blocks preview when the workflow is invalid", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.clear(screen.getByTestId("node-next-start"));
    await user.type(screen.getByTestId("node-next-start"), "unknown-node");
    await user.click(screen.getByTestId("run-preview"));

    expect(screen.getByTestId("preview-result")).toHaveTextContent(
      "Execution blocked",
    );
    expect(screen.getByTestId("preview-result")).toHaveTextContent(
      "does not exist",
    );
  });

  it("saves and restores workflow versions", async () => {
    const user = userEvent.setup();
    render(<App />);

    const label = screen.getByTestId("node-label-task-1");
    await user.clear(label);
    await user.type(label, "Updated review step");
    await user.click(screen.getByTestId("save-version"));

    expect(screen.getByText("Version 2")).toBeInTheDocument();

    await user.clear(label);
    await user.type(label, "Temporary change");

    await user.click(screen.getByTestId("restore-version-2"));

    expect(screen.getByTestId("node-label-task-1")).toHaveValue(
      "Updated review step",
    );
  });
});
