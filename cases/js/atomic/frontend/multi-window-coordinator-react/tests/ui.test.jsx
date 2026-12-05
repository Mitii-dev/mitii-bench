import React from "react";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../src/App.jsx";

class TestBroadcastChannel {
  static instances = [];

  constructor(name) {
    this.name = name;
    this.listeners = new Set();
    this.closed = false;
    TestBroadcastChannel.instances.push(this);
  }

  addEventListener(type, callback) {
    if (type === "message") this.listeners.add(callback);
  }

  removeEventListener(type, callback) {
    if (type === "message") this.listeners.delete(callback);
  }

  postMessage(data) {
    if (this.closed) return;

    for (const instance of TestBroadcastChannel.instances) {
      if (
        instance !== this &&
        !instance.closed &&
        instance.name === this.name
      ) {
        for (const listener of instance.listeners) {
          listener({ data });
        }
      }
    }
  }

  close() {
    this.closed = true;
    this.listeners.clear();
  }
}

describe("Multi-Window State Coordinator", () => {
  beforeEach(() => {
    localStorage.clear();
    TestBroadcastChannel.instances = [];

    vi.stubGlobal("BroadcastChannel", TestBroadcastChannel);
    Object.defineProperty(window, "BroadcastChannel", {
      configurable: true,
      writable: true,
      value: TestBroadcastChannel,
    });
  });

  afterEach(() => {
    cleanup();
    localStorage.clear();
    vi.unstubAllGlobals();
  });

  it("renders the current window and default shared selection", () => {
    render(<App />);

    expect(screen.getByTestId("window-coordinator")).toBeTruthy();
    expect(screen.getByTestId("window-id").textContent).not.toBe("");
    expect(screen.getByTestId("shared-selection").textContent).toBe("Overview");
    expect(screen.getByTestId("coordinator-status").textContent).toContain(
      "Coordinator",
    );
  });

  it("synchronizes a selection between two mounted windows", () => {
    const first = render(<App />);
    const second = render(<App />);

    const selections = screen.getAllByTestId("shared-selection");

    expect(selections).toHaveLength(2);

    fireEvent.click(screen.getAllByTestId("select-projects")[0]);

    expect(
      screen
        .getAllByTestId("shared-selection")
        .every((element) => element.textContent === "Projects"),
    ).toBe(true);

    first.unmount();
    second.unmount();
  });

  it("persists the latest selection for a newly opened window", () => {
    const first = render(<App />);

    fireEvent.click(screen.getByTestId("select-activity"));

    const stored = JSON.parse(
      localStorage.getItem("multi-window-coordinator-selection"),
    );

    expect(stored.value).toBe("activity");

    first.unmount();

    render(<App />);

    expect(screen.getByTestId("shared-selection").textContent).toBe("Activity");
  });

  it("removes a gracefully closed peer and updates coordinator status", () => {
    const first = render(<App />);
    const second = render(<App />);

    const secondWindowId = screen.getAllByTestId("window-id")[1].textContent;

    expect(screen.getAllByTestId("window-peer").length).toBeGreaterThanOrEqual(
      2,
    );

    act(() => {
      first.unmount();
    });

    expect(screen.getByTestId("coordinator-status").textContent).toContain(
      secondWindowId,
    );
    expect(screen.getAllByTestId("window-peer")).toHaveLength(1);

    second.unmount();
  });
});
