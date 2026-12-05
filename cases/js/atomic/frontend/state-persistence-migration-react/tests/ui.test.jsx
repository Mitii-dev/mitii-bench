import React from "react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { App } from "../src/App.jsx";

const STORAGE_KEY = "mitii-workspace-state";

function readStoredRecord() {
  return JSON.parse(localStorage.getItem(STORAGE_KEY));
}

function renderApp() {
  return render(<App />);
}

function addTask(title) {
  fireEvent.change(screen.getByTestId("task-title-input"), {
    target: { value: title },
  });
  fireEvent.click(screen.getByTestId("add-task"));
}

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe("Persisted State Version Migration", () => {
  it("starts with an empty default workspace and persists version 3", () => {
    renderApp();

    expect(screen.getByText("No tasks yet.")).toBeInTheDocument();

    const record = readStoredRecord();
    expect(record.version).toBe(3);
    expect(record.data.tasks).toEqual([]);
    expect(record.data.settings.theme).toBe("light");
    expect(record.data.nextId).toBe(1);
  });

  it("persists added tasks and completion changes", () => {
    renderApp();

    addTask("Prepare release");

    let record = readStoredRecord();
    expect(record.version).toBe(3);
    expect(record.data.tasks).toEqual([
      { id: 1, title: "Prepare release", completed: false },
    ]);
    expect(record.data.nextId).toBe(2);

    fireEvent.click(screen.getByTestId("task-complete-1"));

    record = readStoredRecord();
    expect(record.data.tasks[0].completed).toBe(true);
  });

  it("restores persisted tasks and theme after remount", () => {
    const firstRender = renderApp();

    addTask("Review pull request");
    fireEvent.click(screen.getByTestId("theme-toggle"));

    firstRender.unmount();

    renderApp();

    expect(screen.getByText("Review pull request")).toBeInTheDocument();
    expect(screen.getByTestId("task-complete-1")).not.toBeChecked();
    expect(readStoredRecord().data.settings.theme).toBe("dark");
    expect(screen.getByTestId("theme-toggle")).toHaveTextContent(
      "Switch to light theme",
    );
  });

  it("migrates version 1 data sequentially to version 3", () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 1,
        tasks: [
          { id: 4, title: "Legacy task", done: true },
          { id: 7, title: "Another task", done: false },
        ],
        theme: "dark",
      }),
    );

    renderApp();

    expect(screen.getByText("Legacy task")).toBeInTheDocument();
    expect(screen.getByText("Another task")).toBeInTheDocument();
    expect(screen.getByTestId("task-complete-4")).toBeChecked();

    const record = readStoredRecord();
    expect(record.version).toBe(3);
    expect(record.data.tasks).toEqual([
      { id: 4, title: "Legacy task", completed: true },
      { id: 7, title: "Another task", completed: false },
    ]);
    expect(record.data.settings.theme).toBe("dark");
    expect(record.data.nextId).toBe(8);
    expect(screen.getByTestId("persistence-status")).toHaveTextContent(
      /migrated to version 3/i,
    );
  });

  it("migrates version 2 data to version 3", () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 2,
        data: {
          items: [{ id: 3, label: "Version two task", completed: false }],
          preferences: { theme: "dark" },
        },
      }),
    );

    renderApp();

    expect(screen.getByText("Version two task")).toBeInTheDocument();

    const record = readStoredRecord();
    expect(record.version).toBe(3);
    expect(record.data.tasks).toEqual([
      { id: 3, title: "Version two task", completed: false },
    ]);
    expect(record.data.settings.theme).toBe("dark");
    expect(record.data.nextId).toBe(4);
  });

  it("ignores malformed task entries during migration", () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 1,
        tasks: [
          { id: 2, title: "Valid task", done: false },
          { id: -1, title: "Invalid ID", done: false },
          { id: 3, title: "Missing completion" },
          { id: 4, title: "   ", done: true },
        ],
        theme: "invalid-theme",
      }),
    );

    renderApp();

    const record = readStoredRecord();
    expect(record.version).toBe(3);
    expect(record.data.tasks).toEqual([
      { id: 2, title: "Valid task", completed: false },
    ]);
    expect(record.data.settings.theme).toBe("light");
    expect(record.data.nextId).toBe(3);
  });

  it("recovers from invalid JSON without crashing", () => {
    localStorage.setItem(STORAGE_KEY, "{not-valid-json");

    renderApp();

    expect(screen.getByText("No tasks yet.")).toBeInTheDocument();
    expect(screen.getByTestId("persistence-status")).toHaveTextContent(
      /corrupted or unsupported/i,
    );

    const record = readStoredRecord();
    expect(record.version).toBe(3);
    expect(record.data.tasks).toEqual([]);
    expect(record.data.settings.theme).toBe("light");
    expect(record.data.nextId).toBe(1);
  });

  it("recovers from an unsupported future schema version", () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 99,
        data: { tasks: [] },
      }),
    );

    renderApp();

    expect(screen.getByText("No tasks yet.")).toBeInTheDocument();
    expect(screen.getByTestId("persistence-status")).toHaveTextContent(
      /corrupted or unsupported/i,
    );
    expect(readStoredRecord().version).toBe(3);
  });

  it("rejects empty task titles", () => {
    renderApp();

    addTask("   ");

    expect(screen.getByText("No tasks yet.")).toBeInTheDocument();
    expect(readStoredRecord().data.tasks).toEqual([]);
  });

  it("trims task titles and assigns increasing IDs", () => {
    renderApp();

    addTask("  First task  ");
    addTask("Second task");

    expect(screen.getByText("First task")).toBeInTheDocument();
    expect(screen.getByTestId("task-item-2")).toBeInTheDocument();

    const record = readStoredRecord();
    expect(record.data.tasks.map((task) => task.id)).toEqual([1, 2]);
    expect(record.data.nextId).toBe(3);
  });

  it("persists theme changes", () => {
    renderApp();

    fireEvent.click(screen.getByTestId("theme-toggle"));

    expect(readStoredRecord().data.settings.theme).toBe("dark");
  });

  it("resets tasks, theme, and next ID and persists the default state", () => {
    renderApp();

    addTask("Temporary task");
    fireEvent.click(screen.getByTestId("theme-toggle"));

    fireEvent.click(screen.getByTestId("reset-state"));

    expect(screen.getByText("No tasks yet.")).toBeInTheDocument();
    expect(screen.getByTestId("persistence-status")).toHaveTextContent(
      /workspace reset/i,
    );

    const record = readStoredRecord();
    expect(record.version).toBe(3);
    expect(record.data).toEqual({
      tasks: [],
      settings: { theme: "light" },
      nextId: 1,
    });

    addTask("New task");
    expect(screen.getByTestId("task-item-1")).toBeInTheDocument();
  });
});
