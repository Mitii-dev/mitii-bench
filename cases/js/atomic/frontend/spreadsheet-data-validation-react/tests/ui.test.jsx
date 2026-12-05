import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App } from "../src/App.jsx";

describe("Spreadsheet Data Validation Rules", () => {
  it("renders the spreadsheet and selects individual cells", async () => {
    const user = userEvent.setup();

    render(<App />);

    expect(
      screen.getByRole("table", { name: "Spreadsheet data" }),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("button", { name: "B2 Category: Hardware" }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "C3 Quantity: 12" }));

    expect(screen.getByText(/Selected cell:/)).toHaveTextContent("C3");
    expect(screen.getByLabelText("Cell value")).toHaveValue("12");
  });

  it("configures dropdown validation and updates a cell", async () => {
    const user = userEvent.setup();

    render(<App />);

    await user.click(
      screen.getByRole("button", { name: "B2 Category: Hardware" }),
    );

    await user.selectOptions(
      screen.getByLabelText("Validation type"),
      "dropdown",
    );

    await user.clear(screen.getByLabelText("Allowed options"));
    await user.type(
      screen.getByLabelText("Allowed options"),
      "Hardware, Software, Services",
    );

    await user.clear(screen.getByLabelText("Error message"));
    await user.type(
      screen.getByLabelText("Error message"),
      "Choose an allowed category.",
    );

    await user.click(screen.getByRole("button", { name: "Apply validation" }));

    const valueEditor = screen.getByLabelText("Cell value");

    expect(valueEditor.tagName).toBe("SELECT");
    expect(valueEditor).toHaveDisplayValue("Hardware");

    await user.selectOptions(valueEditor, "Software");
    await user.click(screen.getByRole("button", { name: "Update cell" }));

    expect(
      screen.getByRole("button", { name: "B2 Category: Software" }),
    ).toBeInTheDocument();
  });

  it("rejects numeric values outside the configured range", async () => {
    const user = userEvent.setup();

    render(<App />);

    await user.click(screen.getByRole("button", { name: "C2 Quantity: 5" }));

    await user.selectOptions(
      screen.getByLabelText("Validation type"),
      "number",
    );

    await user.clear(screen.getByLabelText("Minimum value"));
    await user.type(screen.getByLabelText("Minimum value"), "1");

    await user.clear(screen.getByLabelText("Maximum value"));
    await user.type(screen.getByLabelText("Maximum value"), "10");

    await user.clear(screen.getByLabelText("Error message"));
    await user.type(
      screen.getByLabelText("Error message"),
      "Quantity must be between 1 and 10.",
    );

    await user.click(screen.getByRole("button", { name: "Apply validation" }));

    const valueEditor = screen.getByLabelText("Cell value");

    await user.clear(valueEditor);
    await user.type(valueEditor, "15");

    await user.click(screen.getByRole("button", { name: "Update cell" }));

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Quantity must be between 1 and 10.",
    );

    expect(
      screen.getByRole("button", { name: "C2 Quantity: 5" }),
    ).toBeInTheDocument();

    await user.clear(valueEditor);
    await user.type(valueEditor, "8");

    await user.click(screen.getByRole("button", { name: "Update cell" }));

    expect(
      screen.getByRole("button", { name: "C2 Quantity: 8" }),
    ).toBeInTheDocument();
  });

  it("rejects dates outside the configured date range", async () => {
    const user = userEvent.setup();

    render(<App />);

    await user.click(
      screen.getByRole("button", { name: "D2 Due Date: 2026-02-15" }),
    );

    await user.selectOptions(screen.getByLabelText("Validation type"), "date");

    await user.clear(screen.getByLabelText("Minimum date"));
    await user.type(screen.getByLabelText("Minimum date"), "2026-03-01");

    await user.clear(screen.getByLabelText("Maximum date"));
    await user.type(screen.getByLabelText("Maximum date"), "2026-03-31");

    await user.clear(screen.getByLabelText("Error message"));
    await user.type(
      screen.getByLabelText("Error message"),
      "Date must be within March 2026.",
    );

    await user.click(screen.getByRole("button", { name: "Apply validation" }));

    const valueEditor = screen.getByLabelText("Cell value");

    await user.clear(valueEditor);
    await user.type(valueEditor, "2026-02-28");

    await user.click(screen.getByRole("button", { name: "Update cell" }));

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Date must be within March 2026.",
    );

    expect(
      screen.getByRole("button", { name: "D2 Due Date: 2026-02-15" }),
    ).toBeInTheDocument();

    await user.clear(valueEditor);
    await user.type(valueEditor, "2026-03-15");

    await user.click(screen.getByRole("button", { name: "Update cell" }));

    expect(
      screen.getByRole("button", { name: "D2 Due Date: 2026-03-15" }),
    ).toBeInTheDocument();
  });

  it("keeps validation rules independent between cells", async () => {
    const user = userEvent.setup();

    render(<App />);

    await user.click(
      screen.getByRole("button", { name: "B2 Category: Hardware" }),
    );

    await user.clear(screen.getByLabelText("Allowed options"));
    await user.type(
      screen.getByLabelText("Allowed options"),
      "Hardware, Software",
    );

    await user.click(screen.getByRole("button", { name: "Apply validation" }));

    await user.click(
      screen.getByRole("button", { name: "B3 Category: Software" }),
    );

    expect(screen.getByLabelText("Cell value").tagName).toBe("INPUT");

    expect(
      screen.getByRole("button", { name: "B3 Category: Software" }),
    ).toBeInTheDocument();
  });

  it("removes a cell validation rule", async () => {
    const user = userEvent.setup();

    render(<App />);

    await user.click(
      screen.getByRole("button", { name: "B2 Category: Hardware" }),
    );

    await user.click(screen.getByRole("button", { name: "Apply validation" }));

    expect(screen.getByLabelText("Cell value").tagName).toBe("SELECT");

    await user.click(screen.getByRole("button", { name: "Clear validation" }));

    expect(screen.getByLabelText("Cell value").tagName).toBe("INPUT");
    expect(screen.getByRole("status")).toHaveTextContent(
      "Validation removed from B2.",
    );
  });
});
