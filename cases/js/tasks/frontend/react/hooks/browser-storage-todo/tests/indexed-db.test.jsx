import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import { IDBFactory, IDBKeyRange } from "fake-indexeddb";
import { App } from "../src/App.jsx";
import {
  TODOS_KEY,
  addTodo,
  archiveTitles,
  readJson,
  resetBrowserStorage,
  seedTodos,
  setupUser,
  todoTitles,
} from "./storage-test-utils.js";

const DB_NAME = "todo-app";
const STORE = "archive";

function request(req) {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function transactionDone(tx) {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

/** Opens the contract schema (v1, `archive` keyed by `id`, `archivedAt` index). */
function openContractDb() {
  const req = indexedDB.open(DB_NAME, 1);
  req.onupgradeneeded = () => {
    const store = req.result.createObjectStore(STORE, { keyPath: "id" });
    store.createIndex("archivedAt", "archivedAt");
  };
  return request(req);
}

async function seedArchive(records) {
  const db = await openContractDb();
  const tx = db.transaction(STORE, "readwrite");
  for (const record of records) tx.objectStore(STORE).put(record);
  await transactionDone(tx);
  db.close();
}

async function readArchive() {
  const db = await openContractDb();
  const records = await request(db.transaction(STORE, "readonly").objectStore(STORE).getAll());
  db.close();
  return records;
}

async function waitForArchiveStatus(text) {
  await waitFor(() => expect(screen.getByTestId("archive-status")).toHaveTextContent(text));
}

function isDate(value) {
  return Object.prototype.toString.call(value) === "[object Date]";
}

describe("IndexedDB: archived todos", () => {
  beforeEach(() => {
    resetBrowserStorage();
    vi.stubGlobal("indexedDB", new IDBFactory());
    vi.stubGlobal("IDBKeyRange", IDBKeyRange);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("creates database todo-app v1 with an archive store keyed by id and an archivedAt index", async () => {
    render(<App />);
    await waitForArchiveStatus("Ready");

    const db = await request(indexedDB.open(DB_NAME));
    try {
      expect(db.version).toBe(1);
      expect([...db.objectStoreNames]).toContain(STORE);
      const store = db.transaction(STORE, "readonly").objectStore(STORE);
      expect(store.keyPath).toBe("id");
      expect([...store.indexNames]).toContain("archivedAt");
      expect(store.index("archivedAt").keyPath).toBe("archivedAt");
    } finally {
      db.close();
    }
  });

  it("shows Loading until the archive has been read asynchronously", async () => {
    await seedArchive([
      { id: "old", title: "Old chore", completed: true, archivedAt: new Date("2026-01-05T10:00:00Z") },
    ]);

    render(<App />);

    expect(screen.getByTestId("archive-status")).toHaveTextContent("Loading");
    expect(screen.getByTestId("archive-completed")).toBeDisabled();
    await waitForArchiveStatus("Ready");
    expect(archiveTitles()).toEqual(["Old chore"]);
    expect(screen.getByTestId("archive-count")).toHaveTextContent(/^\s*1\s*$/);
    expect(screen.getByTestId("archive-completed")).toBeEnabled();
  });

  it("lists archived records newest archivedAt first", async () => {
    await seedArchive([
      { id: "jan", title: "January", completed: true, archivedAt: new Date("2026-01-01T00:00:00Z") },
      { id: "mar", title: "March", completed: true, archivedAt: new Date("2026-03-01T00:00:00Z") },
      { id: "feb", title: "February", completed: true, archivedAt: new Date("2026-02-01T00:00:00Z") },
    ]);

    render(<App />);
    await waitForArchiveStatus("Ready");

    expect(archiveTitles()).toEqual(["March", "February", "January"]);
    expect(screen.getByTestId("archive-count")).toHaveTextContent(/^\s*3\s*$/);
  });

  it("moves completed todos into IndexedDB as structured records", async () => {
    const user = setupUser();
    seedTodos([
      { id: "a", title: "Pay rent", completed: true },
      { id: "b", title: "Book flights", completed: false },
      { id: "c", title: "File taxes", completed: true },
    ]);
    render(<App />);
    await waitForArchiveStatus("Ready");

    await user.click(screen.getByTestId("archive-completed"));

    await waitFor(() =>
      expect(screen.getByTestId("archive-count")).toHaveTextContent(/^\s*2\s*$/),
    );
    await waitFor(() =>
      expect(readJson(localStorage, TODOS_KEY)).toEqual([
        expect.objectContaining({ id: "b", title: "Book flights", completed: false }),
      ]),
    );
    expect(todoTitles()).toEqual(["Book flights"]);
    expect([...archiveTitles()].sort()).toEqual(["File taxes", "Pay rent"]);

    const records = await readArchive();
    expect(records.map((record) => record.id).sort()).toEqual(["a", "c"]);
    for (const record of records) {
      expect(record).toEqual(
        expect.objectContaining({ completed: true, title: expect.any(String) }),
      );
      expect(isDate(record.archivedAt)).toBe(true);
      expect(Number.isNaN(record.archivedAt.getTime())).toBe(false);
    }
  });

  it("keeps the archive after a reload even when web storage was cleared", async () => {
    const user = setupUser();
    seedTodos([{ id: "a", title: "Archive me", completed: true }]);
    const first = render(<App />);
    await waitForArchiveStatus("Ready");
    await user.click(screen.getByTestId("archive-completed"));
    await waitFor(() => expect(archiveTitles()).toEqual(["Archive me"]));

    first.unmount();
    localStorage.clear();
    sessionStorage.clear();
    render(<App />);
    await waitForArchiveStatus("Ready");

    expect(archiveTitles()).toEqual(["Archive me"]);
    expect(todoTitles()).toEqual([]);
  });

  it("restores an archived record back into the active list", async () => {
    const user = setupUser();
    seedTodos([{ id: "live", title: "Current task", completed: false }]);
    await seedArchive([
      { id: "r1", title: "Old task", completed: true, archivedAt: new Date("2026-02-02T00:00:00Z") },
    ]);
    render(<App />);
    await waitForArchiveStatus("Ready");

    const [item] = screen.getAllByTestId("archive-item");
    await user.click(within(item).getByTestId("archive-restore"));

    await waitFor(() => expect(todoTitles()).toEqual(["Current task", "Old task"]));
    expect(archiveTitles()).toEqual([]);
    expect(screen.getByTestId("archive-count")).toHaveTextContent(/^\s*0\s*$/);
    await waitFor(() =>
      expect(readJson(localStorage, TODOS_KEY)).toEqual([
        expect.objectContaining({ id: "live" }),
        expect.objectContaining({ id: "r1", title: "Old task", completed: false }),
      ]),
    );
    expect(await readArchive()).toEqual([]);
  });

  it("permanently deletes an archived record", async () => {
    const user = setupUser();
    await seedArchive([
      { id: "keep", title: "Keep", completed: true, archivedAt: new Date("2026-01-01T00:00:00Z") },
      { id: "drop", title: "Drop", completed: true, archivedAt: new Date("2026-01-02T00:00:00Z") },
    ]);
    render(<App />);
    await waitForArchiveStatus("Ready");

    const dropItem = screen
      .getAllByTestId("archive-item")
      .find((node) => within(node).getByTestId("archive-title").textContent.trim() === "Drop");
    await user.click(within(dropItem).getByTestId("archive-delete"));

    await waitFor(() => expect(archiveTitles()).toEqual(["Keep"]));
    const records = await readArchive();
    expect(records.map((record) => record.id)).toEqual(["keep"]);
    expect(todoTitles()).toEqual([]);
  });

  it.each([
    ["indexedDB is undefined", () => undefined],
    [
      "indexedDB.open throws",
      () => ({
        open() {
          throw new DOMException("The operation is insecure.", "SecurityError");
        },
      }),
    ],
  ])("shows Unavailable and keeps the todo list working when %s", async (_label, makeFactory) => {
    vi.stubGlobal("indexedDB", makeFactory());
    const user = setupUser();
    render(<App />);

    await waitForArchiveStatus("Unavailable");
    expect(screen.getByTestId("archive-completed")).toBeDisabled();

    await addTodo(user, "Works offline");
    expect(todoTitles()).toEqual(["Works offline"]);
    await waitFor(() =>
      expect(readJson(localStorage, TODOS_KEY)).toEqual([
        expect.objectContaining({ title: "Works offline" }),
      ]),
    );
  });
});
