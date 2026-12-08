import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { App } from "../src/App.jsx";

describe("Subtitle Timing Editor", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders the editor and initial subtitle cues", () => {
    render(<App />);

    expect(screen.getByTestId("subtitle-editor")).toBeInTheDocument();
    expect(screen.getByTestId("cue-count")).toHaveTextContent("Cues: 3");
    expect(screen.getByTestId("cue-start-1")).toHaveValue(0);
    expect(screen.getByTestId("cue-end-1")).toHaveValue(2);
    expect(screen.getByTestId("cue-text-1")).toHaveValue(
      "Welcome to the subtitle timing editor.",
    );
  });

  it("updates subtitle text when a cue is edited", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("cue-text-1"), {
      target: { value: "Updated subtitle text." },
    });

    expect(screen.getByTestId("cue-text-1")).toHaveValue(
      "Updated subtitle text.",
    );
  });

  it("updates cue timing when start and end values are edited", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("cue-start-1"), {
      target: { value: "0.5" },
    });

    fireEvent.change(screen.getByTestId("cue-end-1"), {
      target: { value: "2.5" },
    });

    expect(screen.getByTestId("cue-start-1")).toHaveValue(0.5);
    expect(screen.getByTestId("cue-end-1")).toHaveValue(2.5);
  });

  it("detects overlapping cues after timing edits", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("cue-start-2"), {
      target: { value: "1.5" },
    });

    expect(screen.getByTestId("overlap-count")).toHaveTextContent(
      "Overlaps: 1",
    );
    expect(screen.getByTestId("overlap-list")).toHaveTextContent(
      "Cue 1 overlaps Cue 2",
    );
  });

  it("does not report cues that only touch at an exact boundary", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("cue-start-2"), {
      target: { value: "2" },
    });

    expect(screen.getByTestId("overlap-count")).toHaveTextContent(
      "Overlaps: 0",
    );
    expect(screen.getByTestId("overlap-list")).toHaveTextContent(
      "No overlapping cues detected.",
    );
  });

  it("detects overlaps regardless of cue display order", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("cue-start-1"), {
      target: { value: "6" },
    });
    fireEvent.change(screen.getByTestId("cue-end-1"), {
      target: { value: "8" },
    });

    expect(screen.getByTestId("overlap-list")).toHaveTextContent(
      "Cue 3 overlaps Cue 1",
    );
  });

  it("shifts every cue by the configured positive offset", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("shift-amount"), {
      target: { value: "1.5" },
    });

    fireEvent.click(screen.getByTestId("apply-shift"));

    expect(screen.getByTestId("cue-start-1")).toHaveValue(1.5);
    expect(screen.getByTestId("cue-end-1")).toHaveValue(3.5);
    expect(screen.getByTestId("cue-start-2")).toHaveValue(4);
    expect(screen.getByTestId("cue-end-2")).toHaveValue(6);
    expect(screen.queryByTestId("shift-error")).not.toBeInTheDocument();
  });

  it("supports negative shifts when all resulting start times remain non-negative", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("shift-amount"), {
      target: { value: "1" },
    });
    fireEvent.click(screen.getByTestId("apply-shift"));

    fireEvent.change(screen.getByTestId("shift-amount"), {
      target: { value: "-0.5" },
    });
    fireEvent.click(screen.getByTestId("apply-shift"));

    expect(screen.getByTestId("cue-start-1")).toHaveValue(0.5);
    expect(screen.getByTestId("cue-end-1")).toHaveValue(2.5);
    expect(screen.queryByTestId("shift-error")).not.toBeInTheDocument();
  });

  it("rejects a shift that would create negative start times", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("shift-amount"), {
      target: { value: "-1" },
    });

    fireEvent.click(screen.getByTestId("apply-shift"));

    expect(screen.getByTestId("cue-start-1")).toHaveValue(0);
    expect(screen.getByTestId("cue-start-2")).toHaveValue(2.5);
    expect(screen.getByTestId("shift-error")).toHaveTextContent(
      "The shift would create a negative start time.",
    );
  });

  it("marks invalid cue timing and prevents export", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("cue-end-1"), {
      target: { value: "0" },
    });

    expect(screen.getByTestId("invalid-count")).toHaveTextContent(
      "Invalid cues: 1",
    );
    expect(screen.getByTestId("cue-error")).toBeInTheDocument();
    expect(screen.getByTestId("export-subtitles")).toBeDisabled();
  });

  it("exports valid cues as SRT with sequential numbering", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("export-subtitles"));

    const output = screen.getByTestId("export-output");

    expect(output.value).toContain("1\n00:00:00,000 --> 00:00:02,000");
    expect(output.value).toContain("Welcome to the subtitle timing editor.");
    expect(output.value).toContain("2\n00:00:02,500 --> 00:00:04,500");
  });

  it("exports valid cues as WebVTT", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("export-format"), {
      target: { value: "vtt" },
    });

    fireEvent.click(screen.getByTestId("export-subtitles"));

    const output = screen.getByTestId("export-output");

    expect(output.value.startsWith("WEBVTT\n\n")).toBe(true);
    expect(output.value).toContain("00:00:00.000 --> 00:00:02.000");
    expect(output.value).toContain("Welcome to the subtitle timing editor.");
  });

  it("exports cues in chronological order rather than display order", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("cue-start-1"), {
      target: { value: "8" },
    });
    fireEvent.change(screen.getByTestId("cue-end-1"), {
      target: { value: "9" },
    });

    fireEvent.click(screen.getByTestId("export-subtitles"));

    const output = screen.getByTestId("export-output").value;

    expect(
      output.indexOf("Edit the timing of each subtitle cue."),
    ).toBeLessThan(output.indexOf("Welcome to the subtitle timing editor."));
  });

  it("clears generated export content after cue edits", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("export-subtitles"));

    expect(screen.getByTestId("export-output").value).not.toBe("");

    fireEvent.change(screen.getByTestId("cue-text-1"), {
      target: { value: "Changed text" },
    });

    expect(screen.getByTestId("export-output")).toHaveValue("");
  });
});
