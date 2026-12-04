import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  cleanup,
  render,
  screen,
  waitFor,
  fireEvent,
  within,
} from "@testing-library/react";

import { App } from "../src/App.jsx";

const originalNotification = Object.getOwnPropertyDescriptor(
  window,
  "Notification",
);

const originalGeolocation = Object.getOwnPropertyDescriptor(
  navigator,
  "geolocation",
);

const originalClipboard = Object.getOwnPropertyDescriptor(
  navigator,
  "clipboard",
);

const originalMediaDevices = Object.getOwnPropertyDescriptor(
  navigator,
  "mediaDevices",
);

const originalPermissions = Object.getOwnPropertyDescriptor(
  navigator,
  "permissions",
);

function setNavigatorProperty(name, value) {
  Object.defineProperty(navigator, name, {
    configurable: true,
    value,
  });
}

function setWindowProperty(name, value) {
  Object.defineProperty(window, name, {
    configurable: true,
    value,
  });
}

function setupSupportedEnvironment() {
  class MockNotification {
    static permission = "granted";
  }

  setWindowProperty("Notification", MockNotification);

  setNavigatorProperty("geolocation", {
    getCurrentPosition: vi.fn(),
  });

  setNavigatorProperty("clipboard", {
    writeText: vi.fn(),
  });

  setNavigatorProperty("mediaDevices", {
    getUserMedia: vi.fn(),
  });

  setNavigatorProperty("permissions", {
    query: vi.fn(async ({ name }) => ({
      state:
        {
          geolocation: "granted",
          camera: "prompt",
          microphone: "denied",
        }[name] || "prompt",
    })),
  });
}

function restoreProperty(target, name, descriptor) {
  if (descriptor) {
    Object.defineProperty(target, name, descriptor);
  } else {
    delete target[name];
  }
}

async function renderAndWait() {
  render(<App />);

  await waitFor(() => {
    expect(screen.queryByTestId("inspection-loading")).not.toBeInTheDocument();

    expect(screen.getByTestId("capability-list")).toBeInTheDocument();
  });
}

function getCapability(id) {
  return document.querySelector(
    `[data-testid="capability-item"][data-capability="${id}"]`,
  );
}

describe("Device Capability Inspector", () => {
  beforeEach(() => {
    setupSupportedEnvironment();
  });

  afterEach(() => {
    cleanup();

    restoreProperty(window, "Notification", originalNotification);
    restoreProperty(navigator, "geolocation", originalGeolocation);
    restoreProperty(navigator, "clipboard", originalClipboard);
    restoreProperty(navigator, "mediaDevices", originalMediaDevices);
    restoreProperty(navigator, "permissions", originalPermissions);

    vi.restoreAllMocks();
  });

  it("renders all five browser capabilities", async () => {
    await renderAndWait();

    expect(
      screen.getByTestId("device-capability-inspector"),
    ).toBeInTheDocument();

    expect(screen.getAllByTestId("capability-item")).toHaveLength(5);

    for (const id of [
      "notifications",
      "geolocation",
      "clipboard",
      "camera",
      "microphone",
    ]) {
      expect(getCapability(id)).toBeInTheDocument();
    }
  });

  it("displays supported states for available browser APIs", async () => {
    await renderAndWait();

    for (const id of [
      "notifications",
      "geolocation",
      "clipboard",
      "camera",
      "microphone",
    ]) {
      expect(
        within(getCapability(id)).getByTestId("capability-support"),
      ).toHaveTextContent("Supported");
    }
  });

  it("displays permission states returned by the Permissions API", async () => {
    await renderAndWait();

    expect(
      within(getCapability("notifications")).getByTestId(
        "capability-permission",
      ),
    ).toHaveTextContent("granted");

    expect(
      within(getCapability("geolocation")).getByTestId("capability-permission"),
    ).toHaveTextContent("granted");

    expect(
      within(getCapability("camera")).getByTestId("capability-permission"),
    ).toHaveTextContent("prompt");

    expect(
      within(getCapability("microphone")).getByTestId("capability-permission"),
    ).toHaveTextContent("denied");
  });

  it("provides recommendations for every capability", async () => {
    await renderAndWait();

    for (const id of [
      "notifications",
      "geolocation",
      "clipboard",
      "camera",
      "microphone",
    ]) {
      const recommendation = within(getCapability(id)).getByTestId(
        "capability-recommendation",
      );

      expect(recommendation.textContent.trim().length).toBeGreaterThan(0);
    }
  });

  it("handles unsupported browser APIs", async () => {
    delete window.Notification;

    setNavigatorProperty("geolocation", undefined);
    setNavigatorProperty("clipboard", undefined);
    setNavigatorProperty("mediaDevices", undefined);

    await renderAndWait();

    for (const id of [
      "notifications",
      "geolocation",
      "clipboard",
      "camera",
      "microphone",
    ]) {
      expect(
        within(getCapability(id)).getByTestId("capability-support"),
      ).toHaveTextContent("Unsupported");
    }

    expect(
      within(getCapability("geolocation")).getByTestId(
        "capability-recommendation",
      ),
    ).toHaveTextContent("manually");
  });

  it("handles rejected permission queries without crashing", async () => {
    setNavigatorProperty("permissions", {
      query: vi.fn(async () => {
        throw new Error("Permission query unavailable");
      }),
    });

    await renderAndWait();

    expect(
      within(getCapability("geolocation")).getByTestId("capability-permission"),
    ).toHaveTextContent("Unknown");

    expect(
      within(getCapability("camera")).getByTestId("capability-permission"),
    ).toHaveTextContent("Unknown");
  });

  it("shows a fallback recommendation when permission is denied", async () => {
    setNavigatorProperty("permissions", {
      query: vi.fn(async () => ({ state: "denied" })),
    });

    await renderAndWait();

    expect(
      within(getCapability("geolocation")).getByTestId(
        "capability-recommendation",
      ),
    ).toHaveTextContent("browser settings");

    expect(
      within(getCapability("camera")).getByTestId("capability-recommendation"),
    ).toHaveTextContent("browser settings");
  });

  it("refreshes the capability inspection when requested", async () => {
    await renderAndWait();

    const query = navigator.permissions.query;

    fireEvent.click(screen.getByTestId("refresh-capabilities"));

    await waitFor(() => {
      expect(query).toHaveBeenCalledTimes(6);
    });

    expect(screen.getByTestId("capability-list")).toBeInTheDocument();
  });

  it("does not request permissions or activate hardware during inspection", async () => {
    await renderAndWait();

    expect(navigator.geolocation.getCurrentPosition).not.toHaveBeenCalled();

    expect(navigator.mediaDevices.getUserMedia).not.toHaveBeenCalled();

    expect(navigator.clipboard.writeText).not.toHaveBeenCalled();
  });
});
