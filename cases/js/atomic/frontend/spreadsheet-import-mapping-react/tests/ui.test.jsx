import React from "react";
import { afterEach, describe, expect, it } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import * as XLSX from "xlsx";
import { App } from "../src/App.jsx";

afterEach(cleanup);

const csvContent = [
  "id,name,email,joined,spend",
  "101,Alice,ALICE@example.com,2024-01-01,120.50",
  "102,Bob,invalid-email,not-a-date,-5",
  "bad-id,Charlie,charlie@example.com,,0",
].join("\n");

function createCsvFile(content = csvContent) {
  const file = new File([content], "customers.csv", {
    type: "text/csv",
  });

  file.text = async () => content;

  return file;
}

function createXlsxFile() {
  const workbook = XLSX.utils.book_new();
  const worksheet = XLSX.utils.aoa_to_sheet([
    ["customer_id", "full_name", "email", "signup_date", "monthly_spend"],
    [201, "Dana", "DANA@example.com", "2024-03-10", 250],
    [202, "Evan", "evan@example.com", "2024-03-11", 300],
  ]);

  XLSX.utils.book_append_sheet(workbook, worksheet, "Customers");

  const buffer = XLSX.write(workbook, {
    type: "array",
    bookType: "xlsx",
  });

  const file = new File([buffer], "customers.xlsx", {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });

  file.arrayBuffer = async () => buffer;

  return file;
}

async function uploadFile(file) {
  render(<App />);

  fireEvent.change(screen.getByTestId("file-input"), {
    target: { files: [file] },
  });

  await waitFor(() => {
    expect(screen.getByTestId("file-name")).toBeInTheDocument();
  });
}

