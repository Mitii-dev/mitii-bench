import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { App, createEventBus } from "../src/App.jsx";

const notification = (id, message = `Message ${id}`) => ({
  id,
  message,
  createdAt: "2026-12-02T10:00:00.000Z",
});

beforeEach(() => {
  vi.restoreAllMocks();
});

afterEach(() => {
  cleanup();
});

describe("Event bus API", () => {
  it("delivers a valid event to its subscribers", () => {
    const bus = createEventBus();
    const listener = vi.fn();

    bus.on("notification:created", listener);

    const emitted = bus.emit("notification:created", notification(1));

    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener).toHaveBeenCalledWith(emitted);
    expect(emitted.sequence).toBe(1);
    expect(emitted.type).toBe("notification:created");
  });

  it("rejects unknown event names", () => {
    const bus = createEventBus();

    expect(() => bus.emit("user:deleted", {})).toThrow(TypeError);
    expect(() => bus.on("user:deleted", vi.fn())).toThrow(TypeError);
  });

  it("rejects invalid event payloads without delivering them", () => {
    const bus = createEventBus();
    const listener = vi.fn();

    bus.on("notification:created", listener);

    expect(() =>
      bus.emit("notification:created", {
        id: 0,
        message: "",
        createdAt: "not-a-date",
      }),
    ).toThrow(TypeError);

    expect(listener).not.toHaveBeenCalled();
    expect(bus.getHistory()).toHaveLength(0);
  });

  it("validates each event's payload contract", () => {
    const bus = createEventBus();

    expect(() => bus.emit("theme:changed", { theme: "blue" })).toThrow(
      TypeError,
    );

    expect(() =>
      bus.emit("task:completed", {
        taskId: -1,
        title: "Prepare release",
      }),
    ).toThrow(TypeError);

    expect(() =>
      bus.emit("task:completed", {
        taskId: 42,
        title: " ",
      }),
    ).toThrow(TypeError);
  });

  it("removes a subscription when its unsubscribe function is called", () => {
    const bus = createEventBus();
    const listener = vi.fn();

    const unsubscribe = bus.on("notification:created", listener);

    bus.emit("notification:created", notification(1));
    expect(listener).toHaveBeenCalledTimes(1);

    expect(unsubscribe()).toBe(true);
    expect(unsubscribe()).toBe(false);

    bus.emit("notification:created", notification(2));
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("supports removing a listener with off", () => {
    const bus = createEventBus();
    const listener = vi.fn();

    bus.on("theme:changed", listener);

    expect(bus.off("theme:changed", listener)).toBe(true);
    expect(bus.off("theme:changed", listener)).toBe(false);

    bus.emit("theme:changed", { theme: "dark" });

    expect(listener).not.toHaveBeenCalled();
  });

  it("delivers a one-time listener only once", () => {
    const bus = createEventBus();
    const listener = vi.fn();

    bus.once("notification:created", listener);

    bus.emit("notification:created", notification(1));
    bus.emit("notification:created", notification(2));

    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener.mock.calls[0][0].payload.id).toBe(1);
  });

  it("replays only the latest matching event to a new subscriber", () => {
    const bus = createEventBus();

    bus.emit("notification:created", notification(1));
    bus.emit("theme:changed", { theme: "dark" });
    bus.emit("notification:created", notification(2));

    const listener = vi.fn();

    bus.on("notification:created", listener, { replay: true });

    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener.mock.calls[0][0].payload.id).toBe(2);
  });

  it("consumes a one-time listener immediately when replay is available", () => {
    const bus = createEventBus();

    bus.emit("notification:created", notification(1));

    const listener = vi.fn();

    bus.once("notification:created", listener, { replay: true });

    bus.emit("notification:created", notification(2));

    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener.mock.calls[0][0].payload.id).toBe(1);
  });

  it("retains only the latest ten events in chronological order", () => {
    const bus = createEventBus();

    for (let id = 1; id <= 12; id += 1) {
      bus.emit("notification:created", notification(id));
    }

    const history = bus.getHistory();

    expect(history).toHaveLength(10);
    expect(history[0].sequence).toBe(3);
    expect(history[9].sequence).toBe(12);
    expect(history[0].payload.id).toBe(3);
  });

  it("filters history by event name and clears history", () => {
    const bus = createEventBus();

    bus.emit("notification:created", notification(1));
    bus.emit("theme:changed", { theme: "dark" });
    bus.emit("task:completed", {
      taskId: 42,
      title: "Prepare release",
    });

    expect(bus.getHistory("theme:changed")).toHaveLength(1);
    expect(bus.getHistory("notification:created")).toHaveLength(1);

    bus.clearHistory();

    expect(bus.getHistory()).toEqual([]);
  });
});

