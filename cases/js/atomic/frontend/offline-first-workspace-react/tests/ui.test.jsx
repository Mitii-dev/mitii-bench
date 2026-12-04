import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { App } from "../src/App.jsx";

const STORAGE_KEY = "offline-first-workspace-v1";

function setOnline(value) {
  Object.defineProperty(navigator, "onLine", {
    configurable: true,
    value,
  });
}

describe("Offline-First Workspace", () => {
  beforeEach(() => {
    localStorage.clear();
    setOnline(true);
    window.history.replaceState({}, "", "/");
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("renders the workspace and its navigation", () => {
    render(<App />);

    expect(screen.getByTestId("offline-first-workspace")).toBeTruthy();
    expect(screen.getByTestId("workspace-navigation")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Home" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Documents" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Settings" })).toBeTruthy();
  });

  it("supports client-side navigation and browser history", () => {
    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: "Documents" }));
    expect(window.location.hash).toBe("#/documents");

    fireEvent.click(screen.getByRole("button", { name: "Settings" }));
    expect(window.location.hash).toBe("#/settings");

    act(() => {
      window.history.back();
      window.dispatchEvent(new PopStateEvent("popstate"));
    });

    expect(screen.getByTestId("workspace-view")).toBeTruthy();
  });

  it("creates and persists a draft locally", async () => {
    const { unmount } = render(<App />);

    fireEvent.click(screen.getByRole("button", { name: "Documents" }));
    fireEvent.click(screen.getByTestId("create-draft-button"));

    const title = screen.getByTestId("draft-title");
    fireEvent.change(title, { target: { value: "Offline notes" } });

    await waitFor(() => {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      expect(
        saved.documents.some((item) => item.title === "Offline notes"),
      ).toBe(true);
    });

    unmount();
    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: "Documents" }));
    expect(screen.getByRole("option", { name: "Offline notes" })).toBeTruthy();
  });

  it("shows offline state and retains queued changes", async () => {
    setOnline(false);
    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: "Documents" }));
    fireEvent.change(screen.getByTestId("draft-content"), {
      target: { value: "Edited without a network" },
    });

    expect(screen.getByTestId("connection-status").textContent).toBe("Offline");

    await waitFor(() => {
      expect(
        Number(screen.getByTestId("pending-sync-count").textContent),
      ).toBeGreaterThan(0);
    });

    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    expect(saved.documents[0].content).toBe("Edited without a network");
    expect(saved.queue.length).toBeGreaterThan(0);
  });

  it("synchronizes queued changes after reconnecting", async () => {
    setOnline(false);
    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: "Documents" }));
    fireEvent.change(screen.getByTestId("draft-content"), {
      target: { value: "Ready to sync" },
    });

    setOnline(true);
    act(() => {
      window.dispatchEvent(new Event("online"));
    });

    await waitFor(() => {
      expect(Number(screen.getByTestId("pending-sync-count").textContent)).toBe(
        0,
      );
    });
  });

  it("keeps changes queued when synchronization fails", async () => {
    setOnline(false);
    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: "Documents" }));
    fireEvent.change(screen.getByTestId("draft-content"), {
      target: { value: "Keep this change" },
    });

    fireEvent.click(screen.getByRole("button", { name: "Settings" }));
    fireEvent.click(screen.getByLabelText("Simulate synchronization failure"));

    setOnline(true);
    act(() => {
      window.dispatchEvent(new Event("online"));
    });

    await waitFor(() => {
      expect(screen.getByTestId("sync-status").textContent).toContain("Failed");
    });

    expect(
      Number(screen.getByTestId("pending-sync-count").textContent),
    ).toBeGreaterThan(0);
  });

  it("retries synchronization after a simulated failure is removed", async () => {
    setOnline(false);
    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: "Documents" }));
    fireEvent.change(screen.getByTestId("draft-content"), {
      target: { value: "Retry this change" },
    });

    fireEvent.click(screen.getByRole("button", { name: "Settings" }));
    fireEvent.click(screen.getByLabelText("Simulate synchronization failure"));

    setOnline(true);
    act(() => window.dispatchEvent(new Event("online")));

    await waitFor(() => {
      expect(screen.getByTestId("sync-status").textContent).toContain("Failed");
    });

    fireEvent.click(screen.getByLabelText("Simulate synchronization failure"));
    fireEvent.click(screen.getByTestId("retry-sync-button"));

    await waitFor(() => {
      expect(Number(screen.getByTestId("pending-sync-count").textContent)).toBe(
        0,
      );
    });
  });

  it("shows both versions and allows keeping the local conflict version", () => {
    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: "Documents" }));
    fireEvent.change(screen.getByTestId("draft-content"), {
      target: { value: "Local version" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Simulate remote conflict" }),
    );

    expect(screen.getByTestId("conflict-resolution")).toBeTruthy();
    expect(screen.getByTestId("local-conflict-version").textContent).toContain(
      "Local version",
    );
    expect(screen.getByTestId("remote-conflict-version").textContent).toContain(
      "Remote changes",
    );

    fireEvent.click(screen.getByTestId("keep-local-button"));

    expect(screen.queryByTestId("conflict-resolution")).toBeNull();
    expect(screen.getByTestId("draft-content").value).toContain(
      "Local version",
    );
  });

  it("allows accepting the remote conflict version", () => {
    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: "Documents" }));
    fireEvent.click(
      screen.getByRole("button", { name: "Simulate remote conflict" }),
    );
    fireEvent.click(screen.getByTestId("use-remote-button"));

    expect(screen.queryByTestId("conflict-resolution")).toBeNull();
    expect(screen.getByTestId("draft-content").value).toContain(
      "Remote changes received",
    );
  });

  it("reports quota errors without losing the editor content", async () => {
    const setItem = vi
      .spyOn(Storage.prototype, "setItem")
      .mockImplementation(() => {
        const error = new Error("Quota exceeded");
        error.name = "QuotaExceededError";
        throw error;
      });

    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: "Documents" }));
    fireEvent.change(screen.getByTestId("draft-content"), {
      target: { value: "Still in React state" },
    });

    expect(screen.getByTestId("draft-content").value).toBe(
      "Still in React state",
    );
    expect(screen.getByTestId("storage-warning").textContent).toContain(
      "Storage quota exceeded",
    );
    expect(screen.getByTestId("draft-save-status").textContent).toBe(
      "Not saved",
    );

    setItem.mockRestore();
  });

  it("handles browsers without service-worker support", () => {
    vi.stubGlobal("navigator", {
      onLine: true,
    });

    expect(() => render(<App />)).not.toThrow();
    expect(screen.getByTestId("offline-first-workspace")).toBeTruthy();
    expect(screen.queryByTestId("service-worker-update")).toBeNull();
  });

  it("registers a service worker and prompts for a waiting update", async () => {
    const waitingWorker = { postMessage: vi.fn() };
    const registration = {
      waiting: waitingWorker,
      installing: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    };

    const serviceWorker = {
      controller: {},
      register: vi.fn().mockResolvedValue(registration),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    };

    vi.stubGlobal("navigator", {
      onLine: true,
      serviceWorker,
    });

    render(<App />);

    await waitFor(() => {
      expect(screen.getByTestId("service-worker-update")).toBeTruthy();
    });

    fireEvent.click(screen.getByTestId("apply-update-button"));

    expect(waitingWorker.postMessage).toHaveBeenCalledWith({
      type: "SKIP_WAITING",
    });
  });
});
