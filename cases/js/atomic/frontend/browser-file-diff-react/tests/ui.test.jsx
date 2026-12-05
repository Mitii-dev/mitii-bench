import { afterEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { App } from "../src/App.jsx";

function createFile(name, content, readError = null) {
  const file = new File([content], name, { type: "text/plain" });

  Object.defineProperty(file, "text", {
    configurable: true,
    value: readError
      ? vi.fn().mockRejectedValue(readError)
      : vi.fn().mockResolvedValue(content),
  });

  return file;
}

function selectFiles(original, modified) {
  fireEvent.change(screen.getByTestId("file-a-input"), {
    target: { files: [original] },
  });

  fireEvent.change(screen.getByTestId("file-b-input"), {
    target: { files: [modified] },
  });
}

async function compareFiles() {
  fireEvent.click(screen.getByTestId("compare-files"));

  await waitFor(() => {
    expect(screen.getByTestId("comparison-status").textContent).toContain(
      "Comparison completed.",
    );
  });
}

afterEach(() => {
  cleanup();
});

describe("Local File Comparison Tool", () => {
  it("renders both file inputs and disables comparison initially", () => {
    render(<App />);

    expect(screen.getByTestId("file-a-input")).toBeTruthy();
    expect(screen.getByTestId("file-b-input")).toBeTruthy();
    expect(screen.getByTestId("compare-files").disabled).toBe(true);
  });

  it("compares two files and identifies added and removed lines", async () => {
    render(<App />);

    selectFiles(
      createFile("original.txt", "alpha\nbeta\ngamma"),
      createFile("modified.txt", "alpha\nchanged\ngamma\ndelta"),
    );

    expect(screen.getByTestId("compare-files").disabled).toBe(false);

    await compareFiles();

    const rows = screen.getAllByTestId("diff-line");
    const changes = rows.map((row) => row.getAttribute("data-change"));

    expect(changes).toContain("unchanged");
    expect(changes).toContain("removed");
    expect(changes).toContain("added");

    expect(screen.getByTestId("diff-summary").textContent).toContain(
      "Added: 2",
    );
    expect(screen.getByTestId("diff-summary").textContent).toContain(
      "Removed: 1",
    );
  });

  it("reports identical files without added or removed lines", async () => {
    render(<App />);

    selectFiles(
      createFile("first.txt", "one\ntwo\nthree"),
      createFile("second.txt", "one\ntwo\nthree"),
    );

    await compareFiles();

    expect(screen.getByTestId("diff-summary").textContent).toContain(
      "Added: 0",
    );
    expect(screen.getByTestId("diff-summary").textContent).toContain(
      "Removed: 0",
    );
    expect(screen.getByTestId("diff-output").textContent).toContain("one");
  });

  it("handles empty files", async () => {
    render(<App />);

    selectFiles(createFile("empty-a.txt", ""), createFile("empty-b.txt", ""));

    await compareFiles();

    expect(screen.getByTestId("diff-summary").textContent).toContain(
      "Added: 0",
    );
    expect(screen.getByTestId("diff-summary").textContent).toContain(
      "Removed: 0",
    );
    expect(screen.getByTestId("diff-output").textContent).toContain(
      "identical",
    );
  });

  it("normalizes different line endings during comparison", async () => {
    render(<App />);

    selectFiles(
      createFile("unix.txt", "first\nsecond\nthird"),
      createFile("windows.txt", "first\r\nsecond\r\nthird"),
    );

    await compareFiles();

    expect(screen.getByTestId("diff-summary").textContent).toContain(
      "Added: 0",
    );
    expect(screen.getByTestId("diff-summary").textContent).toContain(
      "Removed: 0",
    );
  });

  it("limits rendered rows while preserving complete summary counts", async () => {
    render(<App />);

    const original = Array.from(
      { length: 1500 },
      (_, index) => `line-${index}`,
    );

    const modified = [...original];
    modified[750] = "updated-line-750";

    selectFiles(
      createFile("large-original.txt", original.join("\n")),
      createFile("large-modified.txt", modified.join("\n")),
    );

    await compareFiles();

    expect(screen.getAllByTestId("diff-line").length).toBe(1000);

    expect(screen.getByTestId("diff-summary").textContent).toContain(
      "Added: 1",
    );
    expect(screen.getByTestId("diff-summary").textContent).toContain(
      "Removed: 1",
    );

    expect(screen.getByText(/Showing the first 1,000 of/)).toBeTruthy();
  });

  it("shows an error when a selected file cannot be read", async () => {
    render(<App />);

    selectFiles(
      createFile("broken.txt", "", new Error("File read failed")),
      createFile("valid.txt", "valid content"),
    );

    fireEvent.click(screen.getByTestId("compare-files"));

    const errorElement = await screen.findByTestId("file-error");

    expect(errorElement.textContent).toContain("File read failed");
  });

  it("clears the previous comparison when a file is replaced", async () => {
    render(<App />);

    selectFiles(
      createFile("first.txt", "old content"),
      createFile("second.txt", "new content"),
    );

    await compareFiles();

    expect(screen.getByTestId("diff-summary")).toBeTruthy();

    fireEvent.change(screen.getByTestId("file-a-input"), {
      target: {
        files: [createFile("replacement.txt", "replacement content")],
      },
    });

    expect(screen.queryByTestId("diff-summary")).toBeNull();
  });
  it("detects lines inserted at the beginning and end", async () => {
    render(<App />);

    selectFiles(
      createFile("original.txt", "alpha\nbeta"),
      createFile("modified.txt", "start\nalpha\nbeta\nend"),
    );

    await compareFiles();

    const summary = screen.getByTestId("diff-summary").textContent;

    expect(summary).toContain("Added: 2");
    expect(summary).toContain("Removed: 0");
  });

  it("detects multiple separated modifications", async () => {
    render(<App />);

    selectFiles(
      createFile("original.txt", "one\ntwo\nthree\nfour\nfive"),
      createFile("modified.txt", "one\nchanged-two\nthree\nchanged-four\nfive"),
    );

    await compareFiles();

    const summary = screen.getByTestId("diff-summary").textContent;

    expect(summary).toContain("Added: 2");
    expect(summary).toContain("Removed: 2");
  });

  it("handles a file containing only one line", async () => {
    render(<App />);

    selectFiles(
      createFile("original.txt", "original"),
      createFile("modified.txt", "modified"),
    );

    await compareFiles();

    const summary = screen.getByTestId("diff-summary").textContent;

    expect(summary).toContain("Added: 1");
    expect(summary).toContain("Removed: 1");
  });

  it("preserves correct original and modified line numbers", async () => {
    render(<App />);

    selectFiles(
      createFile("original.txt", "alpha\nbeta"),
      createFile("modified.txt", "alpha\nnew-line\nbeta"),
    );

    await compareFiles();

    const rows = screen.getAllByTestId("diff-line");

    const addedRow = rows.find(
      (row) => row.getAttribute("data-change") === "added",
    );

    expect(addedRow).toBeTruthy();
    expect(addedRow.children[0].textContent).toBe("—");
    expect(addedRow.children[1].textContent).toBe("2");
  });

  it("handles carriage-return-only line endings", async () => {
    render(<App />);

    selectFiles(
      createFile("original.txt", "alpha\rbeta\rgamma"),
      createFile("modified.txt", "alpha\nbeta\ngamma"),
    );

    await compareFiles();

    const summary = screen.getByTestId("diff-summary").textContent;

    expect(summary).toContain("Added: 0");
    expect(summary).toContain("Removed: 0");
  });

  it("keeps comparison disabled when only one file is selected", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("file-a-input"), {
      target: { files: [createFile("first.txt", "content")] },
    });

    expect(screen.getByTestId("compare-files").disabled).toBe(true);
  });

  it("clears an earlier error when a file selection changes", async () => {
    render(<App />);

    selectFiles(
      createFile("broken.txt", "", new Error("Read failure")),
      createFile("valid.txt", "content"),
    );

    fireEvent.click(screen.getByTestId("compare-files"));

    expect(await screen.findByTestId("file-error")).toBeTruthy();

    fireEvent.change(screen.getByTestId("file-a-input"), {
      target: { files: [createFile("replacement.txt", "fixed content")] },
    });

    expect(screen.queryByTestId("file-error")).toBeNull();
  });
});
