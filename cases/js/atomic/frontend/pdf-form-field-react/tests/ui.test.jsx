import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { App } from "../src/App.jsx";

const pdfMocks = vi.hoisted(() => ({
  load: vi.fn(),
  getDocument: vi.fn(),
  globalWorkerOptions: {},
  rgb: vi.fn((r, g, b) => ({ r, g, b })),
}));

vi.mock("pdf-lib", () => ({
  PDFDocument: {
    load: pdfMocks.load,
  },
  rgb: pdfMocks.rgb,
}));

vi.mock("pdfjs-dist", () => ({
  getDocument: pdfMocks.getDocument,
  GlobalWorkerOptions: pdfMocks.globalWorkerOptions,
}));

vi.mock("pdfjs-dist/build/pdf.worker.min.mjs?url", () => ({
  default: "mock-worker.js",
}));

let sourceDocument;
let outputDocument;
let outputPages;
let form;
let textField;
let checkbox;
let pdfJsDocument;

function makePDFFile(name = "sample.pdf", type = "application/pdf") {
  const file = new File(["mock-pdf-content"], name, { type });

  Object.defineProperty(file, "arrayBuffer", {
    value: vi.fn().mockResolvedValue(new ArrayBuffer(8)),
  });

  return file;
}

function uploadPDF(file = makePDFFile()) {
  fireEvent.change(screen.getByTestId("pdf-file-input"), {
    target: { files: [file] },
  });
}

async function loadWorkspace() {
  render(<App />);
  uploadPDF();
  await screen.findByTestId("pdf-page-list");
  await screen.findAllByTestId("pdf-page");
}

function clickPage(pageIndex, x = 100, y = 100) {
  const page = screen.getAllByTestId("pdf-page")[pageIndex];
  const surface = page.firstElementChild;

  vi.spyOn(surface, "getBoundingClientRect").mockReturnValue({
    left: 0,
    top: 0,
    right: 600,
    bottom: 800,
    width: 600,
    height: 800,
    x: 0,
    y: 0,
    toJSON: () => ({}),
  });

  fireEvent.click(surface, {
    clientX: x,
    clientY: y,
  });
}

function createMockPage(width, height) {
  return {
    getSize: () => ({ width, height }),
    drawRectangle: vi.fn(),
    drawText: vi.fn(),
  };
}

