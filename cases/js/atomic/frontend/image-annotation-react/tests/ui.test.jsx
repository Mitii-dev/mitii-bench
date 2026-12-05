import { afterEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { App } from "../src/App.jsx";

if (!window.PointerEvent) {
  window.PointerEvent = window.MouseEvent;
}
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function setupStage() {
  const stage = screen.getByTestId("annotation-stage");

  vi.spyOn(stage, "getBoundingClientRect").mockReturnValue({
    x: 0,
    y: 0,
    left: 0,
    top: 0,
    right: 1000,
    bottom: 750,
    width: 1000,
    height: 750,
    toJSON: () => ({}),
  });

  return stage;
}

function drawBox(stage, start = [100, 100], end = [400, 350]) {
  fireEvent.pointerDown(stage, {
    button: 0,
    clientX: start[0],
    clientY: start[1],
  });
  fireEvent.pointerMove(stage, {
    clientX: end[0],
    clientY: end[1],
  });
  fireEvent.pointerUp(stage, {
    button: 0,
    clientX: end[0],
    clientY: end[1],
  });
}

function addPolygonPoints(stage, points) {
  points.forEach(([x, y]) => {
    fireEvent.click(stage, { clientX: x, clientY: y });
  });
}

describe("Image Annotation Review Tool", () => {
  it("renders the annotation workspace and defaults to bounding boxes", () => {
    render(<App />);

    expect(screen.getByTestId("annotation-stage")).toBeInTheDocument();
    expect(screen.getByTestId("annotation-list")).toBeInTheDocument();
    expect(screen.getByTestId("annotation-tool-box")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("creates a bounding box with normalized geometry", () => {
    render(<App />);
    const stage = setupStage();

    drawBox(stage);

    expect(screen.getAllByTestId("annotation-item")).toHaveLength(1);
    expect(
      within(screen.getByTestId("annotation-list")).getByText("object"),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("export-annotations"));

    const exported = JSON.parse(screen.getByTestId("export-json").value);
    const geometry = exported.annotations[0].geometry;

    expect(geometry.x).toBeCloseTo(0.1);
    expect(geometry.y).toBeCloseTo(100 / 750);
    expect(geometry.width).toBeCloseTo(0.3);
    expect(geometry.height).toBeCloseTo(250 / 750);
  });

  it("supports dragging a bounding box in reverse direction", () => {
    render(<App />);
    const stage = setupStage();

    drawBox(stage, [600, 500], [200, 200]);

    fireEvent.click(screen.getByTestId("export-annotations"));

    const exported = JSON.parse(screen.getByTestId("export-json").value);
    const geometry = exported.annotations[0].geometry;

    expect(geometry.x).toBeCloseTo(0.2);
    expect(geometry.y).toBeCloseTo(200 / 750);
    expect(geometry.width).toBeCloseTo(0.4);
    expect(geometry.height).toBeCloseTo(300 / 750);
  });

  it("rejects a negligible bounding box", () => {
    render(<App />);
    const stage = setupStage();

    drawBox(stage, [100, 100], [101, 101]);

    expect(screen.queryAllByTestId("annotation-item")).toHaveLength(0);
    expect(screen.getByTestId("annotation-error")).toHaveTextContent(
      "visible width and height",
    );
  });

  it("creates a polygon after three or more points", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("annotation-tool-polygon"));
    const stage = setupStage();

    addPolygonPoints(stage, [
      [100, 100],
      [400, 100],
      [250, 400],
    ]);

    fireEvent.click(screen.getByTestId("finish-polygon"));

    expect(screen.getAllByTestId("annotation-item")).toHaveLength(1);
    expect(
      within(screen.getByTestId("annotation-item")).getByText("Polygon"),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("export-annotations"));

    const exported = JSON.parse(screen.getByTestId("export-json").value);
    expect(exported.annotations[0].type).toBe("polygon");
    expect(exported.annotations[0].geometry.points).toHaveLength(3);
    expect(exported.annotations[0].geometry.points[1]).toEqual({
      x: 0.4,
      y: 100 / 750,
    });
  });

  it("does not finish a polygon with fewer than three points", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("annotation-tool-polygon"));
    const stage = setupStage();

    addPolygonPoints(stage, [
      [100, 100],
      [400, 100],
    ]);

    expect(screen.getByTestId("finish-polygon")).toBeDisabled();
    expect(screen.queryAllByTestId("annotation-item")).toHaveLength(0);
  });

  it("rejects polygons with fewer than three distinct points", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("annotation-tool-polygon"));
    const stage = setupStage();

    addPolygonPoints(stage, [
      [100, 100],
      [100, 100],
      [400, 100],
    ]);

    fireEvent.click(screen.getByTestId("finish-polygon"));

    expect(screen.queryAllByTestId("annotation-item")).toHaveLength(0);
    expect(screen.getByTestId("annotation-error")).toHaveTextContent(
      "three distinct points",
    );
  });

  it("captures the label when an annotation is created", () => {
    render(<App />);
    const stage = setupStage();

    fireEvent.change(screen.getByTestId("annotation-label"), {
      target: { value: "vehicle" },
    });

    drawBox(stage);

    fireEvent.change(screen.getByTestId("annotation-label"), {
      target: { value: "person" },
    });

    expect(
      within(screen.getByTestId("annotation-list")).getByText("vehicle"),
    ).toBeInTheDocument();
  });

  it("reports invalid labels and prevents export", () => {
    render(<App />);
    const stage = setupStage();

    fireEvent.change(screen.getByTestId("annotation-label"), {
      target: { value: "Invalid Label!" },
    });

    drawBox(stage);

    fireEvent.click(screen.getByTestId("validate-annotations"));

    expect(screen.getByTestId("validation-result")).toHaveTextContent(
      "invalid label",
    );
    expect(screen.queryByTestId("export-json")).not.toBeInTheDocument();
  });

  it("removes an annotation from the review list", () => {
    render(<App />);
    const stage = setupStage();

    drawBox(stage);

    expect(screen.getAllByTestId("annotation-item")).toHaveLength(1);

    fireEvent.click(screen.getByTestId("remove-annotation"));

    expect(screen.queryAllByTestId("annotation-item")).toHaveLength(0);
  });

  it("exports valid annotations as formatted JSON", () => {
    render(<App />);
    const stage = setupStage();

    drawBox(stage);

    fireEvent.click(screen.getByTestId("export-annotations"));

    const output = screen.getByTestId("export-json").value;
    const parsed = JSON.parse(output);

    expect(output).toContain("\n");
    expect(parsed.image).toBe("sample-image");
    expect(parsed.annotations).toHaveLength(1);
    expect(parsed.annotations[0].id).toBeTruthy();
  });

  it("clears the previous export when annotations change", () => {
    render(<App />);
    const stage = setupStage();

    drawBox(stage);
    fireEvent.click(screen.getByTestId("export-annotations"));

    expect(screen.getByTestId("export-json")).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("remove-annotation"));

    expect(screen.queryByTestId("export-json")).not.toBeInTheDocument();
  });

  it("does not export when there are no annotations", () => {
    render(<App />);

    expect(screen.getByTestId("export-annotations")).toBeDisabled();
    expect(screen.queryByTestId("export-json")).not.toBeInTheDocument();
  });

  it("invalidates validation after an annotation is removed", () => {
    render(<App />);
    const stage = setupStage();

    drawBox(stage);
    fireEvent.click(screen.getByTestId("validate-annotations"));

    expect(screen.getByTestId("validation-result")).toHaveTextContent(
      "All annotations are valid",
    );

    fireEvent.click(screen.getByTestId("remove-annotation"));

    expect(screen.getByTestId("validation-result")).toHaveTextContent(
      "Validate your annotations before exporting",
    );
  });

  it("allows switching annotation tools and clears an unfinished polygon", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("annotation-tool-polygon"));
    const stage = setupStage();

    addPolygonPoints(stage, [
      [100, 100],
      [400, 100],
    ]);

    fireEvent.click(screen.getByTestId("annotation-tool-box"));

    expect(screen.getByTestId("annotation-tool-box")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.queryAllByTestId("annotation-item")).toHaveLength(0);
  });
});
