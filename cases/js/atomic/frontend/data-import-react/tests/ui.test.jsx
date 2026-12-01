import { describe, expect, it } from "vitest";
import {
  render,
  screen,
  waitFor,
  within,
  fireEvent,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App } from "../src/App.jsx";

const csvFile = new File(
  [
    "name,email,phone,age\n" +
      "Alice,alice@example.com,9876543210,25\n" +
      "Bob,invalid-email,9876543211,30\n" +
      "Charlie,existing@example.com,9876543212,35\n",
  ],
  "customers.csv",
  { type: "text/csv" },
);

async function uploadFile(user) {
  await user.upload(screen.getByLabelText("Upload CSV file"), csvFile, {
    applyAccept: false,
  });

  await waitFor(() => {
    expect(screen.getByText("customers.csv")).toBeInTheDocument();
  });
}

describe("Data Import", () => {
  it("renders the complete import workflow", () => {
    render(<App />);

    expect(screen.getByTestId("data-import")).toBeInTheDocument();
    expect(screen.getByTestId("file-upload")).toBeInTheDocument();
    expect(screen.getByTestId("import-history")).toBeInTheDocument();
  });

  it("uploads CSV and automatically maps matching columns", async () => {
    const user = userEvent.setup();
    render(<App />);

    await uploadFile(user);

    expect(screen.getByTestId("column-mapping")).toBeInTheDocument();
    expect(screen.getByLabelText("Map name")).toHaveValue("name");
    expect(screen.getByLabelText("Map email")).toHaveValue("email");
    expect(screen.getByTestId("import-preview")).toBeInTheDocument();
  });

  it("rejects unsupported file types", async () => {
    render(<App />);

    const invalidFile = new File(['{"name":"John"}'], "customers.json", {
      type: "application/json",
    });

    const fileInput = screen.getByLabelText("Upload CSV file");

    fireEvent.change(fileInput, {
      target: { files: [invalidFile] },
    });

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Please upload a CSV file.",
    );
  });

  it("validates rows and detects existing duplicate emails", async () => {
    const user = userEvent.setup();
    render(<App />);

    await uploadFile(user);

    const preview = screen.getByTestId("import-preview");

    expect(within(preview).getByText("Valid")).toBeInTheDocument();
    expect(within(preview).getByText("Invalid")).toBeInTheDocument();
    expect(within(preview).getByText("Duplicate")).toBeInTheDocument();
  });

  it("runs a dry run without modifying imported records", async () => {
    const user = userEvent.setup();
    render(<App />);

    await uploadFile(user);

    await user.click(screen.getByTestId("dry-run"));

    expect(screen.getByText("Dry run completed")).toBeInTheDocument();
    expect(screen.getByText("Eligible: 1")).toBeInTheDocument();
    expect(screen.getByText("Invalid: 1")).toBeInTheDocument();
    expect(screen.getByText("Duplicates: 1")).toBeInTheDocument();

    expect(screen.getByText("Imported records:")).toHaveTextContent("1");
  });

  it("commits eligible records and creates an import report", async () => {
    const user = userEvent.setup();
    render(<App />);

    await uploadFile(user);

    await user.click(screen.getByTestId("dry-run"));

    await user.click(screen.getByTestId("commit-import"));

    expect(screen.getByText(/Imported records:/)).toHaveTextContent("2");
    expect(
      screen.getByText(/1 records imported successfully/i),
    ).toBeInTheDocument();

    const history = screen.getByTestId("import-history");

    expect(within(history).getByText("Committed")).toBeInTheDocument();

    await user.click(within(history).getByRole("button", { name: "View" }));

    expect(screen.getByTestId("import-report")).toBeInTheDocument();
  });

  it("rolls back the latest committed import", async () => {
    const user = userEvent.setup();
    render(<App />);

    await uploadFile(user);

    await user.click(screen.getByTestId("dry-run"));
    await user.click(screen.getByTestId("commit-import"));

    await user.click(screen.getByTestId("rollback-import"));

    expect(screen.getByText("Imported records:")).toHaveTextContent("1");
    expect(screen.getByText(/was rolled back/i)).toBeInTheDocument();

    expect(
      within(screen.getByTestId("import-history")).getByText("Rolled back"),
    ).toBeInTheDocument();
  });

  it("invalidates dry-run results when transformations change", async () => {
    const user = userEvent.setup();
    render(<App />);

    await uploadFile(user);

    await user.click(screen.getByTestId("dry-run"));

    await user.selectOptions(screen.getByLabelText("Transform name"), "trim");

    expect(screen.getByTestId("commit-import")).toBeDisabled();
  });

  it("allows removing an uploaded file", async () => {
    const user = userEvent.setup();
    render(<App />);

    await uploadFile(user);
    await user.click(screen.getByRole("button", { name: "Remove file" }));

    expect(screen.queryByTestId("column-mapping")).not.toBeInTheDocument();
    expect(screen.queryByText("customers.csv")).not.toBeInTheDocument();
  });
});
