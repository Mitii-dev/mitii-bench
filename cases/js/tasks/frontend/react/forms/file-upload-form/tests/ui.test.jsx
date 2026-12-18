import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App } from "../src/App.jsx";

afterEach(() => cleanup());

const MAX_FILE_SIZE = 1024 * 1024;

const createFile = (name, type, size = 100) =>
  new File([new Uint8Array(size)], name, { type });

const chooseFile = () => screen.getByLabelText("Choose a file");

const uploadButton = () => screen.getByRole("button", { name: "Upload" });

const expectError = async () => {
  await waitFor(() => {
    expect(screen.getByRole("alert").textContent.trim().length).toBeGreaterThan(
      0,
    );
  });
};

const getProgressValue = (element) => {
  if (element.tagName === "PROGRESS") {
    return (element.value / element.max) * 100;
  }

  return Number(element.getAttribute("aria-valuenow"));
};

describe("File upload form", () => {
  it("accepts supported formats and displays the selected file name", async () => {
    const user = userEvent.setup({ applyAccept: false });
    render(<App />);

    const files = [
      createFile("report.pdf", "application/pdf"),
      createFile("image.png", "image/png"),
      createFile("photo.jpg", "image/jpeg"),
      createFile("photo.jpeg", "image/jpeg"),
    ];

    for (const file of files) {
      await user.upload(chooseFile(), file);

      expect(screen.getByText(file.name)).not.toBeNull();
      expect(uploadButton().disabled).toBe(false);
    }
  });

  it("allows a file exactly at the 1 MB limit", async () => {
    const user = userEvent.setup({ applyAccept: false });
    render(<App />);

    const file = createFile("limit.pdf", "application/pdf", MAX_FILE_SIZE);

    await user.upload(chooseFile(), file);

    expect(screen.getByText(file.name)).not.toBeNull();
    expect(uploadButton().disabled).toBe(false);
  });

  it("rejects unsupported file types", async () => {
    const user = userEvent.setup({ applyAccept: false });
    render(<App />);

    const file = createFile("notes.txt", "text/plain");

    await user.upload(chooseFile(), file);

    await expectError();
    expect(uploadButton().disabled).toBe(true);
  });

  it("rejects files larger than 1 MB", async () => {
    const user = userEvent.setup({ applyAccept: false });
    render(<App />);

    const file = createFile("large.pdf", "application/pdf", MAX_FILE_SIZE + 1);

    await user.upload(chooseFile(), file);

    await expectError();
    expect(uploadButton().disabled).toBe(true);
  });

  it("shows advancing upload progress and success feedback", async () => {
    const user = userEvent.setup({ applyAccept: false });
    render(<App />);

    await user.upload(
      chooseFile(),
      createFile("report.pdf", "application/pdf"),
    );

    const intermediateValues = [];

    const observer = new MutationObserver((records) => {
      for (const record of records) {
        if (record.type !== "attributes") continue;

        const previousValue = Number(record.oldValue);
        if (!Number.isFinite(previousValue)) continue;

        let percentage = previousValue;

        if (record.attributeName === "value") {
          const max = Number(record.target.getAttribute("max")) || 1;
          percentage = (previousValue / max) * 100;
        }

        if (percentage > 0 && percentage < 100) {
          intermediateValues.push(percentage);
        }
      }
    });

    observer.observe(document.body, {
      subtree: true,
      attributes: true,
      attributeOldValue: true,
      attributeFilter: ["aria-valuenow", "value"],
    });

    try {
      await user.click(uploadButton());

      const progressbar = await screen.findByRole("progressbar");

      await waitFor(
        () => {
          expect(getProgressValue(progressbar)).toBe(100);
        },
        { timeout: 5000 },
      );

      await waitFor(() => {
        expect(
          screen.getByRole("status").textContent.trim().length,
        ).toBeGreaterThan(0);
      });

      await Promise.resolve();

      expect(intermediateValues.length).toBeGreaterThan(0);
    } finally {
      observer.disconnect();
    }
  });

  it("shows error feedback when the simulated upload fails", async () => {
    const user = userEvent.setup({ applyAccept: false });
    render(<App />);

    await user.upload(
      chooseFile(),
      createFile("upload-error.pdf", "application/pdf"),
    );

    await user.click(uploadButton());

    await expectError();

    expect(screen.getByRole("status").textContent.trim()).toBe("");
  });
});
