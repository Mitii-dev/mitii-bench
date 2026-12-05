import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { App } from "../src/App.jsx";

describe("Priority Task Queue", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.runOnlyPendingTimers();
    vi.useRealTimers();
  });

  function addTask(name, priority) {
    fireEvent.change(screen.getByTestId("task-name"), {
      target: { value: name },
    });
    fireEvent.change(screen.getByTestId("task-priority"), {
      target: { value: priority },
    });
    fireEvent.click(screen.getByTestId("add-task"));
  }

  function getTask(name) {
    return screen
      .getAllByTestId("task-item")
      .find((item) => item.textContent.includes(name));
  }

  it("renders the queue and its initial state", () => {
    render(<App />);

    expect(screen.getByTestId("task-queue")).toBeInTheDocument();
    expect(screen.getByTestId("queue-status")).toHaveTextContent("Running");
    expect(screen.getByTestId("total-count")).toHaveTextContent("0");
    expect(screen.getByTestId("queued-count")).toHaveTextContent("0");
    expect(screen.getByTestId("running-count")).toHaveTextContent("0");
  });

  it("adds a task and starts it", () => {
    render(<App />);

    addTask("Prepare report", "Normal");

    expect(getTask("Prepare report")).toHaveTextContent("Normal");
    expect(getTask("Prepare report")).toHaveTextContent("Running");
    expect(screen.getByTestId("total-count")).toHaveTextContent("1");
    expect(screen.getByTestId("running-count")).toHaveTextContent("1");
  });

  it("starts higher-priority queued tasks first and preserves FIFO within a priority", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("concurrency-limit"), {
      target: { value: "1" },
    });
    fireEvent.click(screen.getByTestId("pause-queue"));

    addTask("Low priority task", "Low");
    addTask("First high task", "High");
    addTask("Second high task", "High");
    addTask("Normal priority task", "Normal");

    expect(screen.getByTestId("queued-count")).toHaveTextContent("4");

    fireEvent.click(screen.getByTestId("resume-queue"));

    expect(getTask("First high task")).toHaveTextContent("Running");
    expect(getTask("Second high task")).toHaveTextContent("Queued");
    expect(getTask("Low priority task")).toHaveTextContent("Queued");

    act(() => {
      vi.advanceTimersByTime(1200);
    });

    expect(getTask("Second high task")).toHaveTextContent("Running");
  });

  it("does not start queued tasks while paused", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("pause-queue"));
    addTask("Paused task", "High");

    expect(screen.getByTestId("queue-status")).toHaveTextContent("Paused");
    expect(getTask("Paused task")).toHaveTextContent("Queued");
    expect(screen.getByTestId("running-count")).toHaveTextContent("0");

    fireEvent.click(screen.getByTestId("resume-queue"));

    expect(getTask("Paused task")).toHaveTextContent("Running");
  });

  it("enforces the configured concurrency limit", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("concurrency-limit"), {
      target: { value: "1" },
    });

    addTask("Task one", "Normal");
    addTask("Task two", "Normal");
    addTask("Task three", "Normal");

    expect(screen.getByTestId("running-count")).toHaveTextContent("1");
    expect(screen.getByTestId("queued-count")).toHaveTextContent("2");

    fireEvent.change(screen.getByTestId("concurrency-limit"), {
      target: { value: "3" },
    });

    expect(screen.getByTestId("running-count")).toHaveTextContent("3");
    expect(screen.getByTestId("queued-count")).toHaveTextContent("0");
  });

  it("cancels a running task and does not complete it later", () => {
    render(<App />);

    addTask("Cancel me", "High");

    const task = getTask("Cancel me");
    fireEvent.click(within(task).getByTestId("cancel-task"));

    expect(task).toHaveTextContent("Cancelled");
    expect(within(task).getByTestId("cancel-task")).toBeDisabled();

    act(() => {
      vi.advanceTimersByTime(2000);
    });

    expect(getTask("Cancel me")).toHaveTextContent("Cancelled");
    expect(screen.getByTestId("completed-count")).toHaveTextContent("0");
  });

  it("completes a task and starts the next queued task", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("concurrency-limit"), {
      target: { value: "1" },
    });

    addTask("First task", "Normal");
    addTask("Next task", "Normal");

    expect(getTask("First task")).toHaveTextContent("Running");
    expect(getTask("Next task")).toHaveTextContent("Queued");

    act(() => {
      vi.advanceTimersByTime(1200);
    });

    expect(getTask("First task")).toHaveTextContent("Completed");
    expect(getTask("Next task")).toHaveTextContent("Running");
    expect(screen.getByTestId("completed-count")).toHaveTextContent("1");
  });

  it("does not cancel completed tasks", () => {
    render(<App />);

    addTask("Finished task", "Normal");

    act(() => {
      vi.advanceTimersByTime(1200);
    });

    const task = getTask("Finished task");

    expect(task).toHaveTextContent("Completed");
    expect(within(task).getByTestId("cancel-task")).toBeDisabled();
  });

  it("does not start more tasks than the limit after decreasing concurrency", () => {
    render(<App />);

    addTask("Running one", "Normal");
    addTask("Running two", "Normal");
    addTask("Waiting three", "Normal");

    expect(screen.getByTestId("running-count")).toHaveTextContent("2");

    fireEvent.change(screen.getByTestId("concurrency-limit"), {
      target: { value: "1" },
    });

    expect(screen.getByTestId("running-count")).toHaveTextContent("2");
    expect(screen.getByTestId("queued-count")).toHaveTextContent("1");

    act(() => {
      vi.advanceTimersByTime(1200);
    });

    expect(screen.getByTestId("running-count")).toHaveTextContent("1");
    expect(screen.getByTestId("queued-count")).toHaveTextContent("0");
  });
});
