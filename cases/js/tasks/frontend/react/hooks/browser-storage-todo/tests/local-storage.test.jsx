import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, renderHook, screen, waitFor, within } from "@testing-library/react";
import { App } from "../src/App.jsx";
import { useLocalStorage } from "../src/storage.js";
import {
  TODOS_KEY,
  addTodo,
  readJson,
  resetBrowserStorage,
  seedTodos,
  setupUser,
  todoTitles,
} from "./storage-test-utils.js";

function dispatchStorageEvent({ key, oldValue = null, newValue = null, storageArea = localStorage }) {
  act(() => {
    window.dispatchEvent(new StorageEvent("storage", { key, oldValue, newValue, storageArea }));
  });
}

describe("localStorage: durable todo list", () => {
  beforeEach(() => {
    resetBrowserStorage();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("stores a new todo as a JSON array under todo-app:todos", async () => {
    const user = setupUser();
    render(<App />);

    await addTodo(user, "  Buy milk  ");

    await waitFor(() => {
      expect(readJson(localStorage, TODOS_KEY)).toEqual([
        expect.objectContaining({ id: expect.any(String), title: "Buy milk", completed: false }),
      ]);
    });
    expect(todoTitles()).toEqual(["Buy milk"]);
    expect(screen.getByTestId("todo-count")).toHaveTextContent(/^\s*1\s*$/);
    expect(screen.getByTestId("new-todo")).toHaveValue("");
  });

  it("ignores blank titles", async () => {
    const user = setupUser();
    render(<App />);

    await addTodo(user, "   ");

    expect(todoTitles()).toEqual([]);
    const stored = readJson(localStorage, TODOS_KEY);
    expect(stored === null || (Array.isArray(stored) && stored.length === 0)).toBe(true);
  });

  it("hydrates todos and completion state from storage on mount", () => {
    seedTodos([
      { id: "a", title: "Write tests", completed: true },
      { id: "b", title: "Ship release", completed: false },
    ]);

    render(<App />);

    expect(todoTitles()).toEqual(["Write tests", "Ship release"]);
    const [first, second] = screen.getAllByTestId("todo-item");
    expect(within(first).getByTestId("todo-toggle")).toBeChecked();
    expect(within(second).getByTestId("todo-toggle")).not.toBeChecked();
    expect(screen.getByTestId("todo-count")).toHaveTextContent(/^\s*1\s*$/);
  });

  it("persists toggling and deleting", async () => {
    const user = setupUser();
    seedTodos([
      { id: "a", title: "Write tests", completed: false },
      { id: "b", title: "Ship release", completed: false },
    ]);
    render(<App />);

    const [first, second] = screen.getAllByTestId("todo-item");
    await user.click(within(first).getByTestId("todo-toggle"));
    await user.click(within(second).getByTestId("todo-delete"));

    await waitFor(() => {
      expect(readJson(localStorage, TODOS_KEY)).toEqual([
        expect.objectContaining({ id: "a", title: "Write tests", completed: true }),
      ]);
    });
    expect(screen.getByTestId("todo-count")).toHaveTextContent(/^\s*0\s*$/);
  });

  it("restores the list after a remount (page reload)", async () => {
    const user = setupUser();
    const first = render(<App />);
    await addTodo(user, "Survives reload");
    await addTodo(user, "Second item");
    await waitFor(() => expect(readJson(localStorage, TODOS_KEY)).toHaveLength(2));

    first.unmount();
    render(<App />);

    expect(todoTitles()).toEqual(["Survives reload", "Second item"]);
  });

  it("gives every todo a unique id, even when added in the same millisecond", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-06-01T12:00:00Z"));
    const user = setupUser();
    render(<App />);
    const input = screen.getByTestId("new-todo");

    for (let index = 0; index < 4; index += 1) {
      await user.type(input, "Same title{Enter}");
    }

    await waitFor(() => expect(readJson(localStorage, TODOS_KEY)).toHaveLength(4));
    const ids = readJson(localStorage, TODOS_KEY).map((todo) => todo.id);
    expect(new Set(ids).size).toBe(4);
    expect(screen.getAllByTestId("todo-item")).toHaveLength(4);
  });

  it.each([
    ["invalid JSON", "{not json"],
    ["a JSON object", JSON.stringify({ id: "a", title: "Not a list" })],
    ["a JSON string", JSON.stringify("text")],
    ["JSON null", "null"],
  ])("falls back to an empty list when the stored value is %s", async (_label, raw) => {
    const user = setupUser();
    localStorage.setItem(TODOS_KEY, raw);

    render(<App />);

    expect(todoTitles()).toEqual([]);
    expect(screen.getByTestId("todo-count")).toHaveTextContent(/^\s*0\s*$/);

    await addTodo(user, "Recovered");
    await waitFor(() => {
      expect(readJson(localStorage, TODOS_KEY)).toEqual([
        expect.objectContaining({ title: "Recovered", completed: false }),
      ]);
    });
  });

  it("skips malformed entries inside the stored array", () => {
    seedTodos([
      { id: "a", title: "Valid", completed: false },
      null,
      "just a string",
      { id: 42, title: "Numeric id" },
      { id: "c" },
    ]);

    render(<App />);

    expect(todoTitles()).toEqual(["Valid"]);
  });

  it("keeps working in memory when storage writes throw (quota exceeded)", async () => {
    const user = setupUser();
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("Storage is full", "QuotaExceededError");
    });
    render(<App />);

    await addTodo(user, "Still works");

    expect(todoTitles()).toEqual(["Still works"]);
    expect(localStorage.getItem(TODOS_KEY)).toBeNull();
  });

  it("updates when another tab changes the list (storage event)", () => {
    seedTodos([{ id: "a", title: "From this tab", completed: false }]);
    render(<App />);

    const oldValue = localStorage.getItem(TODOS_KEY);
    const newValue = JSON.stringify([
      { id: "a", title: "From this tab", completed: false },
      { id: "b", title: "From another tab", completed: true },
    ]);
    localStorage.setItem(TODOS_KEY, newValue);
    dispatchStorageEvent({ key: TODOS_KEY, oldValue, newValue });

    expect(todoTitles()).toEqual(["From this tab", "From another tab"]);
    expect(screen.getByTestId("todo-count")).toHaveTextContent(/^\s*1\s*$/);
  });

  it("resets when another tab removes the key", () => {
    seedTodos([{ id: "a", title: "Doomed", completed: false }]);
    render(<App />);

    const oldValue = localStorage.getItem(TODOS_KEY);
    localStorage.removeItem(TODOS_KEY);
    dispatchStorageEvent({ key: TODOS_KEY, oldValue, newValue: null });

    expect(todoTitles()).toEqual([]);
  });

  it("resets when another tab clears all of localStorage", () => {
    seedTodos([{ id: "a", title: "Doomed", completed: false }]);
    render(<App />);

    localStorage.clear();
    dispatchStorageEvent({ key: null });

    expect(todoTitles()).toEqual([]);
  });

  it("ignores storage events for other keys and for sessionStorage", () => {
    seedTodos([{ id: "a", title: "Keep me", completed: false }]);
    render(<App />);

    const foreign = JSON.stringify([{ id: "x", title: "Intruder", completed: false }]);
    dispatchStorageEvent({ key: "some-other-key", newValue: foreign });
    dispatchStorageEvent({ key: TODOS_KEY, newValue: foreign, storageArea: sessionStorage });

    expect(todoTitles()).toEqual(["Keep me"]);
  });

  describe("useLocalStorage hook", () => {
    it("applies queued updater functions in order and stores JSON", () => {
      const { result } = renderHook(() => useLocalStorage("bench:counter", 0));
      expect(result.current[0]).toBe(0);

      act(() => {
        result.current[1]((count) => count + 1);
        result.current[1]((count) => count + 1);
      });

      expect(result.current[0]).toBe(2);
      expect(localStorage.getItem("bench:counter")).toBe("2");
    });

    it("round-trips structured values and reads them on the next mount", () => {
      const value = { nested: { list: [1, "two", false] }, flag: true };
      const first = renderHook(() => useLocalStorage("bench:object", {}));

      act(() => first.result.current[1](value));
      first.unmount();

      expect(JSON.parse(localStorage.getItem("bench:object"))).toEqual(value);
      const second = renderHook(() => useLocalStorage("bench:object", {}));
      expect(second.result.current[0]).toEqual(value);
    });

    it("remove() deletes the key and resets to the initial value", () => {
      localStorage.setItem("bench:name", JSON.stringify("Ada"));
      const { result } = renderHook(() => useLocalStorage("bench:name", "anonymous"));
      expect(result.current[0]).toBe("Ada");

      act(() => result.current[2]());

      expect(result.current[0]).toBe("anonymous");
      expect(localStorage.getItem("bench:name")).toBeNull();
    });
  });
});