describe("Spreadsheet Import Mapper", () => {
  it("renders the upload interface", () => {
    render(<App />);

    expect(screen.getByTestId("spreadsheet-import-mapper")).toBeInTheDocument();

    expect(screen.getByTestId("file-input")).toBeInTheDocument();
  });

  it("uploads and parses CSV files", async () => {
    await uploadFile(createCsvFile());

    expect(screen.getByTestId("file-name")).toHaveTextContent("customers.csv");

    expect(screen.getByTestId("source-columns")).toHaveTextContent("id");
    expect(screen.getByTestId("source-columns")).toHaveTextContent("email");
    expect(screen.getByTestId("mapping-panel")).toBeInTheDocument();
  });

  it("uploads and parses XLSX workbooks", async () => {
    await uploadFile(createXlsxFile());

    expect(screen.getByTestId("file-name")).toHaveTextContent("customers.xlsx");

    expect(screen.getByTestId("preview-table")).toHaveTextContent("Dana");
    expect(screen.getByTestId("preview-table")).toHaveTextContent("Evan");
  });

  it("automatically maps matching source headers", async () => {
    await uploadFile(createCsvFile());

    expect(screen.getByTestId("mapping-select-customer_id")).toHaveValue("id");

    expect(screen.getByTestId("mapping-select-full_name")).toHaveValue("name");

    expect(screen.getByTestId("mapping-select-email")).toHaveValue("email");
  });

  it("allows manual mapping of optional fields", async () => {
    await uploadFile(createCsvFile());

    fireEvent.change(screen.getByTestId("mapping-select-signup_date"), {
      target: { value: "joined" },
    });

    fireEvent.change(screen.getByTestId("mapping-select-monthly_spend"), {
      target: { value: "spend" },
    });

    expect(screen.getByTestId("mapping-select-signup_date")).toHaveValue(
      "joined",
    );

    expect(screen.getByTestId("mapping-select-monthly_spend")).toHaveValue(
      "spend",
    );
  });

  it("normalizes email addresses and numeric values", async () => {
    await uploadFile(createCsvFile());

    fireEvent.change(screen.getByTestId("mapping-select-signup_date"), {
      target: { value: "joined" },
    });

    fireEvent.change(screen.getByTestId("mapping-select-monthly_spend"), {
      target: { value: "spend" },
    });

    const table = screen.getByTestId("preview-table");

    expect(table).toHaveTextContent("alice@example.com");
    expect(table).toHaveTextContent("2024-01-01");
    expect(table).toHaveTextContent("120.5");
  });

  it("reports invalid rows with their source row numbers", async () => {
    await uploadFile(createCsvFile());

    fireEvent.change(screen.getByTestId("mapping-select-signup_date"), {
      target: { value: "joined" },
    });

    fireEvent.change(screen.getByTestId("mapping-select-monthly_spend"), {
      target: { value: "spend" },
    });

    expect(screen.getByTestId("invalid-rows")).toHaveTextContent(
      "Source row 3",
    );
    expect(screen.getByTestId("invalid-rows")).toHaveTextContent(
      "Email must be a valid email address.",
    );
    expect(screen.getByTestId("invalid-rows")).toHaveTextContent(
      "Monthly Spend must be a non-negative number.",
    );
  });

  it("updates validation when a required mapping is removed", async () => {
    await uploadFile(createCsvFile());

    fireEvent.change(screen.getByTestId("mapping-select-customer_id"), {
      target: { value: "" },
    });

    expect(screen.getByTestId("valid-row-count")).toHaveTextContent("0");
    expect(screen.getByTestId("invalid-row-count")).toHaveTextContent("3");
    expect(screen.getByTestId("invalid-rows")).toHaveTextContent(
      "Customer ID: required column is not mapped.",
    );
  });

  it("prevents one source column from being mapped more than once", async () => {
    await uploadFile(createCsvFile());

    fireEvent.change(screen.getByTestId("mapping-select-full_name"), {
      target: { value: "id" },
    });

    expect(screen.getByTestId("mapping-select-customer_id")).toHaveValue("");

    expect(screen.getByTestId("mapping-select-full_name")).toHaveValue("id");
  });

  it("imports only valid transformed records", async () => {
    await uploadFile(createCsvFile());

    fireEvent.change(screen.getByTestId("mapping-select-signup_date"), {
      target: { value: "joined" },
    });

    fireEvent.change(screen.getByTestId("mapping-select-monthly_spend"), {
      target: { value: "spend" },
    });

    expect(screen.getByTestId("valid-row-count")).toHaveTextContent("1");

    fireEvent.click(screen.getByTestId("import-button"));

    expect(screen.getByTestId("import-summary")).toHaveTextContent(
      "Successfully imported 1 records.",
    );
  });

  it("disables import when there are no valid rows", async () => {
    await uploadFile(createCsvFile());

    fireEvent.change(screen.getByTestId("mapping-select-customer_id"), {
      target: { value: "" },
    });

    expect(screen.getByTestId("import-button")).toBeDisabled();
  });

  it("reports unsupported file types", async () => {
    render(<App />);

    const file = new File(["content"], "customers.txt", {
      type: "text/plain",
    });

    fireEvent.change(screen.getByTestId("file-input"), {
      target: { files: [file] },
    });

    expect(await screen.findByTestId("upload-error")).toHaveTextContent(
      "Unsupported file type",
    );
  });

  it("resets the previous import result after another upload", async () => {
    await uploadFile(createCsvFile());

    fireEvent.change(screen.getByTestId("mapping-select-signup_date"), {
      target: { value: "joined" },
    });

    fireEvent.change(screen.getByTestId("mapping-select-monthly_spend"), {
      target: { value: "spend" },
    });

    fireEvent.click(screen.getByTestId("import-button"));

    expect(screen.getByTestId("import-summary")).toBeInTheDocument();

    fireEvent.change(screen.getByTestId("file-input"), {
      target: { files: [createXlsxFile()] },
    });

    await waitFor(() => {
      expect(screen.queryByTestId("import-summary")).not.toBeInTheDocument();
      expect(screen.getByTestId("file-name")).toHaveTextContent(
        "customers.xlsx",
      );
    });
  });
});
