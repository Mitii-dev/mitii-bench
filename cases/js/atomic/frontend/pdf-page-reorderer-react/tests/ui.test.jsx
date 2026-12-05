import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { App } from "../src/App.jsx";

const pdfMocks = vi.hoisted(() => ({
  load: vi.fn(),
  create: vi.fn(),
  degrees: vi.fn((angle) => ({ angle })),
}));

vi.mock("pdf-lib", () => ({
  PDFDocument: {
    load: pdfMocks.load,
    create: pdfMocks.create,
  },
  degrees: pdfMocks.degrees,
}));

let sourceDocument;
let outputDocument;
let copiedPages;

function makePDFFile(name = "sample.pdf", type = "application/pdf") {
  return new File(["mock-pdf-content"], name, { type });
}

const createMockPDF = () => {
  const file = new File(["mock pdf content"], "sample.pdf", {
    type: "application/pdf",
  });

  Object.defineProperty(file, "arrayBuffer", {
    value: vi.fn().mockResolvedValue(new ArrayBuffer(8)),
  });

  return file;
};

const uploadPDF = async (file = createMockPDF()) => {
  fireEvent.change(screen.getByTestId("pdf-file-input"), {
    target: { files: [file] },
  });
};

beforeEach(() => {
  const sourcePages = Array.from({ length: 3 }, (_, index) => ({
    getSize: () => ({
      width: index === 1 ? 400 : 612,
      height: index === 1 ? 300 : 792,
    }),
    getRotation: () => ({ angle: 0 }),
  }));

  sourceDocument = {
    getPages: () => sourcePages,
  };

  copiedPages = [];

  outputDocument = {
    copyPages: vi.fn(async (source, indices) =>
      indices.map((sourceIndex) => {
        const page = {
          sourceIndex,
          setRotation: vi.fn(),
        };

        copiedPages.push(page);
        return page;
      }),
    ),
    addPage: vi.fn(),
    save: vi.fn(async () => new Uint8Array([1, 2, 3])),
  };

  pdfMocks.load.mockResolvedValue(sourceDocument);
  pdfMocks.create.mockResolvedValue(outputDocument);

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

describe("PDF Page Reordering Workspace", () => {
  it("renders the workspace and accepts a PDF", async () => {
    render(<App />);

    expect(screen.getByTestId("pdf-workspace")).toBeInTheDocument();
    expect(screen.getByTestId("pdf-file-input")).toBeInTheDocument();

    uploadPDF();

    expect(await screen.findByText("Page 3")).toBeInTheDocument();
    expect(screen.getByTestId("page-count")).toHaveTextContent("3 pages");
    expect(screen.getAllByTestId("pdf-page")).toHaveLength(3);
  });

  it("rejects a non-PDF file", async () => {
    render(<App />);

    uploadPDF(makePDFFile("notes.txt", "text/plain"));

    expect(await screen.findByTestId("pdf-error")).toHaveTextContent(
      "Please select a valid PDF file.",
    );

    expect(pdfMocks.load).not.toHaveBeenCalled();
  });

  it("shows an error when the PDF cannot be loaded", async () => {
    pdfMocks.load.mockRejectedValueOnce(new Error("Invalid PDF document"));

    render(<App />);
    uploadPDF();

    expect(await screen.findByTestId("pdf-error")).toHaveTextContent(
      "Invalid PDF document",
    );
  });

  it("moves a page and exports the new order", async () => {
    render(<App />);
    uploadPDF();

    await screen.findByText("Page 3");

    fireEvent.click(screen.getByRole("button", { name: "Move page 1 down" }));

    fireEvent.click(screen.getByTestId("export-pdf"));

    await screen.findByTestId("export-download");

    expect(outputDocument.copyPages).toHaveBeenCalledWith(
      sourceDocument,
      [1, 0, 2],
    );
  });

  it("rotates a page independently and applies rotation on export", async () => {
    render(<App />);
    uploadPDF();

    await screen.findByText("Page 3");

    fireEvent.click(
      screen.getByRole("button", { name: "Rotate page 1 right" }),
    );

    fireEvent.click(
      screen.getByRole("button", { name: "Rotate page 1 right" }),
    );

    expect(screen.getByText("Rotation: 180°")).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("export-pdf"));

    await screen.findByTestId("export-download");

    expect(copiedPages[0].setRotation).toHaveBeenCalledWith({
      angle: 180,
    });
  });

  it("duplicates a page immediately after its current position", async () => {
    render(<App />);
    uploadPDF();

    await screen.findByText("Page 3");

    fireEvent.click(screen.getByRole("button", { name: "Duplicate page 2" }));

    expect(screen.getByTestId("page-count")).toHaveTextContent("4 pages");

    fireEvent.click(screen.getByTestId("export-pdf"));

    await screen.findByTestId("export-download");

    expect(outputDocument.copyPages).toHaveBeenCalledWith(
      sourceDocument,
      [0, 1, 1, 2],
    );
  });

  it("removes a page from the exported document", async () => {
    render(<App />);
    uploadPDF();

    await screen.findByText("Page 3");

    fireEvent.click(screen.getByRole("button", { name: "Remove page 2" }));

    expect(screen.getByTestId("page-count")).toHaveTextContent("2 pages");

    fireEvent.click(screen.getByTestId("export-pdf"));

    await screen.findByTestId("export-download");

    expect(outputDocument.copyPages).toHaveBeenCalledWith(
      sourceDocument,
      [0, 2],
    );
  });

  it("does not allow removing the final remaining page", async () => {
    render(<App />);
    uploadPDF();

    await screen.findByText("Page 3");

    fireEvent.click(screen.getByRole("button", { name: "Remove page 1" }));
    fireEvent.click(screen.getByRole("button", { name: "Remove page 1" }));

    expect(screen.getByTestId("page-count")).toHaveTextContent("1 page");
    expect(
      screen.getByRole("button", { name: "Remove page 1" }),
    ).toBeDisabled();
  });

  it("disables moving the first and last pages beyond their boundaries", async () => {
    render(<App />);
    uploadPDF();

    await screen.findByText("Page 3");

    expect(
      screen.getByRole("button", { name: "Move page 1 up" }),
    ).toBeDisabled();

    expect(
      screen.getByRole("button", { name: "Move page 3 down" }),
    ).toBeDisabled();
  });

  it("exports a downloadable PDF", async () => {
    render(<App />);
    uploadPDF();

    await screen.findByText("Page 3");

    fireEvent.click(screen.getByTestId("export-pdf"));

    const download = await screen.findByTestId("export-download");

    expect(download).toHaveAttribute("href", "blob:exported-pdf");
    expect(download).toHaveAttribute("download", "sample-reordered.pdf");
    expect(outputDocument.save).toHaveBeenCalled();
    expect(outputDocument.addPage).toHaveBeenCalledTimes(3);
  });
});
