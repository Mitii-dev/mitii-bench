import { afterEach, describe, expect, it, vi } from "vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { App, analyzeTrack } from "../src/App.jsx";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const sampleTrack = [
  { id: "1", timestamp: "2026-06-12T08:00:00Z", x: 0, y: 0 },
  { id: "2", timestamp: "2026-06-12T08:04:00Z", x: 0.4, y: 0 },
  { id: "3", timestamp: "2026-06-12T08:08:00Z", x: 0.8, y: 0 },
  { id: "4", timestamp: "2026-06-12T08:18:00Z", x: 0.42, y: 0.01 },
  { id: "5", timestamp: "2026-06-12T08:24:00Z", x: 0.43, y: 0.01 },
  { id: "6", timestamp: "2026-06-12T08:30:00Z", x: 0.42, y: 0.02 },
  { id: "7", timestamp: "2026-06-12T08:55:00Z", x: 0.8, y: 0.1 },
  { id: "8", timestamp: "2026-06-12T08:56:00Z", x: 3.5, y: 0.1 },
];

function getCurrentPanel() {
  return screen.getByRole("heading", { name: "Current position" })
    .parentElement;
}

function getEventsPanel() {
  return screen.getByRole("heading", { name: "Detected events" }).parentElement
    .parentElement;
}

describe("analyzeTrack", () => {
  it("detects a stop lasting at least 10 minutes", () => {
    const stop = analyzeTrack(sampleTrack).find(
      (event) => event.type === "stop",
    );

    expect(stop).toBeDefined();
    expect(stop.startIndex).toBe(3);
    expect(stop.endIndex).toBe(5);
    expect(stop.durationMinutes).toBe(12);
  });

  it("does not detect a stop with fewer than three positions", () => {
    const points = [
      { timestamp: "2026-06-12T08:00:00Z", x: 0, y: 0 },
      { timestamp: "2026-06-12T08:06:00Z", x: 0.01, y: 0 },
    ];

    expect(analyzeTrack(points).some((event) => event.type === "stop")).toBe(
      false,
    );
  });

  it("does not detect a stop shorter than 10 minutes", () => {
    const points = [
      { timestamp: "2026-06-12T08:00:00Z", x: 0, y: 0 },
      { timestamp: "2026-06-12T08:04:00Z", x: 0.01, y: 0 },
      { timestamp: "2026-06-12T08:08:00Z", x: 0.02, y: 0 },
    ];

    expect(analyzeTrack(points).some((event) => event.type === "stop")).toBe(
      false,
    );
  });

  it("detects a data gap greater than 15 minutes", () => {
    const gap = analyzeTrack(sampleTrack).find((event) => event.type === "gap");

    expect(gap).toBeDefined();
    expect(gap.startIndex).toBe(5);
    expect(gap.endIndex).toBe(6);
    expect(gap.durationMinutes).toBe(25);
  });

  it("does not classify a gap of exactly 15 minutes as a data gap", () => {
    const points = [
      { timestamp: "2026-06-12T08:00:00Z", x: 0, y: 0 },
      { timestamp: "2026-06-12T08:15:00Z", x: 0.1, y: 0 },
    ];

    expect(analyzeTrack(points).some((event) => event.type === "gap")).toBe(
      false,
    );
  });

  it("detects movement faster than 80 km/h", () => {
    const unusual = analyzeTrack(sampleTrack).find(
      (event) => event.type === "unusual",
    );

    expect(unusual).toBeDefined();
    expect(unusual.startIndex).toBe(6);
    expect(unusual.endIndex).toBe(7);
    expect(unusual.speedKmh).toBeCloseTo(162);
  });

  it("does not classify movement at exactly 80 km/h as unusual", () => {
    const points = [
      { timestamp: "2026-06-12T08:00:00Z", x: 0, y: 0 },
      { timestamp: "2026-06-12T08:03:00Z", x: 4, y: 0 },
    ];

    expect(analyzeTrack(points).some((event) => event.type === "unusual")).toBe(
      false,
    );
  });

  it("returns no events for an insufficient track", () => {
    expect(analyzeTrack([])).toEqual([]);
    expect(analyzeTrack([sampleTrack[0]])).toEqual([]);
  });

  it("ignores intervals with non-positive elapsed time", () => {
    const points = [
      { timestamp: "2026-06-12T08:00:00Z", x: 0, y: 0 },
      { timestamp: "2026-06-12T08:00:00Z", x: 10, y: 0 },
    ];

    expect(analyzeTrack(points)).toEqual([]);
  });
});