describe("Typed Component Event Bus UI", () => {
  it("renders the event producers and event history", () => {
    render(<App />);

    expect(screen.getByTestId("notification-input")).toBeInTheDocument();
    expect(screen.getByTestId("emit-notification")).toBeInTheDocument();
    expect(screen.getByTestId("emit-theme")).toBeInTheDocument();
    expect(screen.getByTestId("emit-task-completed")).toBeInTheDocument();
    expect(screen.getByTestId("event-history")).toBeInTheDocument();
  });

  it("emits a notification and records it in history", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("notification-input"), {
      target: { value: "Deployment completed" },
    });

    fireEvent.click(screen.getByTestId("emit-notification"));

    expect(screen.getByTestId("event-history")).toHaveTextContent(
      "notification:created",
    );
    expect(screen.getByTestId("event-history")).toHaveTextContent(
      "Deployment completed",
    );
    expect(screen.getByTestId("bus-status")).toHaveTextContent(
      /emitted notification:created/i,
    );
  });

  it("does not emit an empty notification", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("emit-notification"));

    expect(screen.getByTestId("event-history")).toHaveTextContent(
      "No events recorded.",
    );
    expect(screen.getByTestId("bus-status")).toHaveTextContent(
      /enter a notification message/i,
    );
  });

  it("emits theme and task events", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("emit-theme"));

    expect(screen.getByTestId("event-history")).toHaveTextContent(
      "theme:changed",
    );
    expect(screen.getByTestId("event-history")).toHaveTextContent("dark");

    fireEvent.click(screen.getByTestId("emit-task-completed"));

    expect(screen.getByTestId("event-history")).toHaveTextContent(
      "task:completed",
    );
    expect(screen.getByTestId("event-history")).toHaveTextContent(
      "Prepare release",
    );
  });

  it("receives new events while the persistent subscriber is connected", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("connect-listener"));

    expect(screen.getByTestId("listener-status")).toHaveTextContent(
      "Connected",
    );

    fireEvent.click(screen.getByTestId("emit-task-completed"));

    expect(screen.getByTestId("listener-event-log")).toHaveTextContent(
      "task:completed",
    );
    expect(screen.getByTestId("listener-event-log")).toHaveTextContent(
      "Prepare release",
    );
  });

  it("replays the latest event of each type when connecting", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("notification-input"), {
      target: { value: "Earlier notification" },
    });
    fireEvent.click(screen.getByTestId("emit-notification"));
    fireEvent.click(screen.getByTestId("emit-theme"));

    fireEvent.click(screen.getByTestId("replay-on-connect"));
    fireEvent.click(screen.getByTestId("connect-listener"));

    const log = screen.getByTestId("listener-event-log");

    expect(log).toHaveTextContent("notification:created");
    expect(log).toHaveTextContent("Earlier notification");
    expect(log).toHaveTextContent("theme:changed");
  });

  it("does not replay events again when the replay checkbox changes while connected", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("emit-theme"));
    fireEvent.click(screen.getByTestId("connect-listener"));

    const log = screen.getByTestId("listener-event-log");
    expect(log).toHaveTextContent("No events received yet.");

    fireEvent.click(screen.getByTestId("replay-on-connect"));

    expect(log).toHaveTextContent("No events received yet.");
  });

  it("stops receiving events after the persistent subscriber disconnects", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("connect-listener"));
    fireEvent.click(screen.getByTestId("emit-task-completed"));

    const log = screen.getByTestId("listener-event-log");
    expect(log).toHaveTextContent("task:completed");

    fireEvent.click(screen.getByTestId("disconnect-listener"));
    expect(screen.queryByTestId("listener-event-log")).not.toBeInTheDocument();

    fireEvent.click(screen.getByTestId("emit-theme"));

    fireEvent.click(screen.getByTestId("connect-listener"));

    expect(screen.getByTestId("listener-event-log")).toHaveTextContent(
      "No events received yet.",
    );
  });

  it("fires the one-time listener once for its selected event", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("arm-once-listener"));

    fireEvent.click(screen.getByTestId("emit-theme"));
    fireEvent.click(screen.getByTestId("emit-theme"));

    expect(screen.getByTestId("once-status")).toHaveTextContent(/fired once/i);
    expect(screen.getByTestId("once-event")).toHaveTextContent("theme:changed");
    expect(screen.getByTestId("once-event")).toHaveTextContent("dark");
  });

  it("replays the latest matching event when arming a one-time listener", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("emit-theme"));

    fireEvent.click(screen.getByTestId("replay-once"));
    fireEvent.click(screen.getByTestId("arm-once-listener"));

    expect(screen.getByTestId("once-status")).toHaveTextContent(/fired once/i);
    expect(screen.getByTestId("once-event")).toHaveTextContent("theme:changed");
  });
});
