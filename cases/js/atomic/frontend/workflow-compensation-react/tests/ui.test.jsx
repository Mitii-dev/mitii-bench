import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { App } from "../src/App.jsx";

describe("Compensating Workflow Actions", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.runOnlyPendingTimers();
    vi.useRealTimers();
  });

  async function finishWorkflow() {
    await act(async () => {
      await vi.runAllTimersAsync();
    });
  }

  function stepAt(index) {
    return screen.getAllByTestId("workflow-step")[index];
  }

  it("renders the initial workflow and three steps", () => {
    render(<App />);

    expect(screen.getByTestId("workflow-engine")).toBeInTheDocument();
    expect(screen.getByTestId("workflow-status")).toHaveTextContent("Idle");
    expect(screen.getAllByTestId("workflow-step")).toHaveLength(3);
    expect(screen.getByTestId("execution-log")).toBeInTheDocument();
  });

  it("adds a step with its compensation action", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("add-step-name"), {
      target: { value: "Send confirmation" },
    });
    fireEvent.change(screen.getByTestId("add-step-compensation"), {
      target: { value: "Revoke confirmation" },
    });
    fireEvent.click(screen.getByTestId("add-step"));

    expect(screen.getAllByTestId("workflow-step")).toHaveLength(4);
    const addedStep = screen.getAllByTestId("workflow-step")[3];

    expect(addedStep).toHaveTextContent("Send confirmation");
    expect(addedStep).toHaveTextContent("Revoke confirmation");
  });

  it("executes all operations sequentially when they succeed", async () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("run-workflow"));

    expect(screen.getByTestId("workflow-status")).toHaveTextContent("Running");

    await finishWorkflow();

    expect(screen.getByTestId("workflow-status")).toHaveTextContent(
      "Succeeded",
    );

    expect(stepAt(0)).toHaveTextContent("Completed");
    expect(stepAt(1)).toHaveTextContent("Completed");
    expect(stepAt(2)).toHaveTextContent("Completed");

    const log = screen.getByTestId("execution-log").textContent;
    expect(log.indexOf("Completed: Reserve inventory")).toBeLessThan(
      log.indexOf("Started: Charge payment"),
    );
    expect(log.indexOf("Completed: Charge payment")).toBeLessThan(
      log.indexOf("Started: Create shipment"),
    );
  });

  it("compensates completed operations in reverse order after a forward failure", async () => {
    render(<App />);

    fireEvent.click(screen.getAllByTestId("fail-forward")[2]);
    fireEvent.click(screen.getByTestId("run-workflow"));

    await finishWorkflow();

    expect(screen.getByTestId("workflow-status")).toHaveTextContent("Failed");
    expect(stepAt(0)).toHaveTextContent("Compensated");
    expect(stepAt(1)).toHaveTextContent("Compensated");
    expect(stepAt(2)).toHaveTextContent("Failed");

    const log = screen.getByTestId("execution-log").textContent;

    expect(log.indexOf("Compensating: Refund payment")).toBeLessThan(
      log.indexOf("Compensating: Release reserved inventory"),
    );

    expect(log).not.toContain("Compensating: Cancel shipment");
  });

  it("skips later operations after a forward failure", async () => {
    render(<App />);

    fireEvent.click(screen.getAllByTestId("fail-forward")[1]);
    fireEvent.click(screen.getByTestId("run-workflow"));

    await finishWorkflow();

    expect(stepAt(0)).toHaveTextContent("Compensated");
    expect(stepAt(1)).toHaveTextContent("Failed");
    expect(stepAt(2)).toHaveTextContent("Skipped");

    expect(screen.getByTestId("execution-log")).not.toHaveTextContent(
      "Started: Create shipment",
    );
  });

  it("continues remaining compensations when one compensation fails", async () => {
    render(<App />);

    fireEvent.click(screen.getAllByTestId("fail-forward")[2]);
    fireEvent.click(screen.getAllByTestId("fail-compensation")[1]);
    fireEvent.click(screen.getByTestId("run-workflow"));

    await finishWorkflow();

    expect(screen.getByTestId("workflow-status")).toHaveTextContent(
      "Compensation Failed",
    );

    expect(stepAt(1)).toHaveTextContent("Compensation Failed");
    expect(stepAt(0)).toHaveTextContent("Compensated");

    expect(screen.getByTestId("execution-log")).toHaveTextContent(
      "Compensation failed: Refund payment",
    );

    expect(screen.getByTestId("execution-log")).toHaveTextContent(
      "Compensated: Release reserved inventory",
    );
  });

  it("does not allow a second execution while the workflow is busy", async () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("run-workflow"));

    expect(screen.getByTestId("run-workflow")).toBeDisabled();

    fireEvent.click(screen.getByTestId("run-workflow"));

    await finishWorkflow();

    const logEntries = screen.getAllByTestId("execution-log-entry");
    const startEvents = logEntries.filter((entry) =>
      entry.textContent.includes("Workflow execution started"),
    );

    expect(startEvents).toHaveLength(1);
    expect(screen.getByTestId("workflow-status")).toHaveTextContent(
      "Succeeded",
    );
  });

  it("reset restores step states and clears the log without removing failure settings", async () => {
    render(<App />);

    fireEvent.click(screen.getAllByTestId("fail-forward")[2]);
    fireEvent.click(screen.getByTestId("run-workflow"));

    await finishWorkflow();

    expect(screen.getByTestId("workflow-status")).toHaveTextContent("Failed");

    fireEvent.click(screen.getByTestId("reset-workflow"));

    expect(screen.getByTestId("workflow-status")).toHaveTextContent("Idle");
    expect(screen.getByTestId("execution-log")).toHaveTextContent(
      "No execution events yet.",
    );

    expect(stepAt(0)).toHaveTextContent("Pending");
    expect(stepAt(1)).toHaveTextContent("Pending");
    expect(stepAt(2)).toHaveTextContent("Pending");
    expect(screen.getAllByTestId("fail-forward")[2]).toBeChecked();
  });

  it("disables reset while the workflow is running", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("run-workflow"));

    expect(screen.getByTestId("reset-workflow")).toBeDisabled();
  });
});
