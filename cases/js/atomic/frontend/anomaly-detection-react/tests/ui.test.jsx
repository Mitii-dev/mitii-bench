import { describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { App, TIME_SERIES, detectAnomalies } from "../src/App.jsx";

describe("detectAnomalies", () => {
  it("detects positive statistical outliers", () => {
    const data = [
      { id: "a", value: 10 },
      { id: "b", value: 11 },
      { id: "c", value: 10 },
      { id: "d", value: 12 },
      { id: "e", value: 50 },
    ];

    const result = detectAnomalies(data, 1.5);

    expect(result.find((point) => point.id === "e").isAnomaly).toBe(true);
  });

  it("detects negative outliers using absolute z-score", () => {
    const data = [
      { id: "a", value: 10 },
      { id: "b", value: 11 },
      { id: "c", value: 10 },
      { id: "d", value: 12 },
      { id: "e", value: -30 },
    ];

    const result = detectAnomalies(data, 1.5);
    const negativeOutlier = result.find((point) => point.id === "e");

    expect(negativeOutlier.zScore).toBeLessThan(0);
    expect(negativeOutlier.isAnomaly).toBe(true);
  });

  it("uses population standard deviation", () => {
    const result = detectAnomalies(
      [
        { id: "a", value: 1 },
        { id: "b", value: 2 },
        { id: "c", value: 3 },
      ],
      1,
    );

    expect(result[0].zScore).toBeCloseTo(-1.2247, 3);
    expect(result[1].zScore).toBeCloseTo(0, 5);
    expect(result[2].zScore).toBeCloseTo(1.2247, 3);
  });

  it("uses an inclusive anomaly threshold", () => {
    const data = [
      { id: "a", value: 1 },
      { id: "b", value: 2 },
      { id: "c", value: 3 },
    ];

    const result = detectAnomalies(data, Math.sqrt(1.5));

    expect(result[0].isAnomaly).toBe(true);
    expect(result[2].isAnomaly).toBe(true);
  });

  it("does not flag observations below the threshold", () => {
    const data = [
      { id: "a", value: 1 },
      { id: "b", value: 2 },
      { id: "c", value: 3 },
    ];

    const result = detectAnomalies(data, 2);

    expect(result.every((point) => !point.isAnomaly)).toBe(true);
  });

  it("returns zero z-scores for a constant dataset", () => {
    const result = detectAnomalies(
      [
        { id: "a", value: 7 },
        { id: "b", value: 7 },
        { id: "c", value: 7 },
      ],
      0.5,
    );

    expect(result.every((point) => point.zScore === 0)).toBe(true);
    expect(result.every((point) => !point.isAnomaly)).toBe(true);
  });

  it("returns an empty array for an empty dataset", () => {
    expect(detectAnomalies([], 1.8)).toEqual([]);
  });

  it("returns an empty array for non-array input", () => {
    expect(detectAnomalies(null, 1.8)).toEqual([]);
  });

  it("uses the default threshold when no threshold is supplied", () => {
    const data = [
      { id: "a", value: 10 },
      { id: "b", value: 11 },
      { id: "c", value: 10 },
      { id: "d", value: 12 },
      { id: "e", value: 50 },
    ];

    const defaultResult = detectAnomalies(data);
    const explicitResult = detectAnomalies(data, 1.8);

    expect(defaultResult.map((point) => point.isAnomaly)).toEqual(
      explicitResult.map((point) => point.isAnomaly),
    );
  });

  it("does not mutate the original dataset", () => {
    const data = [
      { id: "a", value: 10 },
      { id: "b", value: 11 },
      { id: "c", value: 50 },
    ];
    const original = structuredClone(data);

    detectAnomalies(data, 1);

    expect(data).toEqual(original);
  });

  it("preserves additional observation properties", () => {
    const data = [
      { id: "a", value: 10, timestamp: "09:00", source: "sensor-a" },
      { id: "b", value: 11, timestamp: "10:00", source: "sensor-a" },
      { id: "c", value: 50, timestamp: "11:00", source: "sensor-b" },
    ];

    const result = detectAnomalies(data, 1);

    expect(result[2].timestamp).toBe("11:00");
    expect(result[2].source).toBe("sensor-b");
  });

  it("does not classify every point as anomalous for a constant dataset", () => {
    const result = detectAnomalies(
      Array.from({ length: 8 }, (_, index) => ({
        id: `point-${index}`,
        value: 100,
      })),
      0.5,
    );

    expect(result.filter((point) => point.isAnomaly)).toHaveLength(0);
  });

  it("returns a finite z-score for every point in a constant dataset", () => {
    const result = detectAnomalies([
      { id: "a", value: 5 },
      { id: "b", value: 5 },
      { id: "c", value: 5 },
    ]);

    expect(result.every((point) => Number.isFinite(point.zScore))).toBe(true);
  });
});

describe("Time-Series Anomaly Review UI", () => {
  it("renders the review interface and summary", () => {
    render(<App />);

    expect(screen.getByTestId("anomaly-review")).toBeInTheDocument();
    expect(screen.getByTestId("anomaly-count")).toBeInTheDocument();
    expect(screen.getByTestId("normal-count")).toBeInTheDocument();
    expect(screen.getByTestId("observation-count")).toBeInTheDocument();
  });

  it("renders all sample observations", () => {
    render(<App />);

    expect(screen.getByTestId("anomaly-list").children).toHaveLength(
      TIME_SERIES.length,
    );
  });

  it("detects the expected sample anomalies at the default threshold", () => {
    render(<App />);

    expect(screen.getByTestId("anomaly-count")).toHaveTextContent("2");
    expect(screen.getByTestId("normal-count")).toHaveTextContent("10");
  });

  it("renders the threshold control with its default value", () => {
    render(<App />);

    expect(screen.getByTestId("anomaly-threshold")).toHaveValue("1.8");
  });

  it("updates anomaly counts when the threshold increases", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("anomaly-threshold"), {
      target: { value: "4" },
    });

    expect(screen.getByTestId("anomaly-count")).toHaveTextContent("0");
    expect(screen.getByTestId("normal-count")).toHaveTextContent("12");
  });

  it("updates anomaly counts when the threshold decreases", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("anomaly-threshold"), {
      target: { value: "0.5" },
    });

    expect(
      Number(screen.getByTestId("anomaly-count").textContent),
    ).toBeGreaterThan(2);
  });

  it("renders the observation selector", () => {
    render(<App />);

    expect(
      screen.getByRole("combobox", { name: "Select observation" }),
    ).toBeInTheDocument();
  });

  it("renders the annotation editor and action buttons", () => {
    render(<App />);

    expect(screen.getByTestId("annotation-editor")).toBeInTheDocument();
    expect(screen.getByTestId("save-annotation")).toBeInTheDocument();
    expect(screen.getByTestId("delete-annotation")).toBeInTheDocument();
  });

  it("saves an annotation for the selected observation", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("observation-selector"), {
      target: { value: "obs-007" },
    });

    fireEvent.change(screen.getByTestId("annotation-editor"), {
      target: { value: "Unexpected traffic spike." },
    });

    fireEvent.click(screen.getByTestId("save-annotation"));

    expect(screen.getByTestId("annotation-editor")).toHaveValue(
      "Unexpected traffic spike.",
    );
    expect(
      screen.getByText("An annotation is saved for this observation."),
    ).toBeInTheDocument();
  });

  it("trims whitespace before saving an annotation", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("annotation-editor"), {
      target: { value: "  Review sensor behavior  " },
    });

    fireEvent.click(screen.getByTestId("save-annotation"));

    expect(screen.getByTestId("annotation-editor")).toHaveValue(
      "Review sensor behavior",
    );
  });

  it("does not save an empty annotation", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("annotation-editor"), {
      target: { value: "   " },
    });

    fireEvent.click(screen.getByTestId("save-annotation"));

    expect(
      screen.getByText("No annotation saved for this observation."),
    ).toBeInTheDocument();
  });

  it("loads the correct annotation when switching observations", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("observation-selector"), {
      target: { value: "obs-007" },
    });
    fireEvent.change(screen.getByTestId("annotation-editor"), {
      target: { value: "Investigate spike." },
    });
    fireEvent.click(screen.getByTestId("save-annotation"));

    fireEvent.change(screen.getByTestId("observation-selector"), {
      target: { value: "obs-001" },
    });

    expect(screen.getByTestId("annotation-editor")).toHaveValue("");

    fireEvent.change(screen.getByTestId("observation-selector"), {
      target: { value: "obs-007" },
    });

    expect(screen.getByTestId("annotation-editor")).toHaveValue(
      "Investigate spike.",
    );
  });

  it("allows an existing annotation to be edited", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("annotation-editor"), {
      target: { value: "Initial note" },
    });
    fireEvent.click(screen.getByTestId("save-annotation"));

    fireEvent.change(screen.getByTestId("annotation-editor"), {
      target: { value: "Updated analyst note" },
    });
    fireEvent.click(screen.getByTestId("save-annotation"));

    expect(screen.getByTestId("annotation-editor")).toHaveValue(
      "Updated analyst note",
    );
  });

  it("removes an existing annotation", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("annotation-editor"), {
      target: { value: "Remove this note" },
    });
    fireEvent.click(screen.getByTestId("save-annotation"));

    fireEvent.click(screen.getByTestId("delete-annotation"));

    expect(screen.getByTestId("annotation-editor")).toHaveValue("");
    expect(
      screen.getByText("No annotation saved for this observation."),
    ).toBeInTheDocument();
  });

  it("keeps annotations isolated between observations", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("observation-selector"), {
      target: { value: "obs-007" },
    });
    fireEvent.change(screen.getByTestId("annotation-editor"), {
      target: { value: "First observation note" },
    });
    fireEvent.click(screen.getByTestId("save-annotation"));

    fireEvent.change(screen.getByTestId("observation-selector"), {
      target: { value: "obs-011" },
    });
    fireEvent.change(screen.getByTestId("annotation-editor"), {
      target: { value: "Second observation note" },
    });
    fireEvent.click(screen.getByTestId("save-annotation"));

    fireEvent.change(screen.getByTestId("observation-selector"), {
      target: { value: "obs-007" },
    });

    expect(screen.getByTestId("annotation-editor")).toHaveValue(
      "First observation note",
    );
  });

  it("allows annotations on normal observations", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("observation-selector"), {
      target: { value: "obs-001" },
    });
    fireEvent.change(screen.getByTestId("annotation-editor"), {
      target: { value: "Normal baseline observation." },
    });
    fireEvent.click(screen.getByTestId("save-annotation"));

    expect(
      screen.getByText("An annotation is saved for this observation."),
    ).toBeInTheDocument();
  });

  it("preserves annotations when the detection threshold changes", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("observation-selector"), {
      target: { value: "obs-007" },
    });
    fireEvent.change(screen.getByTestId("annotation-editor"), {
      target: { value: "Keep this note." },
    });
    fireEvent.click(screen.getByTestId("save-annotation"));

    fireEvent.change(screen.getByTestId("anomaly-threshold"), {
      target: { value: "4" },
    });

    expect(screen.getByTestId("annotation-editor")).toHaveValue(
      "Keep this note.",
    );
  });

  it("disables annotation removal when no annotation exists", () => {
    render(<App />);

    expect(screen.getByTestId("delete-annotation")).toBeDisabled();
  });

  it("enables annotation removal after saving a note", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("annotation-editor"), {
      target: { value: "A saved note" },
    });
    fireEvent.click(screen.getByTestId("save-annotation"));

    expect(screen.getByTestId("delete-annotation")).toBeEnabled();
  });
});
