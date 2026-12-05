import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { App } from "../src/App.jsx";

describe("Collaborative Session Replay", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    cleanup();
    vi.clearAllTimers();
    vi.useRealTimers();
  });

  function startRecording() {
    fireEvent.click(screen.getByTestId("start-recording"));
  }

  function recordCounterEvent() {
    fireEvent.click(screen.getByTestId("increment-counter"));
  }

  function recordTwoEvents() {
    startRecording();
    recordCounterEvent();
    fireEvent.click(screen.getByTestId("toggle-connection"));
    fireEvent.click(screen.getByTestId("stop-recording"));
  }

  it("renders the workspace and an empty replay timeline", () => {
    render(<App />);

    expect(screen.getByTestId("workspace-counter").textContent).toBe("0");
    expect(screen.getByTestId("workspace-connection").textContent).toBe(
      "Connected",
    );
    expect(screen.getByTestId("workspace-note").textContent).toBe(
      "No note saved",
    );
    expect(screen.getByTestId("event-count").textContent).toBe("0");
    expect(screen.getByTestId("timeline-scrubber").disabled).toBe(true);
    expect(screen.getByTestId("event-inspector").textContent).toContain(
      "Select an event",
    );
  });

  it("records workspace actions only while recording", () => {
    render(<App />);

    recordCounterEvent();
    expect(screen.getByTestId("event-count").textContent).toBe("0");

    startRecording();
    recordCounterEvent();

    expect(screen.getByTestId("workspace-counter").textContent).toBe("2");
    expect(screen.getByTestId("event-count").textContent).toBe("1");

    fireEvent.click(screen.getByTestId("stop-recording"));
    recordCounterEvent();

    expect(screen.getByTestId("workspace-counter").textContent).toBe("3");
    expect(screen.getByTestId("event-count").textContent).toBe("1");
  });

  it("records counter, connection, and note actions with event details", () => {
    render(<App />);
    startRecording();

    recordCounterEvent();
    fireEvent.click(screen.getByTestId("toggle-connection"));

    fireEvent.change(screen.getByTestId("note-input"), {
      target: { value: "Review deployment logs" },
    });
    fireEvent.click(screen.getByTestId("save-note"));

    expect(screen.getByTestId("event-count").textContent).toBe("3");
    expect(screen.getByTestId("workspace-counter").textContent).toBe("1");
    expect(screen.getByTestId("workspace-connection").textContent).toBe(
      "Disconnected",
    );
    expect(screen.getByTestId("workspace-note").textContent).toBe(
      "Review deployment logs",
    );

    expect(screen.getByTestId("event-row-event-1").textContent).toContain(
      "counter.increment",
    );
    expect(screen.getByTestId("event-row-event-2").textContent).toContain(
      "connection.toggle",
    );
    expect(screen.getByTestId("event-row-event-3").textContent).toContain(
      "note.save",
    );
  });

  it("does not record an empty or whitespace-only note", () => {
    render(<App />);
    startRecording();

    fireEvent.change(screen.getByTestId("note-input"), {
      target: { value: "   " },
    });

    expect(screen.getByTestId("save-note").disabled).toBe(true);
    expect(screen.getByTestId("event-count").textContent).toBe("0");
  });

  it("preserves recorded events after recording stops", () => {
    render(<App />);
    startRecording();
    recordCounterEvent();

    fireEvent.click(screen.getByTestId("stop-recording"));

    expect(screen.getByTestId("recording-status").textContent).toBe(
      "Not recording",
    );
    expect(screen.getByTestId("event-count").textContent).toBe("1");
    expect(screen.getByTestId("event-row-event-1")).toBeTruthy();
  });

  it("scrubs to the initial state and each recorded event state", () => {
    render(<App />);
    recordTwoEvents();

    const scrubber = screen.getByTestId("timeline-scrubber");

    fireEvent.change(scrubber, { target: { value: "1" } });

    expect(screen.getByTestId("workspace-counter").textContent).toBe("1");
    expect(screen.getByTestId("workspace-connection").textContent).toBe(
      "Connected",
    );
    expect(screen.getByTestId("timeline-position").textContent).toBe("1 / 2");

    fireEvent.change(scrubber, { target: { value: "2" } });

    expect(screen.getByTestId("workspace-counter").textContent).toBe("1");
    expect(screen.getByTestId("workspace-connection").textContent).toBe(
      "Disconnected",
    );

    fireEvent.change(scrubber, { target: { value: "0" } });

    expect(screen.getByTestId("workspace-counter").textContent).toBe("0");
    expect(screen.getByTestId("workspace-connection").textContent).toBe(
      "Connected",
    );
  });

  it("inspects an event and selects its timeline position", () => {
    render(<App />);
    recordTwoEvents();

    fireEvent.click(screen.getByTestId("event-row-event-1"));

    expect(screen.getByTestId("timeline-position").textContent).toBe("1 / 2");
    expect(screen.getByTestId("selected-event-type").textContent).toBe(
      "counter.increment",
    );
    expect(screen.getByTestId("selected-event-description").textContent).toBe(
      "Incremented the counter",
    );
    expect(screen.getByTestId("selected-event-timestamp").textContent).toBe(
      "0",
    );
    expect(screen.getByTestId("selected-event-payload").textContent).toContain(
      '"amount": 1',
    );
  });

  it("plays the session through recorded states and stops at the end", () => {
    render(<App />);
    recordTwoEvents();

    fireEvent.change(screen.getByTestId("timeline-scrubber"), {
      target: { value: "0" },
    });
    fireEvent.click(screen.getByTestId("play-replay"));

    expect(screen.getByTestId("increment-counter").disabled).toBe(true);

    act(() => {
      vi.advanceTimersByTime(700);
    });

    expect(screen.getByTestId("workspace-counter").textContent).toBe("1");
    expect(screen.getByTestId("workspace-connection").textContent).toBe(
      "Connected",
    );

    act(() => {
      vi.advanceTimersByTime(700);
    });

    expect(screen.getByTestId("workspace-connection").textContent).toBe(
      "Disconnected",
    );
    expect(screen.getByTestId("timeline-position").textContent).toBe("2 / 2");
    expect(screen.getByTestId("pause-replay").disabled).toBe(true);
  });

  it("pauses playback and allows timeline navigation", () => {
    render(<App />);
    recordTwoEvents();

    fireEvent.click(screen.getByTestId("play-replay"));

    act(() => {
      vi.advanceTimersByTime(700);
    });

    fireEvent.click(screen.getByTestId("pause-replay"));

    const positionAfterPause =
      screen.getByTestId("timeline-position").textContent;

    act(() => {
      vi.advanceTimersByTime(2100);
    });

    expect(screen.getByTestId("timeline-position").textContent).toBe(
      positionAfterPause,
    );
    expect(screen.getByTestId("play-replay").disabled).toBe(false);
  });

  it("resets the workspace and clears the session", () => {
    render(<App />);
    recordTwoEvents();

    fireEvent.click(screen.getByTestId("reset-replay"));

    expect(screen.getByTestId("workspace-counter").textContent).toBe("0");
    expect(screen.getByTestId("workspace-connection").textContent).toBe(
      "Connected",
    );
    expect(screen.getByTestId("timeline-position").textContent).toBe("0 / 2");

    fireEvent.click(screen.getByTestId("clear-session"));

    expect(screen.getByTestId("event-count").textContent).toBe("0");
    expect(screen.getByTestId("timeline-scrubber").disabled).toBe(true);
    expect(screen.getByTestId("workspace-counter").textContent).toBe("0");
  });

  it("does not add replayed actions to the event log", () => {
    render(<App />);
    recordTwoEvents();

    fireEvent.change(screen.getByTestId("timeline-scrubber"), {
      target: { value: "0" },
    });
    fireEvent.click(screen.getByTestId("play-replay"));

    act(() => {
      vi.advanceTimersByTime(1400);
    });

    expect(screen.getByTestId("event-count").textContent).toBe("2");
  });
});
