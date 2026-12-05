import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import * as exifr from "exifr";
import { App } from "../src/App.jsx";

vi.mock("exifr", () => ({
  parse: vi.fn(),
}));

const EXIF_METADATA = {
  Orientation: 6,
  Make: "Canon",
  Model: "EOS R5",
  DateTimeOriginal: "2025:04:12 10:30:00",
};

function createImageFile(name = "sample.jpg", type = "image/jpeg") {
  return new File(["image-content"], name, { type });
}

function uploadImage(file = createImageFile()) {
  const input = screen.getByTestId("metadata-file-input");

  fireEvent.change(input, {
    target: { files: [file] },
  });

  return input;
}

function loadPreview(width = 1600, height = 900) {
  const preview = screen.getByTestId("metadata-preview");

  Object.defineProperty(preview, "naturalWidth", {
    configurable: true,
    value: width,
  });

  Object.defineProperty(preview, "naturalHeight", {
    configurable: true,
    value: height,
  });

  fireEvent.load(preview);

  return preview;
}

beforeEach(() => {
  exifr.parse.mockResolvedValue(EXIF_METADATA);

  vi.stubGlobal("URL", {
    createObjectURL: vi.fn(() => "blob:test-image"),
    revokeObjectURL: vi.fn(),
  });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("Image Metadata Inspector", () => {
  it("renders the upload control and disables export initially", () => {
    render(<App />);

    expect(screen.getByTestId("metadata-file-input")).toBeInTheDocument();
    expect(screen.getByTestId("export-clean-image")).toBeDisabled();
    expect(screen.getByTestId("download-clean-image")).toBeDisabled();
  });

  it("reads and displays image metadata and dimensions", async () => {
    render(<App />);

    uploadImage();

    await waitFor(() => {
      expect(exifr.parse).toHaveBeenCalled();
      expect(screen.getByTestId("metadata-filename")).toHaveTextContent(
        "sample.jpg",
      );
      expect(screen.getByTestId("metadata-orientation")).toHaveTextContent(
        "Rotated 90° clockwise",
      );
      expect(screen.getByTestId("metadata-camera")).toHaveTextContent(
        "Canon EOS R5",
      );
    });

    loadPreview();

    expect(screen.getByTestId("metadata-dimensions")).toHaveTextContent(
      "1600 × 900 px",
    );
    expect(screen.getByTestId("metadata-format")).toHaveTextContent(
      "image/jpeg",
    );
    expect(screen.getByTestId("metadata-captured-at")).toHaveTextContent(
      "2025:04:12 10:30:00",
    );
    expect(screen.getByTestId("export-clean-image")).toBeEnabled();
  });

  it("supports images without embedded metadata", async () => {
    exifr.parse.mockResolvedValueOnce(undefined);

    render(<App />);

    uploadImage(createImageFile("plain.png", "image/png"));

    await waitFor(() => {
      expect(screen.getByTestId("metadata-status")).toHaveTextContent(
        "No supported embedded metadata found.",
      );
    });

    loadPreview(800, 600);

    expect(screen.getByTestId("metadata-dimensions")).toHaveTextContent(
      "800 × 600 px",
    );
    expect(screen.getByTestId("metadata-orientation")).toHaveTextContent(
      "Not available",
    );
    expect(screen.getByTestId("metadata-camera")).toHaveTextContent(
      "Not available",
    );
    expect(screen.queryByTestId("metadata-error")).not.toBeInTheDocument();
  });

  it("rejects unsupported file types", () => {
    render(<App />);

    uploadImage(createImageFile("notes.txt", "text/plain"));

    expect(screen.getByTestId("metadata-error")).toHaveTextContent(
      "Choose a JPEG, PNG, or WebP image.",
    );
    expect(screen.queryByTestId("metadata-preview")).not.toBeInTheDocument();
    expect(screen.getByTestId("export-clean-image")).toBeDisabled();
  });

  it("handles image decoding failures", () => {
    render(<App />);

    uploadImage();

    fireEvent.error(screen.getByTestId("metadata-preview"));

    expect(screen.getByTestId("metadata-error")).toHaveTextContent(
      "could not be decoded",
    );
    expect(screen.getByTestId("export-clean-image")).toBeDisabled();
  });

  it("exports a metadata-free PNG using canvas re-encoding", async () => {
    render(<App />);

    uploadImage();
    await waitFor(() => {
      expect(exifr.parse).toHaveBeenCalled();
    });

    const preview = loadPreview();

    const drawImage = vi.fn();

    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
      drawImage,
    });

    vi.spyOn(HTMLCanvasElement.prototype, "toDataURL").mockReturnValue(
      "data:image/png;base64,Y2xlYW4=",
    );

    fireEvent.click(screen.getByTestId("export-clean-image"));

    expect(drawImage).toHaveBeenCalledWith(preview, 0, 0, 1600, 900);

    expect(HTMLCanvasElement.prototype.toDataURL).toHaveBeenCalledWith(
      "image/png",
    );

    expect(screen.getByTestId("export-result")).toHaveTextContent(
      "Metadata removed",
    );
    expect(screen.getByTestId("download-clean-image")).toBeEnabled();
  });

  it("downloads the exported image as a clean PNG", async () => {
    render(<App />);

    uploadImage();

    await waitFor(() => {
      expect(exifr.parse).toHaveBeenCalled();
    });

    loadPreview();

    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
      drawImage: vi.fn(),
    });

    vi.spyOn(HTMLCanvasElement.prototype, "toDataURL").mockReturnValue(
      "data:image/png;base64,Y2xlYW4=",
    );

    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(() => {});

    fireEvent.click(screen.getByTestId("export-clean-image"));
    fireEvent.click(screen.getByTestId("download-clean-image"));

    expect(clickSpy).toHaveBeenCalledOnce();
  });

  it("clears the previous export when another image is selected", async () => {
    render(<App />);

    uploadImage();

    await waitFor(() => {
      expect(exifr.parse).toHaveBeenCalled();
    });

    loadPreview();

    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
      drawImage: vi.fn(),
    });

    vi.spyOn(HTMLCanvasElement.prototype, "toDataURL").mockReturnValue(
      "data:image/png;base64,Y2xlYW4=",
    );

    fireEvent.click(screen.getByTestId("export-clean-image"));

    expect(screen.getByTestId("export-result")).toBeInTheDocument();

    uploadImage(createImageFile("second.webp", "image/webp"));

    expect(screen.queryByTestId("export-result")).not.toBeInTheDocument();
    expect(screen.getByTestId("download-clean-image")).toBeDisabled();
    expect(screen.getByTestId("export-clean-image")).toBeDisabled();
  });

  it("handles metadata parsing failures without rejecting the image", async () => {
    exifr.parse.mockRejectedValueOnce(new Error("Invalid EXIF data"));

    render(<App />);

    uploadImage();

    await waitFor(() => {
      expect(screen.getByTestId("metadata-status")).toHaveTextContent(
        "No readable embedded metadata found.",
      );
    });

    loadPreview();

    expect(screen.getByTestId("metadata-dimensions")).toHaveTextContent(
      "1600 × 900 px",
    );
    expect(screen.getByTestId("export-clean-image")).toBeEnabled();
    expect(screen.queryByTestId("metadata-error")).not.toBeInTheDocument();
  });
});
