import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as XLSX from "xlsx";
import { App } from "../src/App.jsx";

let downloadedBlob;
let downloadedFilename;

const readBlobAsText = (blob) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);

    reader.readAsText(blob);
  });

const readBlobAsArrayBuffer = (blob) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);

    reader.readAsArrayBuffer(blob);
  });

beforeEach(() => {
  downloadedBlob = null;
  downloadedFilename = "";

  vi.stubGlobal("URL", {
    createObjectURL: vi.fn((blob) => {
      downloadedBlob = blob;
      return "blob:test-export";
    }),
    revokeObjectURL: vi.fn(),
  });

  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(
    function () {
      downloadedFilename = this.download;
    },
  );
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("Spreadsheet Export Pipeline", () => {
  it("renders 5000 records while limiting the visible preview", () => {
    render(<App />);

    expect(screen.getByTestId("spreadsheet-exporter")).toBeInTheDocument();
    expect(screen.getByTestId("filtered-row-count")).toHaveTextContent("5000");
    expect(
      screen.getByTestId("spreadsheet-preview").querySelectorAll("tbody tr"),
    ).toHaveLength(50);
  });

  it("filters records by category and search term", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.selectOptions(screen.getByTestId("category-filter"), "Software");

    expect(screen.getByTestId("filtered-row-count")).toHaveTextContent("1250");

    await user.type(screen.getByTestId("search-input"), "ORD-00002");

    expect(screen.getByTestId("filtered-row-count")).toHaveTextContent("1");
    expect(screen.getByText("ORD-00002")).toBeInTheDocument();
  });

  it("exports filtered CSV using the selected formats", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.selectOptions(screen.getByTestId("category-filter"), "Software");
    await user.selectOptions(screen.getByTestId("currency-format"), "EUR");
    await user.selectOptions(screen.getByTestId("date-format"), "localized");
    await user.click(screen.getByTestId("csv-export"));

    await waitFor(() => {
      expect(downloadedBlob).not.toBeNull();
      expect(downloadedFilename).toBe("spreadsheet-export.csv");
      expect(screen.getByTestId("export-status")).toHaveTextContent(
        "CSV export complete: 1250 rows exported.",
      );
    });

    const csv = (await readBlobAsText(downloadedBlob)).replace(/^\uFEFF/, "");
    const lines = csv.split("\r\n");

    expect(lines).toHaveLength(1251);
    expect(lines[0]).toBe("ID,Name,Category,Amount,Quantity,Active,Created At");
    expect(lines[1]).toContain("Software");
    expect(lines[1]).toContain("€");
  });

  it("exports all records to XLSX while preserving cell types", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByTestId("xlsx-export"));

    await waitFor(() => {
      expect(downloadedBlob).not.toBeNull();
      expect(downloadedFilename).toBe("spreadsheet-export.xlsx");
      expect(screen.getByTestId("export-status")).toHaveTextContent(
        "XLSX export complete: 5000 rows exported.",
      );
    });

    const buffer = await readBlobAsArrayBuffer(downloadedBlob);
    const workbook = XLSX.read(buffer, {
      type: "array",
      cellDates: true,
      cellNF: true,
    });
    const sheet = workbook.Sheets.Export;

    expect(XLSX.utils.decode_range(sheet["!ref"]).e.r).toBe(5000);
    expect(sheet.A2.v).toBe("ORD-00001");
    expect(typeof sheet.D2.v).toBe("number");
    expect(typeof sheet.E2.v).toBe("number");
    expect(typeof sheet.F2.v).toBe("boolean");
    expect(sheet.G2.v instanceof Date).toBe(true);
    expect(sheet.D2.z).toContain("$");
    expect(sheet.G2.z).toBe("yyyy-mm-dd");
  });

  it("disables exports when no records match the filters", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByTestId("search-input"), "no-such-record");

    expect(screen.getByTestId("filtered-row-count")).toHaveTextContent("0");
    expect(screen.getByTestId("csv-export")).toBeDisabled();
    expect(screen.getByTestId("xlsx-export")).toBeDisabled();
  });
});
