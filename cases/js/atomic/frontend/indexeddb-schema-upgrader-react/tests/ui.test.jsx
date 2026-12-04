import "fake-indexeddb/auto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";

import { App } from "../src/App.jsx";
import { addRecord, openDatabase } from "../src/database.js";

const DATABASE_NAME = "indexeddb-upgrader-test";

function deleteTestDatabase(name = DATABASE_NAME) {
  return new Promise((resolve, reject) => {
    const request = indexedDB.deleteDatabase(name);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error("Database deletion blocked."));
  });
}

function openRawDatabase(name, version) {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(name, version);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

describe("IndexedDB Schema Upgrade Tool", () => {
  beforeEach(async () => {
    await deleteTestDatabase();
  });

  afterEach(async () => {
    cleanup();
    await deleteTestDatabase();
  });

  it("renders the database configuration and initial state", () => {
    render(<App />);

    expect(screen.getByTestId("database-name")).toHaveValue(
      "mitii-schema-demo",
    );
    expect(screen.getByTestId("target-version")).toHaveValue("1");
    expect(screen.getByTestId("upgrade-database")).toBeEnabled();
    expect(screen.getByTestId("close-database")).toBeDisabled();
    expect(screen.getByTestId("current-version")).toHaveTextContent(
      "Not connected",
    );
  });

  it("creates the version 1 schema", async () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("database-name"), {
      target: { value: DATABASE_NAME },
    });

    fireEvent.click(screen.getByTestId("upgrade-database"));

    await waitFor(() => {
      expect(screen.getByTestId("current-version")).toHaveTextContent("1");
    });

    const db = await openRawDatabase(DATABASE_NAME, 1);

    expect([...db.objectStoreNames]).toContain("records");

    const transaction = db.transaction("records", "readonly");
    expect([...transaction.objectStore("records").indexNames]).toContain(
      "category",
    );

    db.close();
  });

  it("upgrades sequentially to version 3 and migrates existing records", async () => {
    const first = await openDatabase(DATABASE_NAME, 1);

    await addRecord(first.db, {
      title: "  React IndexedDB  ",
      category: "frontend",
    });

    first.db.close();

    const upgraded = await openDatabase(DATABASE_NAME, 3);

    expect(upgraded.db.version).toBe(3);
    expect([...upgraded.db.objectStoreNames]).toEqual(
      expect.arrayContaining(["records", "settings", "audit"]),
    );

    const record = await new Promise((resolve, reject) => {
      const request = upgraded.db
        .transaction("records", "readonly")
        .objectStore("records")
        .getAll();

      request.onsuccess = () => resolve(request.result[0]);
      request.onerror = () => reject(request.error);
    });

    expect(record.status).toBe("active");
    expect(record.normalizedTitle).toBe("react indexeddb");

    const store = upgraded.db
      .transaction("records", "readonly")
      .objectStore("records");

    expect([...store.indexNames]).toEqual(
      expect.arrayContaining(["category", "status", "updatedAt"]),
    );

    upgraded.db.close();
  });

  it("does not downgrade an existing database", async () => {
    const latest = await openDatabase(DATABASE_NAME, 3);
    latest.db.close();

    await expect(openDatabase(DATABASE_NAME, 1)).rejects.toThrow();

    const reopened = await openDatabase(DATABASE_NAME, 3);

    expect(reopened.db.version).toBe(3);
    reopened.db.close();
  });

  it("preserves the previous committed version when a migration aborts", async () => {
    const first = await openDatabase(DATABASE_NAME, 1);
    first.db.close();

    await expect(
      openDatabase(DATABASE_NAME, 3, {
        beforeMigration: () => {
          throw new Error("Forced migration failure");
        },
      }),
    ).rejects.toThrow("Forced migration failure");

    const reopened = await openDatabase(DATABASE_NAME, 1);

    expect(reopened.db.version).toBe(1);
    expect([...reopened.db.objectStoreNames]).toEqual(["records"]);

    reopened.db.close();
  });

  it("reports a blocked upgrade and continues after the old connection closes", async () => {
    const seeded = await openDatabase(DATABASE_NAME, 1);
    seeded.db.close();

    const blockingConnection = await openRawDatabase(DATABASE_NAME, 1);
    const onBlocked = vi.fn();

    const upgradePromise = openDatabase(DATABASE_NAME, 2, {
      onBlocked,
    });

    await waitFor(() => {
      expect(onBlocked).toHaveBeenCalled();
    });

    blockingConnection.close();

    const upgraded = await upgradePromise;

    expect(upgraded.db.version).toBe(2);
    expect([...upgraded.db.objectStoreNames]).toEqual(
      expect.arrayContaining(["records", "settings"]),
    );
    expect([...upgraded.db.objectStoreNames]).not.toContain("audit");

    upgraded.db.close();
  });

  it("closes an old connection when it receives versionchange", async () => {
    const onVersionChange = vi.fn();
    const first = await openDatabase(DATABASE_NAME, 1, {
      onVersionChange,
    });

    const second = await openDatabase(DATABASE_NAME, 2);

    expect(onVersionChange).toHaveBeenCalled();
    expect(first.db.version).toBe(1);
    expect(second.db.version).toBe(2);

    second.db.close();
  });

  it("adds records through the UI after connecting", async () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("database-name"), {
      target: { value: DATABASE_NAME },
    });

    fireEvent.click(screen.getByTestId("upgrade-database"));

    await waitFor(() => {
      expect(screen.getByTestId("current-version")).toHaveTextContent("1");
    });

    fireEvent.change(screen.getByTestId("record-title"), {
      target: { value: "IndexedDB Guide" },
    });

    fireEvent.change(screen.getByTestId("record-category"), {
      target: { value: "database" },
    });

    fireEvent.click(screen.getByTestId("add-record"));

    await waitFor(() => {
      expect(screen.getByTestId("records-list")).toHaveTextContent(
        "IndexedDB Guide",
      );
    });
  });

  it("closes the connection when the component unmounts", async () => {
    const { unmount } = render(<App />);

    fireEvent.change(screen.getByTestId("database-name"), {
      target: { value: DATABASE_NAME },
    });

    fireEvent.click(screen.getByTestId("upgrade-database"));

    await waitFor(() => {
      expect(screen.getByTestId("current-version")).toHaveTextContent("1");
    });

    unmount();

    const reopened = await openDatabase(DATABASE_NAME, 1);

    expect(reopened.db.version).toBe(1);
    reopened.db.close();
  });
});
