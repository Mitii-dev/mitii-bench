import React from "react";
import { describe, expect, it } from "vitest";
import {
  render,
  screen,
  within,
  waitFor,
  fireEvent,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App } from "../src/App.jsx";

function getFileRow(name) {
  const heading = screen.getByText(name, { selector: "strong" });
  return heading.closest("article");
}

function getFileId(row) {
  return row.getAttribute("data-testid").replace("file-row-", "");
}

describe("File Management", () => {
  it("renders the file manager, storage status, and upload queue", () => {
    render(<App />);

    expect(screen.getByTestId("file-manager")).toBeInTheDocument();
    expect(screen.getByTestId("file-input")).toBeInTheDocument();
    expect(screen.getByTestId("upload-queue")).toBeInTheDocument();
    expect(screen.getByTestId("storage-status")).toBeInTheDocument();
    expect(screen.getByTestId("file-list")).toHaveTextContent(
      "No files selected",
    );
  });

  it("adds multiple files to the queue", async () => {
    const user = userEvent.setup();
    render(<App />);

    const first = new File(["report"], "report.txt", {
      type: "text/plain",
      lastModified: 100,
    });
    const second = new File(["notes"], "notes.txt", {
      type: "text/plain",
      lastModified: 200,
    });

    await user.upload(screen.getByTestId("file-input"), [first, second]);

    expect(getFileRow("report.txt")).toBeInTheDocument();
    expect(getFileRow("notes.txt")).toBeInTheDocument();
  });

  it("skips duplicate files", async () => {
    const user = userEvent.setup();
    render(<App />);

    const first = new File(["same content"], "duplicate.txt", {
      type: "text/plain",
      lastModified: 100,
    });
    const duplicate = new File(["same content"], "duplicate.txt", {
      type: "text/plain",
      lastModified: 100,
    });

    await user.upload(screen.getByTestId("file-input"), [first, duplicate]);

    expect(screen.getAllByText("duplicate.txt")).toHaveLength(1);
    expect(screen.getByRole("status")).toHaveTextContent(
      "duplicate file(s) skipped",
    );
  });

  it("uploads a file and updates its progress and status", async () => {
    const user = userEvent.setup();
    render(<App />);

    const file = new File(["file content"], "upload.txt", {
      type: "text/plain",
    });

    await user.upload(screen.getByTestId("file-input"), file);

    const row = getFileRow("upload.txt");
    const id = getFileId(row);

    await user.click(within(row).getByTestId(`upload-file-${id}`));

    await waitFor(
      () => {
        expect(screen.getByTestId(`file-status-${id}`)).toHaveTextContent(
          "completed",
        );
      },
      { timeout: 3000 },
    );

    expect(screen.getByTestId(`file-progress-${id}`)).toHaveStyle({
      width: "100%",
    });
  });

  it("pauses and resumes an upload", async () => {
    const user = userEvent.setup();
    render(<App />);

    const file = new File([new Uint8Array(700000)], "large-file.bin", {
      type: "application/octet-stream",
    });

    await user.upload(screen.getByTestId("file-input"), file);

    const row = getFileRow("large-file.bin");
    const id = getFileId(row);

    await user.click(within(row).getByTestId(`upload-file-${id}`));
    await user.click(within(row).getByTestId(`pause-upload-${id}`));

    await waitFor(() => {
      expect(screen.getByTestId(`file-status-${id}`)).toHaveTextContent(
        "paused",
      );
    });

    const pausedProgress = screen.getByTestId(`file-progress-${id}`).style
      .width;

    await user.click(within(row).getByTestId(`resume-upload-${id}`));

    await waitFor(
      () => {
        expect(screen.getByTestId(`file-status-${id}`)).toHaveTextContent(
          "completed",
        );
      },
      { timeout: 4000 },
    );

    expect(screen.getByTestId(`file-progress-${id}`)).toHaveStyle({
      width: "100%",
    });
    expect(pausedProgress).not.toBe("100%");
  });

  it("cancels an active upload", async () => {
    const user = userEvent.setup();
    render(<App />);

    const file = new File([new Uint8Array(700000)], "cancel-me.bin", {
      type: "application/octet-stream",
    });

    await user.upload(screen.getByTestId("file-input"), file);

    const row = getFileRow("cancel-me.bin");
    const id = getFileId(row);

    await user.click(within(row).getByTestId(`upload-file-${id}`));
    await user.click(within(row).getByTestId(`cancel-upload-${id}`));

    await waitFor(() => {
      expect(screen.getByTestId(`file-status-${id}`)).toHaveTextContent(
        "cancelled",
      );
    });
  });

  it("fails safely when storage becomes unavailable", async () => {
    const user = userEvent.setup();
    render(<App />);

    const file = new File([new Uint8Array(700000)], "storage-test.bin", {
      type: "application/octet-stream",
    });

    await user.upload(screen.getByTestId("file-input"), file);

    const row = getFileRow("storage-test.bin");
    const id = getFileId(row);

    await user.click(within(row).getByTestId(`upload-file-${id}`));
    await user.click(screen.getByTestId("storage-error-toggle"));

    await waitFor(() => {
      expect(screen.getByTestId(`file-status-${id}`)).toHaveTextContent(
        "failed",
      );
    });

    expect(screen.getByTestId(`file-status-${id}`)).not.toHaveTextContent(
      "completed",
    );
  });

  it("allows retrying a failed upload after storage recovers", async () => {
    const user = userEvent.setup();
    render(<App />);

    const file = new File([new Uint8Array(700000)], "retry.bin", {
      type: "application/octet-stream",
    });

    await user.upload(screen.getByTestId("file-input"), file);

    const row = getFileRow("retry.bin");
    const id = getFileId(row);

    await user.click(within(row).getByTestId(`upload-file-${id}`));
    await user.click(screen.getByTestId("storage-error-toggle"));

    await waitFor(() => {
      expect(screen.getByTestId(`file-status-${id}`)).toHaveTextContent(
        "failed",
      );
    });

    await user.click(screen.getByTestId("storage-error-toggle"));
    await user.click(within(row).getByTestId(`retry-upload-${id}`));

    expect(screen.getByTestId(`file-status-${id}`)).toHaveTextContent("queued");

    await user.click(within(row).getByTestId(`upload-file-${id}`));

    await waitFor(
      () => {
        expect(screen.getByTestId(`file-status-${id}`)).toHaveTextContent(
          "completed",
        );
      },
      { timeout: 4000 },
    );
  });

  it("previews an image and supports rotation and scale controls", async () => {
    const user = userEvent.setup();
    render(<App />);

    const image = new File(["image data"], "photo.png", {
      type: "image/png",
    });

    await user.upload(screen.getByTestId("file-input"), image);

    const row = getFileRow("photo.png");
    const id = getFileId(row);

    await user.click(within(row).getByTestId(`preview-file-${id}`));

    expect(screen.getByTestId("file-preview")).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByTestId("preview-image")).toBeInTheDocument();
    });

    await user.click(screen.getByTestId("rotate-image"));
    expect(screen.getByTestId("preview-image")).toHaveStyle({
      transform: "rotate(90deg) scale(1)",
    });

    fireEvent.change(screen.getByTestId("scale-image"), {
      target: { value: "1.5" },
    });

    expect(screen.getByTestId("preview-image")).toHaveStyle({
      transform: "rotate(90deg) scale(1.5)",
    });
  });

  it("rejects files that exceed the storage capacity", async () => {
    const user = userEvent.setup();
    render(<App />);

    const oversized = new File(
      [new Uint8Array(11 * 1024 * 1024)],
      "oversized.bin",
      { type: "application/octet-stream" },
    );

    await user.upload(screen.getByTestId("file-input"), oversized);

    expect(screen.queryByText("oversized.bin")).not.toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent(
      "storage capacity would be exceeded",
    );
  });
});
