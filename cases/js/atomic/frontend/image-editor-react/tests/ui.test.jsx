import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { App } from "../src/App.jsx";

function installCanvasMocks() {
  HTMLCanvasElement.prototype.getContext = vi.fn(() => ({
    drawImage: vi.fn(),
    clearRect: vi.fn(),
    translate: vi.fn(),
    rotate: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    fillText: vi.fn(),
    strokeText: vi.fn(),
    setTransform: vi.fn(),
  }));

  HTMLCanvasElement.prototype.toDataURL = vi.fn(function () {
    return `data:image/mock;${this.width}x${this.height}`;
  });

  HTMLCanvasElement.prototype.toBlob = vi.fn(function (callback, type) {
    callback(new Blob(["image"], { type: type || "image/png" }));
  });

  class MockImage {
    constructor() {
      this.onload = null;
      this.onerror = null;
      this.naturalWidth = 100;
      this.naturalHeight = 80;
    }

    set src(value) {
      this._src = value;
      const dimensions = String(value).match(/;(\d+)x(\d+)/);

      if (dimensions) {
        this.naturalWidth = Number(dimensions[1]);
        this.naturalHeight = Number(dimensions[2]);
      }

      queueMicrotask(() => this.onload?.());
    }

    get src() {
      return this._src;
    }
  }

  vi.stubGlobal("Image", MockImage);
  vi.stubGlobal("URL", {
    ...URL,
    createObjectURL: vi.fn(() => "blob:mock-image"),
    revokeObjectURL: vi.fn(),
  });
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
}

async function uploadImage() {
  const file = new File(["image"], "sample.png", {
    type: "image/png",
  });

  fireEvent.change(screen.getByTestId("image-input"), {
    target: { files: [file] },
  });

  await waitFor(() => {
    expect(screen.getByTestId("image-canvas")).toBeInTheDocument();
  });

  await waitFor(() => {
    expect(screen.getByText("100 × 80 px")).toBeInTheDocument();
  });
}

