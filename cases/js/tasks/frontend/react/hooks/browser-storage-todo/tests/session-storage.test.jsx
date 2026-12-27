import { beforeEach, describe, expect, it } from "vitest";
import { act, render, renderHook, screen, waitFor } from "@testing-library/react";
import { App } from "../src/App.jsx";
import { useSessionStorage } from "../src/storage.js";
import {
  DRAFT_KEY,
  FILTER_KEY,
  TODOS_KEY,
  addTodo,
  readJson,
  resetBrowserStorage,
  seedTodos,
  setupUser,
  storageValues,
  todoTitles,
} from "./storage-test-utils.js";

const SEEDED = [
  { id: "a", title: "Done already", completed: true },
  { id: "b", title: "Still open", completed: false },
];

function expectFilter(name) {
  for (const option of ["all", "active", "completed"]) {
    expect(screen.getByTestId(`filter-${option}`)).toHaveAttribute(
      "aria-pressed",
      option === name ? "true" : "false",
    );
  }
}

describe("sessionStorage: per-tab draft and filter", () => {
  beforeEach(() => {
    resetBrowserStorage();
  });

  it("saves the unsaved draft to sessionStorage only", async () => {
    const user = setupUser();
    render(<App />);

    await user.type(screen.getByTestId("new-todo"), "Buy milk");

    await waitFor(() => expect(readJson(sessionStorage, DRAFT_KEY)).toBe("Buy milk"));
    expect(storageValues(localStorage).some((value) => value.includes("Buy milk"))).toBe(false);
    expect(document.cookie).not.toContain("Buy");
  });

  it("restores the draft after a reload in the same tab", async () => {
    const user = setupUser();
    const first = render(<App />);
    await user.type(screen.getByTestId("new-todo"), "Half-typed idea");
    await waitFor(() => expect(readJson(sessionStorage, DRAFT_KEY)).toBe("Half-typed idea"));

    first.unmount();
    render(<App />);

    expect(screen.getByTestId("new-todo")).toHaveValue("Half-typed idea");
  });

  it("removes the draft key once the todo is added", async () => {
    const user = setupUser();
    render(<App />);

    await addTodo(user, "Call mom");

    await waitFor(() => expect(sessionStorage.getItem(DRAFT_KEY)).toBeNull());
    expect(screen.getByTestId("new-todo")).toHaveValue("");
    expect(storageValues(sessionStorage).some((value) => value.includes("Call mom"))).toBe(false);
  });

  it("removes the draft key when the input is emptied by hand", async () => {
    const user = setupUser();
    render(<App />);
    const input = screen.getByTestId("new-todo");

    await user.type(input, "abc");
    await waitFor(() => expect(readJson(sessionStorage, DRAFT_KEY)).toBe("abc"));
    await user.clear(input);

    await waitFor(() => expect(sessionStorage.getItem(DRAFT_KEY)).toBeNull());
  });

  it("remembers the selected filter across a reload", async () => {
    const user = setupUser();
    seedTodos(SEEDED);
    const first = render(<App />);

    await user.click(screen.getByTestId("filter-completed"));

    await waitFor(() => expect(readJson(sessionStorage, FILTER_KEY)).toBe("completed"));
    expectFilter("completed");
    expect(todoTitles()).toEqual(["Done already"]);

    first.unmount();
    render(<App />);

    expectFilter("completed");
    expect(todoTitles()).toEqual(["Done already"]);
  });

  it("filters active todos while the count stays the number of open todos", async () => {
    const user = setupUser();
    seedTodos(SEEDED);
    render(<App />);

    await user.click(screen.getByTestId("filter-active"));

    expectFilter("active");
    expect(todoTitles()).toEqual(["Still open"]);
    expect(screen.getByTestId("todo-count")).toHaveTextContent(/^\s*1\s*$/);
  });

  it("starts a new tab with todos kept but the draft and filter reset", async () => {
    const user = setupUser();
    seedTodos(SEEDED);
    const first = render(<App />);
    await user.type(screen.getByTestId("new-todo"), "Unsent draft");
    await user.click(screen.getByTestId("filter-active"));
    await waitFor(() => expect(readJson(sessionStorage, FILTER_KEY)).toBe("active"));

    first.unmount();
    sessionStorage.clear();
    render(<App />);

    expect(todoTitles()).toEqual(["Done already", "Still open"]);
    expect(screen.getByTestId("new-todo")).toHaveValue("");
    expectFilter("all");
    expect(readJson(localStorage, TODOS_KEY)).toHaveLength(2);
  });

  it.each([
    ["an unknown filter name", JSON.stringify("archived")],
    ["invalid JSON", "{oops"],
    ["a number", JSON.stringify(42)],
    ["a raw string that is not JSON", "completed"],
  ])("falls back to the all filter when the stored filter is %s", (_label, raw) => {
    seedTodos(SEEDED);
    sessionStorage.setItem(FILTER_KEY, raw);

    render(<App />);

    expectFilter("all");
    expect(todoTitles()).toEqual(["Done already", "Still open"]);
  });

  it("ignores a stored draft that is not a JSON string", () => {
    sessionStorage.setItem(DRAFT_KEY, "{broken");

    render(<App />);

    expect(screen.getByTestId("new-todo")).toHaveValue("");
  });

  describe("useSessionStorage hook", () => {
    it("writes JSON to sessionStorage, never localStorage", () => {
      const { result } = renderHook(() => useSessionStorage("bench:step", 1));

      act(() => {
        result.current[1]((step) => step + 1);
        result.current[1]((step) => step * 10);
      });

      expect(result.current[0]).toBe(20);
      expect(sessionStorage.getItem("bench:step")).toBe("20");
      expect(localStorage.getItem("bench:step")).toBeNull();
    });

    it("remove() deletes the key and resets to the initial value", () => {
      sessionStorage.setItem("bench:tab", JSON.stringify(["x"]));
      const { result } = renderHook(() => useSessionStorage("bench:tab", []));
      expect(result.current[0]).toEqual(["x"]);

      act(() => result.current[2]());

      expect(result.current[0]).toEqual([]);
      expect(sessionStorage.getItem("bench:tab")).toBeNull();
    });
  });
});
