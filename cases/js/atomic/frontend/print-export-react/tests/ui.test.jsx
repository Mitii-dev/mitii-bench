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

function renderApp() {
  return render(<App />);
}

describe("Print and Export", () => {
  beforeEach(() => {
    Object.defineProperty(window, "print", {
      configurable: true,
      value: vi.fn(),
    });

    Object.defineProperty(URL, "createObjectURL", {
      configurable: true,
      value: vi.fn(() => "blob:test-export"),
    });

    Object.defineProperty(URL, "revokeObjectURL", {
      configurable: true,
      value: vi.fn(),
    });
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("renders the report and its sections", () => {
    renderApp();

    expect(screen.getByTestId("print-export-manager")).toBeTruthy();
    expect(screen.getByTestId("report-content")).toBeTruthy();
    expect(screen.getAllByTestId("report-section")).toHaveLength(3);
    expect(screen.getByText("Operations")).toBeTruthy();
    expect(screen.getByText("Engineering")).toBeTruthy();
    expect(screen.getByText("Customer Support")).toBeTruthy();
  });

  it("calls the browser print function", () => {
    renderApp();

    fireEvent.click(screen.getByTestId("print-button"));

    expect(window.print).toHaveBeenCalledTimes(1);
  });

  it("allows the page-break setting to be changed", () => {
    renderApp();

    const toggle = screen.getByTestId("page-break-toggle");

    expect(toggle.checked).toBe(true);

    fireEvent.click(toggle);

    expect(toggle.checked).toBe(false);
  });

  it("shows an error when an unsupported format is selected", () => {
    renderApp();

    fireEvent.change(screen.getByTestId("export-format"), {
      target: { value: "xlsx" },
    });

    fireEvent.click(screen.getByTestId("export-button"));

    expect(screen.getByRole("alert").textContent).toContain("not supported");
    expect(URL.createObjectURL).not.toHaveBeenCalled();
    expect(screen.queryByTestId("export-progress")).toBeNull();
  });

  it("exports a CSV file and reports completion", async () => {
    renderApp();

    fireEvent.change(screen.getByTestId("export-format"), {
      target: { value: "csv" },
    });

    fireEvent.click(screen.getByTestId("export-button"));

    expect(screen.getByTestId("export-progress")).toBeTruthy();

    await waitFor(
      () => {
        expect(screen.getByTestId("export-status").textContent).toContain(
          "CSV export completed successfully",
        );
      },
      { timeout: 3000 },
    );

    expect(URL.createObjectURL).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId("cancel-export")).toBeNull();
  });

  it("exports a JSON file and reports completion", async () => {
    renderApp();

    fireEvent.change(screen.getByTestId("export-format"), {
      target: { value: "json" },
    });

    fireEvent.click(screen.getByTestId("export-button"));

    await waitFor(
      () => {
        expect(screen.getByTestId("export-status").textContent).toContain(
          "JSON export completed successfully",
        );
      },
      { timeout: 3000 },
    );

    expect(URL.createObjectURL).toHaveBeenCalledTimes(1);
  });

  it("cancels an active export without creating a download", async () => {
    renderApp();

    fireEvent.click(screen.getByTestId("export-button"));

    const cancelButton = await screen.findByTestId("cancel-export");

    fireEvent.click(cancelButton);

    await waitFor(() => {
      expect(screen.getByTestId("export-status").textContent).toContain(
        "Export cancelled",
      );
    });

    expect(URL.createObjectURL).not.toHaveBeenCalled();
    expect(screen.queryByTestId("cancel-export")).toBeNull();
  });

  it("does not start a second export while one is running", async () => {
    renderApp();

    const exportButton = screen.getByTestId("export-button");

    fireEvent.click(exportButton);

    expect(exportButton.disabled).toBe(true);

    await screen.findByTestId("cancel-export");

    expect(URL.createObjectURL).not.toHaveBeenCalled();
  });
});