beforeEach(() => {
  installCanvasMocks();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("Image Editor", () => {
  it("renders the workspace and disables editing before upload", () => {
    render(<App />);

    expect(screen.getByTestId("image-editor")).toBeInTheDocument();
    expect(screen.getByTestId("image-input")).toBeInTheDocument();
    expect(screen.getByTestId("export-button")).toBeDisabled();
    expect(screen.getByTestId("rotate-right")).toBeDisabled();
  });

  it("loads a supported image and displays its dimensions", async () => {
    render(<App />);

    await uploadImage();

    expect(screen.getByTestId("export-button")).toBeEnabled();
    expect(screen.getByTestId("image-canvas")).toBeInTheDocument();
  });

  it("rejects unsupported image formats", async () => {
    render(<App />);

    const file = new File(["text"], "sample.gif", {
      type: "image/gif",
    });

    fireEvent.change(screen.getByTestId("image-input"), {
      target: { files: [file] },
    });

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Unsupported image type",
    );
  });

  it("rotates the image and updates its dimensions", async () => {
    render(<App />);
    await uploadImage();

    fireEvent.click(screen.getByTestId("rotate-right"));

    await waitFor(() => {
      expect(screen.getByText("80 × 100 px")).toBeInTheDocument();
    });
  });

  it("supports rotation in both directions", async () => {
    render(<App />);
    await uploadImage();

    fireEvent.click(screen.getByTestId("rotate-left"));

    await waitFor(() => {
      expect(screen.getByText("80 × 100 px")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByTestId("rotate-right"));

    await waitFor(() => {
      expect(screen.getByText("100 × 80 px")).toBeInTheDocument();
    });
  });

  it("rejects an invalid crop without changing the image", async () => {
    render(<App />);
    await uploadImage();

    fireEvent.change(screen.getByTestId("crop-x"), {
      target: { value: "95" },
    });
    fireEvent.change(screen.getByTestId("crop-width"), {
      target: { value: "20" },
    });
    fireEvent.change(screen.getByTestId("crop-height"), {
      target: { value: "20" },
    });

    fireEvent.click(screen.getByTestId("apply-crop"));

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Crop region is invalid",
    );
    expect(screen.getByText("100 × 80 px")).toBeInTheDocument();
  });

  it("applies a valid crop and updates dimensions", async () => {
    render(<App />);
    await uploadImage();

    fireEvent.change(screen.getByTestId("crop-x"), {
      target: { value: "10" },
    });
    fireEvent.change(screen.getByTestId("crop-y"), {
      target: { value: "10" },
    });
    fireEvent.change(screen.getByTestId("crop-width"), {
      target: { value: "50" },
    });
    fireEvent.change(screen.getByTestId("crop-height"), {
      target: { value: "40" },
    });

    fireEvent.click(screen.getByTestId("apply-crop"));

    await waitFor(() => {
      expect(screen.getByText("50 × 40 px")).toBeInTheDocument();
    });
  });

  it("rejects resize dimensions above the supported limit", async () => {
    render(<App />);
    await uploadImage();

    fireEvent.change(screen.getByTestId("resize-width"), {
      target: { value: "5000" },
    });
    fireEvent.change(screen.getByTestId("resize-height"), {
      target: { value: "200" },
    });

    fireEvent.click(screen.getByTestId("apply-resize"));

    expect(screen.getByRole("alert")).toHaveTextContent("between 1 and 4096");
    expect(screen.getByText("100 × 80 px")).toBeInTheDocument();
  });

  it("resizes the image to the requested dimensions", async () => {
    render(<App />);
    await uploadImage();

    fireEvent.change(screen.getByTestId("resize-width"), {
      target: { value: "200" },
    });
    fireEvent.change(screen.getByTestId("resize-height"), {
      target: { value: "150" },
    });

    fireEvent.click(screen.getByTestId("apply-resize"));

    await waitFor(() => {
      expect(screen.getByText("200 × 150 px")).toBeInTheDocument();
    });
  });

  it("adds an annotation and includes it in the editing state", async () => {
    render(<App />);
    await uploadImage();

    fireEvent.change(screen.getByTestId("annotation-text"), {
      target: { value: "Approved" },
    });

    fireEvent.click(screen.getByTestId("add-annotation"));

    expect(screen.getByTestId("annotation-text")).toHaveValue("");
    expect(screen.getByTestId("undo-button")).toBeEnabled();
  });

  it("rejects empty annotation text", async () => {
    render(<App />);
    await uploadImage();

    fireEvent.click(screen.getByTestId("add-annotation"));

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Enter annotation text",
    );
  });

  it("rejects annotation coordinates outside the image", async () => {
    render(<App />);
    await uploadImage();

    fireEvent.change(screen.getByTestId("annotation-text"), {
      target: { value: "Outside" },
    });
    fireEvent.change(screen.getByTestId("annotation-x"), {
      target: { value: "150" },
    });

    fireEvent.click(screen.getByTestId("add-annotation"));

    expect(screen.getByRole("alert")).toHaveTextContent(
      "coordinates must be inside",
    );
  });

  it("toggles before and after comparison without changing dimensions", async () => {
    render(<App />);
    await uploadImage();

    fireEvent.click(screen.getByTestId("rotate-right"));

    await waitFor(() => {
      expect(screen.getByText("80 × 100 px")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByTestId("comparison-toggle"));

    await waitFor(() => {
      expect(screen.getByText("80 × 100 px")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByTestId("comparison-toggle"));

    expect(screen.getByText("80 × 100 px")).toBeInTheDocument();
  });

  it("supports zoom within the defined limits", async () => {
    render(<App />);
    await uploadImage();

    expect(screen.getByTestId("zoom-level")).toHaveTextContent("100%");

    fireEvent.click(screen.getByTestId("zoom-in"));

    expect(screen.getByTestId("zoom-level")).toHaveTextContent("125%");

    fireEvent.click(screen.getByTestId("zoom-reset"));

    expect(screen.getByTestId("zoom-level")).toHaveTextContent("100%");
  });

  it("supports panning without changing image dimensions", async () => {
    render(<App />);
    await uploadImage();

    fireEvent.click(screen.getByTestId("pan-right"));
    fireEvent.click(screen.getByTestId("pan-down"));

    expect(screen.getByText("100 × 80 px")).toBeInTheDocument();
  });

  it("undoes and redoes an image transformation", async () => {
    render(<App />);
    await uploadImage();

    expect(screen.getByTestId("undo-button")).toBeDisabled();

    fireEvent.click(screen.getByTestId("rotate-right"));

    await waitFor(() => {
      expect(screen.getByText("80 × 100 px")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByTestId("undo-button"));

    await waitFor(() => {
      expect(screen.getByText("100 × 80 px")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByTestId("redo-button"));

    await waitFor(() => {
      expect(screen.getByText("80 × 100 px")).toBeInTheDocument();
    });
  });

  it("does not enable redo when no forward history exists", async () => {
    render(<App />);
    await uploadImage();

    expect(screen.getByTestId("redo-button")).toBeDisabled();

    fireEvent.click(screen.getByTestId("rotate-right"));

    await waitFor(() => {
      expect(screen.getByTestId("undo-button")).toBeEnabled();
    });

    fireEvent.click(screen.getByTestId("undo-button"));

    await waitFor(() => {
      expect(screen.getByTestId("redo-button")).toBeEnabled();
    });
  });

  it("exports the edited image in the selected format", async () => {
    render(<App />);
    await uploadImage();

    fireEvent.change(screen.getByTestId("export-format"), {
      target: { value: "image/jpeg" },
    });

    fireEvent.click(screen.getByTestId("export-button"));

    await waitFor(() => {
      expect(screen.getByTestId("export-status")).toHaveTextContent(
        "Export complete",
      );
    });

    expect(HTMLCanvasElement.prototype.toBlob).toHaveBeenCalledWith(
      expect.any(Function),
      "image/jpeg",
      0.8,
    );
    expect(HTMLAnchorElement.prototype.click).toHaveBeenCalled();
  });

  it("does not apply lossy quality to PNG exports", async () => {
    render(<App />);
    await uploadImage();

    fireEvent.change(screen.getByTestId("compression-quality"), {
      target: { value: "0.3" },
    });

    fireEvent.click(screen.getByTestId("export-button"));

    await waitFor(() => {
      expect(screen.getByTestId("export-status")).toHaveTextContent(
        "Export complete",
      );
    });

    expect(HTMLCanvasElement.prototype.toBlob).toHaveBeenCalledWith(
      expect.any(Function),
      "image/png",
      undefined,
    );
  });
});
