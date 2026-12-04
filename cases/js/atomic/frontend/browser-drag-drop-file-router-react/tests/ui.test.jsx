import { afterEach, describe, expect, it } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { App } from "../src/App.jsx";

function createFile(name, type, size = 100, lastModified = 1700000000000) {
  const file = new File(["x".repeat(size)], name, {
    type,
    lastModified,
  });

  return file;
}

function dropFiles(files) {
  const dropZone = screen.getByTestId("file-drop-zone");

  fireEvent.drop(dropZone, {
    dataTransfer: { files },
  });
}

describe("File Drop Routing Workspace", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders the drop zone and all file routes", () => {
    render(<App />);

    expect(screen.getByTestId("file-drop-zone")).toBeInTheDocument();
    expect(screen.getByTestId("file-input")).toBeInTheDocument();

    for (const route of ["images", "documents", "media", "archives", "other"]) {
      expect(screen.getByTestId(`file-route-${route}`)).toBeInTheDocument();
    }

    expect(screen.getByTestId("rejected-files")).toBeInTheDocument();
  });

  it("routes mixed files into their respective categories", () => {
    render(<App />);

    dropFiles([
      createFile("photo.png", "image/png"),
      createFile("report.pdf", "application/pdf"),
      createFile("song.mp3", "audio/mpeg"),
      createFile("backup.zip", "application/zip"),
      createFile("notes.xyz", "application/octet-stream"),
    ]);

    expect(
      within(screen.getByTestId("file-route-images")).getByText("photo.png"),
    ).toBeInTheDocument();

    expect(
      within(screen.getByTestId("file-route-documents")).getByText(
        "report.pdf",
      ),
    ).toBeInTheDocument();

    expect(
      within(screen.getByTestId("file-route-media")).getByText("song.mp3"),
    ).toBeInTheDocument();

    expect(
      within(screen.getByTestId("file-route-archives")).getByText("backup.zip"),
    ).toBeInTheDocument();

    expect(
      within(screen.getByTestId("file-route-other")).getByText("notes.xyz"),
    ).toBeInTheDocument();
  });

  it("uses file extensions when MIME information is missing", () => {
    render(<App />);

    dropFiles([
      createFile("image.webp", ""),
      createFile("report.docx", ""),
      createFile("movie.mp4", ""),
      createFile("archive.7z", ""),
    ]);

    expect(
      within(screen.getByTestId("file-route-images")).getByText("image.webp"),
    ).toBeInTheDocument();

    expect(
      within(screen.getByTestId("file-route-documents")).getByText(
        "report.docx",
      ),
    ).toBeInTheDocument();

    expect(
      within(screen.getByTestId("file-route-media")).getByText("movie.mp4"),
    ).toBeInTheDocument();

    expect(
      within(screen.getByTestId("file-route-archives")).getByText("archive.7z"),
    ).toBeInTheDocument();
  });

  it("rejects files larger than 5 MB", () => {
    render(<App />);

    dropFiles([
      createFile("large.pdf", "application/pdf", 5 * 1024 * 1024 + 1),
    ]);

    expect(screen.getByTestId("rejected-files")).toHaveTextContent("large.pdf");

    expect(screen.getByTestId("rejected-files")).toHaveTextContent(
      "5 MB size limit",
    );

    expect(
      within(screen.getByTestId("file-route-documents")).queryByText(
        "large.pdf",
      ),
    ).not.toBeInTheDocument();
  });

  it("accepts a file exactly at the 5 MB limit", () => {
    render(<App />);

    dropFiles([createFile("limit.pdf", "application/pdf", 5 * 1024 * 1024)]);

    expect(
      within(screen.getByTestId("file-route-documents")).getByText("limit.pdf"),
    ).toBeInTheDocument();
  });

  it("displays file metadata", () => {
    render(<App />);

    dropFiles([createFile("report.pdf", "application/pdf", 2048)]);

    const route = screen.getByTestId("file-route-documents");

    expect(within(route).getByText("report.pdf")).toBeInTheDocument();
    expect(within(route).getByText("Size: 2.0 KB")).toBeInTheDocument();
    expect(
      within(route).getByText("Type: application/pdf"),
    ).toBeInTheDocument();
    expect(within(route).getByText(/Modified:/)).toBeInTheDocument();
  });

  it("supports adding files through multiple drop operations", () => {
    render(<App />);

    dropFiles([createFile("first.png", "image/png")]);
    dropFiles([createFile("second.png", "image/png")]);

    const route = screen.getByTestId("file-route-images");

    expect(within(route).getByText("first.png")).toBeInTheDocument();
    expect(within(route).getByText("second.png")).toBeInTheDocument();
  });

  it("removes an accepted file from its route", () => {
    render(<App />);

    dropFiles([createFile("photo.png", "image/png")]);

    fireEvent.click(screen.getByRole("button", { name: "Remove photo.png" }));

    expect(
      within(screen.getByTestId("file-route-images")).queryByText("photo.png"),
    ).not.toBeInTheDocument();
  });

  it("clears accepted and rejected files", () => {
    render(<App />);

    dropFiles([
      createFile("photo.png", "image/png"),
      createFile("large.pdf", "application/pdf", 6 * 1024 * 1024),
    ]);

    fireEvent.click(screen.getByTestId("clear-workspace"));

    expect(
      within(screen.getByTestId("file-route-images")).queryByText("photo.png"),
    ).not.toBeInTheDocument();

    expect(screen.getByTestId("rejected-files")).toHaveTextContent(
      "No rejected files.",
    );
  });

  it("prevents the default browser drag behavior", () => {
    render(<App />);

    const dropZone = screen.getByTestId("file-drop-zone");
    const dragEvent = new Event("dragover", {
      bubbles: true,
      cancelable: true,
    });

    dropZone.dispatchEvent(dragEvent);

    expect(dragEvent.defaultPrevented).toBe(true);
  });
});
