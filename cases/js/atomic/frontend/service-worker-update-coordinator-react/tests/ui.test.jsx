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

function createEventTarget(initial = {}) {
  const listeners = new Map();

  return {
    ...initial,

    addEventListener(type, listener) {
      if (!listeners.has(type)) {
        listeners.set(type, new Set());
      }

      listeners.get(type).add(listener);
    },

    removeEventListener(type, listener) {
      listeners.get(type)?.delete(listener);
    },

    dispatch(type) {
      for (const listener of listeners.get(type) || []) {
        listener({ target: this });
      }
    },
  };
}

function createWorker(state = "installed") {
  return createEventTarget({
    state,
    postMessage: vi.fn(),
  });
}

function createServiceWorkerEnvironment({
  waitingWorker = createWorker(),
  installingWorker = null,
  controller = {},
} = {}) {
  const registration = createEventTarget({
    waiting: waitingWorker,
    installing: installingWorker,
  });

  const serviceWorker = createEventTarget({
    controller,
    register: vi.fn().mockResolvedValue(registration),
  });

  return {
    registration,
    serviceWorker,
    waitingWorker,
    installingWorker,
  };
}

describe("Service Worker Update Coordinator", () => {
  let originalDescriptor;
  let environment;

  beforeEach(() => {
    originalDescriptor = Object.getOwnPropertyDescriptor(
      navigator,
      "serviceWorker",
    );

    environment = createServiceWorkerEnvironment();

    Object.defineProperty(navigator, "serviceWorker", {
      configurable: true,
      value: environment.serviceWorker,
    });
  });

  afterEach(() => {
    cleanup();

    if (originalDescriptor) {
      Object.defineProperty(navigator, "serviceWorker", originalDescriptor);
    } else {
      delete navigator.serviceWorker;
    }

    vi.restoreAllMocks();
  });

  it("registers the service worker when the application loads", async () => {
    render(<App />);

    await waitFor(() => {
      expect(environment.serviceWorker.register).toHaveBeenCalledWith(
        "/service-worker.js",
      );
    });

    expect(
      (await screen.findByTestId("registration-status")).textContent,
    ).toContain("registered successfully");
  });

  it("detects an already waiting service-worker update", async () => {
    render(<App />);

    expect(
      (await screen.findByTestId("update-available")).textContent,
    ).toContain("A newer application version is available.");

    expect(screen.getByTestId("activate-update").disabled).toBe(false);
  });

  it("detects an update when the installing worker reaches installed state", async () => {
    const installingWorker = createWorker("installing");

    environment = createServiceWorkerEnvironment({
      waitingWorker: null,
      installingWorker,
    });

    Object.defineProperty(navigator, "serviceWorker", {
      configurable: true,
      value: environment.serviceWorker,
    });

    render(<App />);

    await waitFor(() => {
      expect(environment.serviceWorker.register).toHaveBeenCalled();
    });

    installingWorker.state = "installed";
    installingWorker.dispatch("statechange");

    expect(await screen.findByTestId("update-available")).toBeTruthy();
    expect(screen.getByTestId("activate-update").disabled).toBe(false);
  });

  it("does not allow update activation while work is unsaved", async () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("work-content"), {
      target: { value: "An unfinished draft" },
    });

    expect(screen.getByTestId("unsaved-work").textContent).toContain(
      "You have unsaved work.",
    );

    expect(screen.getByTestId("activate-update").disabled).toBe(true);
    expect(environment.waitingWorker.postMessage).not.toHaveBeenCalled();
  });

  it("allows activation after the user saves their work", async () => {
    render(<App />);
    await screen.findByTestId("update-available");

    fireEvent.change(screen.getByTestId("work-content"), {
      target: { value: "A completed draft" },
    });

    fireEvent.click(screen.getByTestId("save-work"));

    expect(screen.getByTestId("unsaved-work").textContent).toContain(
      "All work is saved.",
    );

    const activateButton = screen.getByTestId("activate-update");

    expect(activateButton.disabled).toBe(false);

    fireEvent.click(activateButton);

    expect(environment.waitingWorker.postMessage).toHaveBeenCalledWith({
      type: "SKIP_WAITING",
    });

    expect(screen.getByTestId("update-status").textContent).toContain(
      "Update activation requested.",
    );
  });

  it("warns before unloading while work is unsaved", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("work-content"), {
      target: { value: "Unsaved content" },
    });

    const event = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(event);

    expect(event.defaultPrevented).toBe(true);

    fireEvent.click(screen.getByTestId("save-work"));

    const savedEvent = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(savedEvent);

    expect(savedEvent.defaultPrevented).toBe(false);
  });

  it("defers the controller-change reload while work is unsaved", async () => {
    render(<App />);

    await screen.findByTestId("update-available");

    fireEvent.change(screen.getByTestId("work-content"), {
      target: { value: "Work in progress" },
    });

    expect(screen.getByTestId("unsaved-work").textContent).toContain(
      "You have unsaved work.",
    );

    act(() => {
      environment.serviceWorker.dispatch("controllerchange");
    });

    expect(screen.getByTestId("update-status").textContent).toContain(
      "Save your work before the page reloads.",
    );
  });

  it("reports when service workers are unavailable", () => {
    delete navigator.serviceWorker;

    render(<App />);

    expect(screen.getByTestId("registration-status").textContent).toContain(
      "Service workers are not supported",
    );
  });
});
