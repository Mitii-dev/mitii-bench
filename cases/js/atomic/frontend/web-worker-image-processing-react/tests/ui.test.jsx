import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { App } from "../src/App.jsx";
import { processImage } from "../src/imageProcessing.js";

class MockWorker {
  static instances = [];

  constructor(url, options) {
    this.url = url;
    this.options = options;
    this.messages = [];
    this.terminated = false;
    MockWorker.instances.push(this);
  }

  postMessage(message, transfer = []) {
    this.messages.push({ message, transfer });
  }

  terminate() {
    this.terminated = true;
  }

  respond(data) {
    this.onmessage?.({ data });
  }

  fail() {
    this.onerror?.({});
  }
}

beforeEach(() => {
  MockWorker.instances = [];
  vi.stubGlobal("Worker", MockWorker);

  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
    putImageData: vi.fn(),
  });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("Worker-Based Image Processing", () => {
  it("creates a module worker and terminates it on unmount", () => {
    const { unmount } = render(<App />);

    const worker = MockWorker.instances[0];

    expect(worker).toBeTruthy();
    expect(worker.options).toEqual({ type: "module" });

    unmount();

    expect(worker.terminated).toBe(true);
  });

  it("loads the deterministic sample image", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("sample-image"));

    expect(screen.getByTestId("image-canvas")).toBeTruthy();
    expect(screen.getByTestId("image-dimensions").textContent).toBe(
      "4 × 4 pixels",
    );
    expect(screen.getByTestId("process-image").disabled).toBe(false);
  });

  it("sends resize work to the worker instead of processing it in the UI", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("sample-image"));
    fireEvent.click(screen.getByTestId("process-image"));

    const worker = MockWorker.instances[0];
    const request = worker.messages[0].message;

    expect(request.operations).toEqual([
      {
        type: "resize",
        width: 8,
        height: 8,
      },
    ]);
    expect(request.image.width).toBe(4);
    expect(request.image.height).toBe(4);
    expect(worker.messages[0].transfer).toHaveLength(1);
    expect(screen.getByTestId("processing-status").textContent).toContain(
      "Processing",
    );
  });

  it("displays the matching worker response", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("sample-image"));
    fireEvent.click(screen.getByTestId("process-image"));

    const worker = MockWorker.instances[0];
    const requestId = worker.messages[0].message.requestId;

    act(() => {
      worker.respond({
        requestId,
        success: true,
        result: {
          width: 2,
          height: 2,
          data: new Uint8ClampedArray(16).buffer,
        },
      });
    });

    expect(screen.getByTestId("image-dimensions").textContent).toBe(
      "2 × 2 pixels",
    );
    expect(screen.getByTestId("processing-status").textContent).toContain(
      "completed",
    );
  });

  it("sends crop settings to the worker", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("sample-image"));

    fireEvent.change(screen.getByLabelText("Operation"), {
      target: { value: "crop" },
    });
    fireEvent.change(screen.getByTestId("crop-x"), {
      target: { value: "1" },
    });
    fireEvent.change(screen.getByTestId("crop-y"), {
      target: { value: "1" },
    });
    fireEvent.change(screen.getByTestId("crop-width"), {
      target: { value: "2" },
    });
    fireEvent.change(screen.getByTestId("crop-height"), {
      target: { value: "2" },
    });

    fireEvent.click(screen.getByTestId("process-image"));

    expect(MockWorker.instances[0].messages[0].message.operations).toEqual([
      {
        type: "crop",
        x: 1,
        y: 1,
        width: 2,
        height: 2,
      },
    ]);
  });

  it("sends filter settings to the worker", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("sample-image"));

    fireEvent.change(screen.getByLabelText("Operation"), {
      target: { value: "filter" },
    });
    fireEvent.change(screen.getByTestId("filter-select"), {
      target: { value: "invert" },
    });

    fireEvent.click(screen.getByTestId("process-image"));

    expect(MockWorker.instances[0].messages[0].message.operations).toEqual([
      {
        type: "filter",
        filter: "invert",
        brightness: 0,
      },
    ]);
  });

  it("ignores a response that arrives after reset", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("sample-image"));
    fireEvent.click(screen.getByTestId("process-image"));

    const worker = MockWorker.instances[0];
    const requestId = worker.messages[0].message.requestId;

    fireEvent.click(screen.getByTestId("reset-image"));

    worker.respond({
      requestId,
      success: true,
      result: {
        width: 99,
        height: 99,
        data: new Uint8ClampedArray(99 * 99 * 4).buffer,
      },
    });

    expect(screen.getByTestId("image-dimensions").textContent).toBe(
      "4 × 4 pixels",
    );
    expect(screen.getByTestId("processing-status").textContent).toBe("Ready");
  });

  it("displays worker processing errors", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("sample-image"));
    fireEvent.click(screen.getByTestId("process-image"));

    const worker = MockWorker.instances[0];
    const requestId = worker.messages[0].message.requestId;

    act(() => {
      worker.respond({
        requestId,
        success: false,
        error: "Invalid crop region.",
      });
    });

    expect(screen.getByTestId("processing-error").textContent).toBe(
      "Invalid crop region.",
    );
    expect(screen.getByTestId("processing-status").textContent).toContain(
      "failed",
    );
  });

  it("resets the preview to the original image", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("sample-image"));
    fireEvent.click(screen.getByTestId("process-image"));

    const worker = MockWorker.instances[0];
    const requestId = worker.messages[0].message.requestId;

    worker.respond({
      requestId,
      success: true,
      result: {
        width: 2,
        height: 2,
        data: new Uint8ClampedArray(16).buffer,
      },
    });

    fireEvent.click(screen.getByTestId("reset-image"));

    expect(screen.getByTestId("image-dimensions").textContent).toBe(
      "4 × 4 pixels",
    );
  });

  it("resizes pixel data to the requested dimensions", () => {
    const result = processImage(
      {
        width: 2,
        height: 2,
        data: new Uint8ClampedArray([
          255, 0, 0, 255, 0, 255, 0, 255, 0, 0, 255, 255, 255, 255, 255, 255,
        ]),
      },
      [{ type: "resize", width: 1, height: 1 }],
    );

    expect(result.width).toBe(1);
    expect(result.height).toBe(1);
    expect(Array.from(result.data)).toEqual([255, 0, 0, 255]);
  });

  it("crops a pixel region", () => {
    const result = processImage(
      {
        width: 2,
        height: 2,
        data: new Uint8ClampedArray([
          255, 0, 0, 255, 0, 255, 0, 255, 0, 0, 255, 255, 255, 255, 255, 255,
        ]),
      },
      [{ type: "crop", x: 1, y: 1, width: 1, height: 1 }],
    );

    expect(result.width).toBe(1);
    expect(result.height).toBe(1);
    expect(Array.from(result.data)).toEqual([255, 255, 255, 255]);
  });

  it("applies the invert filter without changing alpha", () => {
    const result = processImage(
      {
        width: 1,
        height: 1,
        data: new Uint8ClampedArray([10, 20, 30, 128]),
      },
      [{ type: "filter", filter: "invert" }],
    );

    expect(Array.from(result.data)).toEqual([245, 235, 225, 128]);
  });

  it("rejects invalid resize dimensions", () => {
    expect(() =>
      processImage(
        {
          width: 1,
          height: 1,
          data: new Uint8ClampedArray([0, 0, 0, 255]),
        },
        [{ type: "resize", width: 0, height: 2 }],
      ),
    ).toThrow("Resize dimensions must be positive integers.");
  });

  it("rejects crop regions outside the source image", () => {
    expect(() =>
      processImage(
        {
          width: 1,
          height: 1,
          data: new Uint8ClampedArray([0, 0, 0, 255]),
        },
        [{ type: "crop", x: 1, y: 0, width: 1, height: 1 }],
      ),
    ).toThrow("Crop region is outside the image boundaries.");
  });
});