beforeEach(() => {
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({});
  const sourcePages = [createMockPage(600, 800), createMockPage(400, 500)];

  sourceDocument = {
    getPages: () => sourcePages,
  };

  outputPages = [createMockPage(600, 800), createMockPage(400, 500)];

  textField = {
    addToPage: vi.fn(),
  };

  checkbox = {
    addToPage: vi.fn(),
  };

  form = {
    createTextField: vi.fn(() => textField),
    createCheckBox: vi.fn(() => checkbox),
  };

  outputDocument = {
    getPages: () => outputPages,
    getForm: vi.fn(() => form),
    save: vi.fn(async () => new Uint8Array([1, 2, 3])),
  };

  const renderedPages = [
    { width: 600, height: 800 },
    { width: 400, height: 500 },
  ];

  pdfJsDocument = {
    getPage: vi.fn(async (pageNumber) => ({
      getViewport: vi.fn(() => ({
        width: renderedPages[pageNumber - 1].width,
        height: renderedPages[pageNumber - 1].height,
      })),
      render: vi.fn(() => ({
        promise: Promise.resolve(),
        cancel: vi.fn(),
      })),
    })),
    destroy: vi.fn(),
  };

  pdfMocks.load
    .mockReset()
    .mockResolvedValueOnce(sourceDocument)
    .mockResolvedValue(outputDocument);

  pdfMocks.getDocument.mockReset().mockReturnValue({
    promise: Promise.resolve(pdfJsDocument),
  });

  vi.stubGlobal("URL", {
    createObjectURL: vi.fn(() => "blob:exported-pdf"),
    revokeObjectURL: vi.fn(),
  });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("PDF Form Field Designer", () => {
  it("renders the workspace and loads PDF pages", async () => {
    await loadWorkspace();

    expect(screen.getByTestId("pdf-workspace")).toBeInTheDocument();
    expect(screen.getByTestId("pdf-file-input")).toBeInTheDocument();
    expect(screen.getAllByTestId("pdf-page")).toHaveLength(2);
    expect(pdfMocks.load).toHaveBeenCalledTimes(1);
    expect(pdfMocks.getDocument).toHaveBeenCalledTimes(1);
  });

  it("rejects a non-PDF file", async () => {
    render(<App />);

    uploadPDF(makePDFFile("notes.txt", "text/plain"));

    expect(await screen.findByTestId("pdf-error")).toHaveTextContent(
      "Please select a valid PDF file.",
    );

    expect(pdfMocks.load).not.toHaveBeenCalled();
    expect(pdfMocks.getDocument).not.toHaveBeenCalled();
  });

  it("shows an error when the PDF cannot be loaded", async () => {
    pdfMocks.load
      .mockReset()
      .mockRejectedValueOnce(new Error("Invalid PDF document"));

    render(<App />);
    uploadPDF();

    expect(await screen.findByTestId("pdf-error")).toHaveTextContent(
      "Invalid PDF document",
    );
  });

  it("places text, checkbox, and signature fields on PDF pages", async () => {
    await loadWorkspace();

    clickPage(0, 120, 160);

    expect(screen.getByTestId("field-count")).toHaveTextContent("1 field");

    fireEvent.click(screen.getByTestId("field-tool-checkbox"));
    clickPage(1, 200, 250);

    fireEvent.click(screen.getByTestId("field-tool-signature"));
    clickPage(0, 300, 400);

    expect(screen.getByTestId("field-count")).toHaveTextContent("3 fields");
    expect(screen.getAllByTestId("pdf-field")).toHaveLength(3);

    expect(
      screen.getByRole("button", {
        name: "Text field on page 1",
      }),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("button", {
        name: "Checkbox field on page 2",
      }),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("button", {
        name: "Signature field on page 1",
      }),
    ).toBeInTheDocument();
  });

  it("removes the selected field", async () => {
    await loadWorkspace();

    clickPage(0);

    expect(screen.getByTestId("field-count")).toHaveTextContent("1 field");

    fireEvent.click(screen.getByRole("button", { name: "Remove selected" }));

    expect(screen.getByTestId("field-count")).toHaveTextContent("0 fields");
    expect(screen.queryByTestId("pdf-field")).not.toBeInTheDocument();
  });

  it("exports text and checkbox fields as actual PDF form fields", async () => {
    await loadWorkspace();

    fireEvent.click(screen.getByTestId("field-tool-text"));
    clickPage(1, 120, 160);

    fireEvent.click(screen.getByTestId("field-tool-checkbox"));
    clickPage(0, 240, 320);

    fireEvent.click(screen.getByTestId("export-pdf"));

    await screen.findByTestId("export-download");

    expect(pdfMocks.load).toHaveBeenCalledTimes(2);
    expect(form.createTextField).toHaveBeenCalledTimes(1);
    expect(form.createCheckBox).toHaveBeenCalledTimes(1);

    expect(textField.addToPage).toHaveBeenCalledWith(
      outputPages[1],
      expect.objectContaining({
        x: 80,
        y: 370,
        width: 120,
        height: 30,
      }),
    );

    expect(checkbox.addToPage).toHaveBeenCalledWith(
      outputPages[0],
      expect.objectContaining({
        x: 240,
        y: 448,
      }),
    );

    expect(outputDocument.save).toHaveBeenCalledTimes(1);
  });

  it("exports a signature field as a visible PDF placeholder", async () => {
    await loadWorkspace();

    fireEvent.click(screen.getByTestId("field-tool-signature"));
    clickPage(0, 120, 160);

    fireEvent.click(screen.getByTestId("export-pdf"));

    await screen.findByTestId("export-download");

    const rectangleCall = outputPages[0].drawRectangle.mock.calls[0][0];

    expect(rectangleCall.x).toBe(120);
    expect(rectangleCall.y).toBe(584);
    expect(rectangleCall.width).toBeCloseTo(168);
    expect(rectangleCall.height).toBeCloseTo(56);
    expect(rectangleCall.borderWidth).toBe(1);

    expect(outputPages[0].drawText).toHaveBeenCalledWith(
      "SIGNATURE",
      expect.objectContaining({
        x: 124,
        y: 608,
        size: 8,
      }),
    );

    expect(form.createTextField).not.toHaveBeenCalled();
    expect(form.createCheckBox).not.toHaveBeenCalled();
  });

  it("exports a downloadable PDF with the expected filename", async () => {
    await loadWorkspace();

    fireEvent.click(screen.getByTestId("export-pdf"));

    const download = await screen.findByTestId("export-download");

    expect(download).toHaveAttribute("href", "blob:exported-pdf");
    expect(download).toHaveAttribute("download", "sample-filled.pdf");
    expect(outputDocument.save).toHaveBeenCalled();
  });

  it("does not export when no PDF is loaded", () => {
    render(<App />);

    expect(screen.queryByTestId("export-pdf")).not.toBeInTheDocument();
    expect(screen.queryByTestId("export-download")).not.toBeInTheDocument();
  });
});
