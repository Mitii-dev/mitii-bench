import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { App } from "../src/App.jsx";

const createImageBitmapMock = vi.fn();
const drawImageMock = vi.fn();
const translateMock = vi.fn();
const rotateMock = vi.fn();
const toBlobMock = vi.fn();

beforeEach(() => {
  createImageBitmapMock.mockImplementation(async (file) => {
    if (file.name === "broken.png") {
      throw new Error("Unable to decode image.");
    }

    return {
      width: 400,
      height: 200,
      close: vi.fn(),
    };
  });

  toBlobMock.mockImplementation((callback, format) => {
    callback(new Blob(["transformed"], { type: format }));
  });

  vi.stubGlobal("createImageBitmap", createImageBitmapMock);

  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
    translate: translateMock,
    rotate: rotateMock,
    drawImage: drawImageMock,
  });

  vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation(
    toBlobMock,
  );

  vi.stubGlobal("URL", {
    createObjectURL: vi.fn(() => "blob:transformed-image"),
    revokeObjectURL: vi.fn(),
  });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function makeImage(name, type = "image/png") {
  return new File(["image-content"], name, { type });
}

function selectFiles(files) {
  fireEvent.change(screen.getByTestId("image-file-input"), {
    target: { files },
  });
}

describe("Batch Image Transformation Queue", () => {
  it("renders an empty queue and disables processing", () => {
    render(<App />);

    expect(screen.getByText("No images selected.")).toBeInTheDocument();
    expect(screen.getByTestId("start-processing")).toBeDisabled();
    expect(screen.getByTestId("progress-count")).toHaveTextContent("0 / 0");
  });

  it("adds multiple selected images as pending queue items", () => {
    render(<App />);

    selectFiles([
      makeImage("first.png"),
      makeImage("second.jpg", "image/jpeg"),
    ]);

    expect(screen.getAllByTestId("queue-item")).toHaveLength(2);
    expect(screen.getByText("first.png")).toBeInTheDocument();
    expect(screen.getByText("second.jpg")).toBeInTheDocument();
    expect(screen.getAllByText("Status: Pending")).toHaveLength(2);
    expect(screen.getByTestId("start-processing")).toBeEnabled();
  });

  it("processes images and provides individual download links", async () => {
    render(<App />);

    selectFiles([makeImage("first.png"), makeImage("second.png")]);

    fireEvent.click(screen.getByTestId("start-processing"));

    await waitFor(() => {
      expect(screen.getByTestId("progress-count")).toHaveTextContent("2 / 2");
    });

    expect(screen.getAllByText("Status: Completed")).toHaveLength(2);
    expect(screen.getAllByTestId("transformed-download")).toHaveLength(2);
    expect(screen.getByTestId("queue-summary")).toHaveTextContent(
      "2 completed, 0 failed",
    );
  });

  it("continues processing after an individual image fails", async () => {
    render(<App />);

    selectFiles([makeImage("broken.png"), makeImage("working.png")]);

    fireEvent.click(screen.getByTestId("start-processing"));

    await waitFor(() => {
      expect(screen.getByTestId("progress-count")).toHaveTextContent("2 / 2");
    });

    expect(screen.getByText("Status: Failed")).toBeInTheDocument();
    expect(screen.getByText("Status: Completed")).toBeInTheDocument();
    expect(screen.getByText("Unable to decode image.")).toBeInTheDocument();
    expect(screen.getAllByTestId("transformed-download")).toHaveLength(1);
    expect(screen.getByTestId("queue-summary")).toHaveTextContent(
      "1 completed, 1 failed",
    );
  });

  it("applies configured resize, rotation, and output format", async () => {
    render(<App />);

    selectFiles([makeImage("photo.png")]);

    fireEvent.change(screen.getByTestId("transform-width"), {
      target: { value: "200" },
    });
    fireEvent.change(screen.getByTestId("transform-height"), {
      target: { value: "100" },
    });
    fireEvent.change(screen.getByTestId("transform-rotation"), {
      target: { value: "90" },
    });
    fireEvent.change(screen.getByTestId("transform-format"), {
      target: { value: "image/jpeg" },
    });
    const canvasSpy = vi.spyOn(document, "createElement");

    fireEvent.click(screen.getByTestId("start-processing"));

    await waitFor(() => {
      expect(screen.getByText("Status: Completed")).toBeInTheDocument();
    });

    const canvas = canvasSpy.mock.results
      .map((result) => result.value)
      .find((element) => element?.tagName === "CANVAS");

    expect(canvas).toBeDefined();
    expect(canvas.width).toBe(100);
    expect(canvas.height).toBe(200);
    expect(rotateMock).toHaveBeenCalledWith(Math.PI / 2);
    expect(toBlobMock).toHaveBeenCalledWith(
      expect.any(Function),
      "image/jpeg",
      0.9,
    );
  });

  it("replaces the queue when another batch is selected", () => {
    render(<App />);

    selectFiles([makeImage("old.png")]);
    selectFiles([makeImage("new.png")]);

    expect(screen.queryByText("old.png")).not.toBeInTheDocument();
    expect(screen.getByText("new.png")).toBeInTheDocument();
    expect(screen.getByText("Status: Pending")).toBeInTheDocument();
    expect(screen.getByTestId("progress-count")).toHaveTextContent("0 / 1");
  });
});