describe("Asset Location History Viewer", () => {
  it("renders the route, current position, and detected events", () => {
    render(<App />);

    expect(
      screen.getByRole("img", { name: /asset route map/i }),
    ).toBeInTheDocument();

    expect(screen.getByText("Position 1 of 12")).toBeInTheDocument();
    expect(
      within(getCurrentPanel()).getByText("08:00 UTC"),
    ).toBeInTheDocument();

    const eventPanel = getEventsPanel();

    expect(within(eventPanel).getByText("Stop")).toBeInTheDocument();
    expect(within(eventPanel).getByText("Data gap")).toBeInTheDocument();
    expect(
      within(eventPanel).getByText("Unusual movement"),
    ).toBeInTheDocument();
  });

  it("moves to the next and previous recorded positions", () => {
    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: "Next position" }));

    expect(screen.getByText("Position 2 of 12")).toBeInTheDocument();
    expect(
      within(getCurrentPanel()).getByText("08:04 UTC"),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Previous position" }));

    expect(screen.getByText("Position 1 of 12")).toBeInTheDocument();
    expect(
      within(getCurrentPanel()).getByText("08:00 UTC"),
    ).toBeInTheDocument();
  });

  it("disables previous and next controls at timeline boundaries", () => {
    render(<App />);

    expect(
      screen.getByRole("button", { name: "Previous position" }),
    ).toBeDisabled();

    for (let index = 0; index < 11; index += 1) {
      fireEvent.click(screen.getByRole("button", { name: "Next position" }));
    }

    expect(screen.getByText("Position 12 of 12")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Next position" }),
    ).toBeDisabled();
  });

  it("seeks to a position using the replay timeline", () => {
    render(<App />);

    fireEvent.change(screen.getByRole("slider", { name: "Replay position" }), {
      target: { value: "4" },
    });

    expect(screen.getByText("Position 5 of 12")).toBeInTheDocument();
    expect(
      within(getCurrentPanel()).getByText("08:18 UTC"),
    ).toBeInTheDocument();
  });

  it("highlights a stop when the selected position belongs to it", () => {
    render(<App />);

    fireEvent.change(screen.getByRole("slider", { name: "Replay position" }), {
      target: { value: "4" },
    });

    expect(
      within(getCurrentPanel()).getByText("Events at selected position"),
    ).toBeInTheDocument();

    expect(within(getCurrentPanel()).getByText("Stop")).toBeInTheDocument();
  });

  it("seeks to an event when the event is selected", () => {
    render(<App />);

    fireEvent.click(
      within(getEventsPanel()).getByRole("button", { name: /Stop.*View/i }),
    );

    expect(screen.getByText("Position 4 of 12")).toBeInTheDocument();
    expect(
      within(getCurrentPanel()).getByText("08:12 UTC"),
    ).toBeInTheDocument();
  });
  it("plays the replay one position every 700 milliseconds", () => {
    vi.useFakeTimers();
    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: "Play replay" }));

    act(() => {
      vi.advanceTimersByTime(700);
    });

    expect(screen.getByText("Position 2 of 12")).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(700);
    });

    expect(screen.getByText("Position 3 of 12")).toBeInTheDocument();
  });

  it("pauses playback when the pause control is selected", () => {
    vi.useFakeTimers();
    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: "Play replay" }));

    act(() => {
      vi.advanceTimersByTime(700);
    });

    fireEvent.click(screen.getByRole("button", { name: "Pause replay" }));

    act(() => {
      vi.advanceTimersByTime(2100);
    });

    expect(screen.getByText("Position 2 of 12")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Play replay" }),
    ).toBeInTheDocument();
  });

  it("pauses playback when the timeline is changed manually", () => {
    vi.useFakeTimers();
    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: "Play replay" }));

    fireEvent.change(screen.getByRole("slider", { name: "Replay position" }), {
      target: { value: "6" },
    });

    expect(screen.getByText("Position 7 of 12")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Play replay" }),
    ).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(1400);
    });

    expect(screen.getByText("Position 7 of 12")).toBeInTheDocument();
  });

  it("automatically stops playback at the final position", () => {
    vi.useFakeTimers();
    render(<App />);

    fireEvent.change(screen.getByRole("slider", { name: "Replay position" }), {
      target: { value: "10" },
    });

    fireEvent.click(screen.getByRole("button", { name: "Play replay" }));

    act(() => {
      vi.advanceTimersByTime(700);
    });

    expect(screen.getByText("Position 12 of 12")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Play replay" }),
    ).toBeInTheDocument();
  });
});
