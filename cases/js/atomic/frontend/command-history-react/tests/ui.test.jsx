import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { App } from "../src/App.jsx";

afterEach(() => {
  cleanup();
});

function setup() {
  render(<App />);
}

function addTask(name) {
  fireEvent.change(screen.getByTestId("task-input"), {
    target: { value: name },
  });
  fireEvent.click(screen.getByTestId("add-task"));
}

function taskNames() {
  return [...screen.getByTestId("task-list").querySelectorAll("li")]
    .map((item) => item.querySelector("label span")?.textContent.trim())
    .filter(Boolean);
}

function click(testId) {
  fireEvent.click(screen.getByTestId(testId));
}

describe("Command Pattern History Manager", () => {
  it("adds a task and supports undo and redo", () => {
    setup();

    addTask("Write documentation");

    expect(taskNames()).toEqual(["Write documentation"]);
    expect(screen.getByTestId("undo-count").textContent).toBe("1");

    click("undo-button");

    expect(taskNames()).toEqual([]);
    expect(screen.getByTestId("redo-count").textContent).toBe("1");

    click("redo-button");

    expect(taskNames()).toEqual(["Write documentation"]);
    expect(screen.getByTestId("redo-count").textContent).toBe("0");
  });

  it("rejects empty task names", () => {
    setup();

    addTask("   ");

    expect(taskNames()).toEqual([]);
    expect(screen.getByTestId("history-status").textContent).toMatch(
      /cannot be empty/i,
    );
    expect(screen.getByTestId("undo-count").textContent).toBe("0");
  });

  it("restores a deleted task at its original position", () => {
    setup();

    addTask("First");
    addTask("Second");
    addTask("Third");

    click("delete-task-2");

    expect(taskNames()).toEqual(["First", "Third"]);

    click("undo-button");

    expect(taskNames()).toEqual(["First", "Second", "Third"]);
  });

  it("undoes and redoes completion changes", () => {
    setup();

    addTask("Review pull request");

    const checkbox = screen.getByTestId("complete-task-1");

    fireEvent.click(checkbox);
    expect(checkbox.checked).toBe(true);

    click("undo-button");
    expect(screen.getByTestId("complete-task-1").checked).toBe(false);

    click("redo-button");
    expect(screen.getByTestId("complete-task-1").checked).toBe(true);
  });

  it("clears redo history when a new command is executed", () => {
    setup();

    addTask("First");
    addTask("Second");

    click("undo-button");

    expect(screen.getByTestId("redo-count").textContent).toBe("1");

    addTask("Third");

    expect(taskNames()).toEqual(["First", "Third"]);
    expect(screen.getByTestId("redo-count").textContent).toBe("0");
    expect(screen.getByTestId("redo-button").disabled).toBe(true);
  });

  it("commits a group as one undo and redo entry", () => {
    setup();

    click("start-group");
    addTask("Grouped one");
    addTask("Grouped two");

    expect(taskNames()).toEqual(["Grouped one", "Grouped two"]);
    expect(screen.getByTestId("undo-count").textContent).toBe("0");

    click("end-group");

    expect(screen.getByTestId("undo-count").textContent).toBe("1");

    click("undo-button");
    expect(taskNames()).toEqual([]);

    click("redo-button");
    expect(taskNames()).toEqual(["Grouped one", "Grouped two"]);
  });

  it("does not create a history entry for an empty group", () => {
    setup();

    click("start-group");
    click("end-group");

    expect(screen.getByTestId("undo-count").textContent).toBe("0");
    expect(screen.getByTestId("group-status").textContent).toMatch(
      /no command group open/i,
    );
  });

  it("prevents undo and redo while a group is open", () => {
    setup();

    addTask("Existing task");
    click("undo-button");

    click("start-group");

    expect(screen.getByTestId("undo-button").disabled).toBe(true);
    expect(screen.getByTestId("redo-button").disabled).toBe(true);

    addTask("Grouped task");
    click("end-group");

    expect(taskNames()).toEqual(["Grouped task"]);
  });

  it("enforces the five-entry undo history limit", () => {
    setup();

    for (let index = 1; index <= 6; index += 1) {
      addTask(`Task ${index}`);
    }

    expect(screen.getByTestId("history-limit").textContent).toBe("5");
    expect(screen.getByTestId("undo-count").textContent).toBe("5");

    for (let index = 0; index < 5; index += 1) {
      click("undo-button");
    }

    // The oldest command was discarded when the sixth command was committed.
    expect(taskNames()).toEqual(["Task 1"]);
    expect(screen.getByTestId("undo-count").textContent).toBe("0");
  });

  it("counts a multi-operation group as one history entry", () => {
    setup();

    click("start-group");
    addTask("One");
    addTask("Two");
    addTask("Three");
    click("end-group");

    expect(screen.getByTestId("undo-count").textContent).toBe("1");
  });
});
