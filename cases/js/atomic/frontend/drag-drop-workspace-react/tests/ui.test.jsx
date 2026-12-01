import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App } from "../src/App.jsx";

const STORAGE_KEY = "drag-drop-workspace-state";

function dragTask(source, target) {
  const dataTransfer = {
    effectAllowed: "",
    dropEffect: "",
    setData: vi.fn(),
    getData: vi.fn(() =>
      JSON.stringify({
        type: "task",
        id: source,
        source: "todo",
      }),
    ),
  };

  fireEvent.dragStart(screen.getByTestId(`task-${source}`), {
    dataTransfer,
  });

  fireEvent.drop(target, { dataTransfer });
}

describe("Drag-and-Drop Workspace", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("renders all workspace sections", () => {
    render(<App />);

    expect(screen.getByTestId("drag-drop-workspace")).toBeInTheDocument();
    expect(screen.getByTestId("workspace-list")).toBeInTheDocument();
    expect(screen.getByTestId("workspace-tree")).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: /reset workspace/i,
      }),
    ).toBeInTheDocument();
  });

  it("renders the initial task lists", () => {
    render(<App />);

    expect(screen.getByText("Design dashboard")).toBeInTheDocument();
    expect(screen.getByText("Build navigation")).toBeInTheDocument();
    expect(screen.getByText("Initialize project")).toBeInTheDocument();
  });

  it("moves a task between lists through drag and drop", () => {
    render(<App />);

    const target = screen.getByRole("region", {
      name: "In Progress",
    });

    dragTask("task-1", target);

    expect(within(target).getByText("Design dashboard")).toBeInTheDocument();
    expect(
      within(screen.getByRole("region", { name: "To Do" })).queryByText(
        "Design dashboard",
      ),
    ).not.toBeInTheDocument();
  });

  it("reorders tasks within a list", () => {
    render(<App />);

    const target = screen.getByTestId("task-task-3");

    dragTask("task-1", target);

    const todo = screen.getByRole("region", { name: "To Do" });
    const cards = within(todo).getAllByTestId(/^task-task-/);

    expect(cards.map((card) => card.dataset.testid)).toEqual([
      "task-task-2",
      "task-task-1",
      "task-task-3",
    ]);
  });

  it("supports keyboard reordering", async () => {
    const user = userEvent.setup();
    render(<App />);

    const task = screen.getByTestId("task-task-2");

    task.focus();

    await user.keyboard("{Alt>}{ArrowUp}{/Alt}");

    const todo = screen.getByRole("region", { name: "To Do" });
    const cards = within(todo).getAllByTestId(/^task-task-/);

    expect(cards[0]).toHaveAttribute("data-testid", "task-task-2");
  });

  it("persists list changes in localStorage", () => {
    render(<App />);

    dragTask("task-1", screen.getByRole("region", { name: "Done" }));

    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));

    expect(saved.lists.done.map((item) => item.id)).toContain("task-1");
    expect(saved.lists.todo.map((item) => item.id)).not.toContain("task-1");
  });

  it("restores persisted changes on a new render", () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        lists: {
          todo: [],
          progress: [],
          done: [{ id: "task-1", title: "Design dashboard" }],
        },
        tree: [],
      }),
    );

    render(<App />);

    expect(screen.getByRole("region", { name: "Done" })).toHaveTextContent(
      "Design dashboard",
    );
  });

  it("resets the workspace and clears persistence", async () => {
    const user = userEvent.setup();
    render(<App />);

    dragTask("task-1", screen.getByRole("region", { name: "Done" }));

    await user.click(screen.getByRole("button", { name: /reset workspace/i }));

    expect(screen.getByRole("region", { name: "To Do" })).toHaveTextContent(
      "Design dashboard",
    );

    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it("renders the nested workspace hierarchy", () => {
    render(<App />);

    expect(screen.getByTestId("tree-node-root-1")).toBeInTheDocument();
    expect(screen.getByTestId("tree-node-folder-1")).toBeInTheDocument();
    expect(screen.getByTestId("tree-node-file-1")).toBeInTheDocument();
  });

  it("announces workspace operations", () => {
    render(<App />);

    expect(screen.getByTestId("workspace-status")).toHaveTextContent(
      "Workspace ready",
    );
  });
});
