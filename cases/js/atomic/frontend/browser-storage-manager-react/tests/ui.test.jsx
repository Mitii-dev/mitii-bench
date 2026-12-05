import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { App } from "../src/App.jsx";

const LOCAL_KEY = "browser-storage-manager:local";
const SESSION_KEY = "browser-storage-manager:session";

function renderApp() {
  return render(<App />);
}

function importPayload(stores = {}) {
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    stores: {
      local: [],
      session: [],
      indexedDB: [],
      ...stores,
    },
  };
}

beforeEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();

  Object.defineProperty(navigator, "storage", {
    configurable: true,
    value: {
      estimate: vi.fn().mockResolvedValue({
        usage: 1024,
        quota: 10240,
      }),
      persist: vi.fn().mockResolvedValue(true),
    },
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Browser Storage Manager", () => {
  it("renders storage areas and their record counts", async () => {
    renderApp();

    expect(screen.getByTestId("browser-storage-manager")).toBeTruthy();
    expect(screen.getByTestId("storage-overview")).toBeTruthy();
    expect(screen.getByTestId("storage-record-list")).toBeTruthy();

    expect(screen.getByTestId("storage-tab-local")).toBeTruthy();
    expect(screen.getByTestId("storage-tab-session")).toBeTruthy();
    expect(screen.getByTestId("storage-tab-indexedDB")).toBeTruthy();
  });

  it("adds and deletes a Local Storage record", async () => {
    renderApp();

    fireEvent.change(screen.getByLabelText("Record key"), {
      target: { value: "theme" },
    });
    fireEvent.change(screen.getByLabelText("Record value"), {
      target: { value: "dark" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Add record" }));

    await waitFor(() => {
      expect(JSON.parse(window.localStorage.getItem(LOCAL_KEY))).toEqual([
        { key: "theme", value: "dark" },
      ]);
    });

    expect(screen.getByText("theme")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Delete theme" }));

    await waitFor(() => {
      expect(JSON.parse(window.localStorage.getItem(LOCAL_KEY))).toEqual([]);
    });
  });

  it("writes records to Session Storage rather than Local Storage", async () => {
    renderApp();

    fireEvent.click(screen.getByTestId("storage-tab-session"));
    fireEvent.change(screen.getByLabelText("Record key"), {
      target: { value: "session-token" },
    });
    fireEvent.change(screen.getByLabelText("Record value"), {
      target: { value: "temporary" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Add record" }));

    await waitFor(() => {
      expect(JSON.parse(window.sessionStorage.getItem(SESSION_KEY))).toEqual([
        { key: "session-token", value: "temporary" },
      ]);
    });

    expect(window.localStorage.getItem(LOCAL_KEY)).toBeNull();
  });

  it("stores and displays IndexedDB records", async () => {
    renderApp();

    fireEvent.click(screen.getByTestId("storage-tab-indexedDB"));
    fireEvent.change(screen.getByLabelText("Record key"), {
      target: { value: "cached-report" },
    });
    fireEvent.change(screen.getByLabelText("Record value"), {
      target: { value: "report-data" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Add record" }));

    await waitFor(() => {
      expect(screen.getByText("cached-report")).toBeTruthy();
      expect(screen.getByText("report-data")).toBeTruthy();
    });
  });

  it("validates empty keys and invalid expiration values", async () => {
    renderApp();

    fireEvent.change(screen.getByLabelText("Record value"), {
      target: { value: "some value" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Add record" }));

    expect(screen.getByRole("alert").textContent).toContain("Enter a key");

    fireEvent.change(screen.getByLabelText("Record key"), {
      target: { value: "temporary" },
    });
    fireEvent.change(screen.getByLabelText("Expiration in seconds"), {
      target: { value: "-5" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Add record" }));

    await waitFor(() => {
      expect(screen.getByRole("alert").textContent).toContain(
        "positive number",
      );
    });
  });

  it("imports a valid backup and removes expired records", async () => {
    const expiredRecord = {
      key: "old-cache",
      value: "stale",
      expiresAt: Date.now() - 1000,
    };
    const activeRecord = {
      key: "current-cache",
      value: "fresh",
    };

    renderApp();

    fireEvent.change(screen.getByLabelText("Import backup JSON"), {
      target: {
        value: JSON.stringify(
          importPayload({
            local: [expiredRecord, activeRecord],
          }),
        ),
      },
    });
    fireEvent.click(screen.getByRole("button", { name: "Import backup" }));

    await waitFor(() => {
      expect(screen.getByText("old-cache")).toBeTruthy();
      expect(screen.getByText("current-cache")).toBeTruthy();
    });

    fireEvent.click(screen.getByRole("button", { name: "Remove expired" }));

    await waitFor(() => {
      expect(screen.queryByText("old-cache")).toBeNull();
      expect(screen.getByText("current-cache")).toBeTruthy();
      expect(JSON.parse(window.localStorage.getItem(LOCAL_KEY))).toEqual([
        activeRecord,
      ]);
    });
  });

  it("rejects invalid backup JSON without changing existing data", async () => {
    window.localStorage.setItem(
      LOCAL_KEY,
      JSON.stringify([{ key: "existing", value: "keep" }]),
    );

    renderApp();

    fireEvent.change(screen.getByLabelText("Import backup JSON"), {
      target: { value: '{"version":1,"stores":{"local":"invalid"}}' },
    });
    fireEvent.click(screen.getByRole("button", { name: "Import backup" }));

    expect(screen.getByRole("alert").textContent).toContain(
      "storage data must be an array",
    );
    expect(JSON.parse(window.localStorage.getItem(LOCAL_KEY))).toEqual([
      { key: "existing", value: "keep" },
    ]);
  });

  it("exports records from the supported storage areas as versioned JSON", async () => {
    window.localStorage.setItem(
      LOCAL_KEY,
      JSON.stringify([{ key: "layout", value: "compact" }]),
    );
    window.sessionStorage.setItem(
      SESSION_KEY,
      JSON.stringify([{ key: "session", value: "active" }]),
    );

    renderApp();

    fireEvent.click(
      screen.getByRole("button", { name: "Generate JSON backup" }),
    );

    await waitFor(() => {
      const output = screen.getByLabelText("Exported backup").value;
      const parsed = JSON.parse(output);

      expect(parsed.version).toBe(1);
      expect(parsed.stores.local).toEqual([
        { key: "layout", value: "compact" },
      ]);
      expect(parsed.stores.session).toEqual([
        { key: "session", value: "active" },
      ]);
      expect(Array.isArray(parsed.stores.indexedDB)).toBe(true);
    });
  });

  it("refreshes quota information and requests persistent storage", async () => {
    renderApp();

    const quotaPanel = screen.getByTestId("quota-panel");

    await waitFor(() => {
      expect(within(quotaPanel).getByText("1.0 KB")).toBeTruthy();
      expect(within(quotaPanel).getByText("10.0 KB")).toBeTruthy();
    });

    fireEvent.click(
      within(quotaPanel).getByRole("button", {
        name: "Request persistence",
      }),
    );

    await waitFor(() => {
      expect(within(quotaPanel).getByText("Persistence: granted")).toBeTruthy();
    });

    expect(navigator.storage.persist).toHaveBeenCalledTimes(1);
  });

  it("offers expired-data recovery after a quota-exceeded write", async () => {
    renderApp();

    const setItemSpy = vi
      .spyOn(Storage.prototype, "setItem")
      .mockImplementation((key) => {
        if (key === LOCAL_KEY) {
          const error = new Error("Storage quota exceeded");
          error.name = "QuotaExceededError";
          throw error;
        }
      });

    fireEvent.change(screen.getByLabelText("Record key"), {
      target: { value: "new-record" },
    });
    fireEvent.change(screen.getByLabelText("Record value"), {
      target: { value: "value" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Add record" }));

    expect(await screen.findByRole("alert")).toBeTruthy();
    expect(screen.getByRole("alert").textContent).toContain("Storage is full");
    expect(
      screen.getByRole("button", {
        name: "Clear expired data and retry",
      }),
    ).toBeTruthy();

    setItemSpy.mockRestore();

    fireEvent.click(
      screen.getByRole("button", {
        name: "Clear expired data and retry",
      }),
    );

    await waitFor(() => {
      expect(screen.getByText("new-record")).toBeTruthy();
      expect(JSON.parse(window.localStorage.getItem(LOCAL_KEY))).toEqual([
        { key: "new-record", value: "value" },
      ]);
    });
  });
});
