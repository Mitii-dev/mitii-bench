import React from "react";
import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, within, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App } from "../src/App.jsx";

describe("Spreadsheet Conditional Formatting", () => {
  beforeEach(() => {
    render(<App />);
  });

  async function createValueRule(
    user,
    {
      name,
      target = "total",
      operator = "gt",
      value = "200",
      background = "#FEF3C7",
    },
  ) {
    await user.type(screen.getByTestId("rule-name"), name);

    await user.selectOptions(screen.getByTestId("target-column"), target);
    await user.selectOptions(screen.getByTestId("condition-type"), "value");
    await user.selectOptions(
      screen.getByTestId("comparison-operator"),
      operator,
    );

    const comparisonInput = screen.getByTestId("comparison-value");
    await user.clear(comparisonInput);
    await user.type(comparisonInput, value);

    fireEvent.change(screen.getByTestId("background-color"), {
      target: { value: background },
    });

    await user.click(screen.getByTestId("add-rule"));
  }

  it("renders the spreadsheet and rule editor", () => {
    expect(screen.getByTestId("spreadsheet-grid")).toBeInTheDocument();
    expect(screen.getAllByTestId("spreadsheet-row")).toHaveLength(6);
    expect(screen.getByTestId("rule-editor")).toBeInTheDocument();
    expect(screen.getByTestId("rule-list")).toBeInTheDocument();
    expect(screen.getByTestId("live-preview")).toBeChecked();
  });

  it("creates a cell-value rule and applies formatting to matching cells", async () => {
    const user = userEvent.setup();

    await createValueRule(user, {
      name: "High totals",
      value: "200",
      background: "#FECACA",
    });

    expect(screen.getByTestId("formatting-rule")).toHaveTextContent(
      "High totals",
    );

    const matchingCells = screen
      .getAllByTestId("spreadsheet-cell")
      .filter((cell) => cell.dataset.column === "total");

    expect(matchingCells[0]).toHaveStyle({ backgroundColor: "#FECACA" });
    expect(matchingCells[1]).not.toHaveStyle({ backgroundColor: "#FECACA" });
    expect(matchingCells[2]).toHaveStyle({ backgroundColor: "#FECACA" });
  });

  it("uses the first matching rule as the formatting precedence winner", async () => {
    const user = userEvent.setup();

    await createValueRule(user, {
      name: "First priority",
      value: "100",
      background: "#FEF3C7",
    });

    await createValueRule(user, {
      name: "Second priority",
      value: "250",
      background: "#FECACA",
    });

    const totalCells = screen
      .getAllByTestId("spreadsheet-cell")
      .filter((cell) => cell.dataset.column === "total");

    // East has a total of 300 and matches both rules.
    // The first rule must win until rule order changes.
    expect(totalCells[2]).toHaveStyle({ backgroundColor: "#FEF3C7" });

    await user.click(screen.getAllByTestId("move-rule-up")[1]);

    expect(totalCells[2]).toHaveStyle({ backgroundColor: "#FECACA" });
  });

  it("evaluates spreadsheet formula conditions using relative row references", async () => {
    const user = userEvent.setup();

    await user.type(screen.getByTestId("rule-name"), "Q1 exceeds Q2");
    await user.selectOptions(screen.getByTestId("target-column"), "total");
    await user.selectOptions(screen.getByTestId("condition-type"), "formula");

    const formulaInput = screen.getByTestId("formula-input");
    await user.clear(formulaInput);
    await user.type(formulaInput, "=C2>D2");

    fireEvent.change(screen.getByTestId("background-color"), {
      target: { value: "#BFDBFE" },
    });

    await user.click(screen.getByTestId("add-rule"));

    const totalCells = screen
      .getAllByTestId("spreadsheet-cell")
      .filter((cell) => cell.dataset.column === "total");

    // North: 120 > 90
    expect(totalCells[0]).toHaveStyle({ backgroundColor: "#BFDBFE" });

    // South: 75 is not greater than 110
    expect(totalCells[1]).not.toHaveStyle({ backgroundColor: "#BFDBFE" });

    // East: 160 > 140
    expect(totalCells[2]).toHaveStyle({ backgroundColor: "#BFDBFE" });
  });

  it("rejects an unsupported formula", async () => {
    const user = userEvent.setup();

    await user.type(screen.getByTestId("rule-name"), "Invalid formula");
    await user.selectOptions(screen.getByTestId("condition-type"), "formula");

    const formulaInput = screen.getByTestId("formula-input");
    await user.clear(formulaInput);
    await user.type(formulaInput, "=SUM(C2:D2)");

    await user.click(screen.getByTestId("add-rule"));

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Enter a valid comparison formula",
    );
    expect(screen.queryByTestId("formatting-rule")).not.toBeInTheDocument();
  });

  it("allows rules to be disabled and deleted", async () => {
    const user = userEvent.setup();

    await createValueRule(user, {
      name: "Disable me",
      value: "200",
      background: "#FECACA",
    });

    const totalCells = screen
      .getAllByTestId("spreadsheet-cell")
      .filter((cell) => cell.dataset.column === "total");

    expect(totalCells[0]).toHaveStyle({ backgroundColor: "#FECACA" });

    await user.click(screen.getByTestId("rule-enabled"));

    expect(totalCells[0]).not.toHaveStyle({ backgroundColor: "#FECACA" });

    await user.click(screen.getByRole("button", { name: "Delete Disable me" }));

    expect(screen.queryByTestId("formatting-rule")).not.toBeInTheDocument();
  });

  it("keeps the previous formatting while live preview is disabled", async () => {
    const user = userEvent.setup();

    await createValueRule(user, {
      name: "Existing rule",
      value: "200",
      background: "#FEF3C7",
    });

    const totalCells = screen
      .getAllByTestId("spreadsheet-cell")
      .filter((cell) => cell.dataset.column === "total");

    expect(totalCells[0]).toHaveStyle({ backgroundColor: "#FEF3C7" });

    await user.click(screen.getByTestId("live-preview"));

    await createValueRule(user, {
      name: "New rule",
      value: "100",
      background: "#BFDBFE",
    });

    // The newly added rule must not affect the displayed preview yet.
    expect(totalCells[0]).toHaveStyle({ backgroundColor: "#FEF3C7" });

    await user.click(screen.getByTestId("live-preview"));

    // Re-enabling preview applies the current rule configuration.
    expect(totalCells[0]).toHaveStyle({ backgroundColor: "#FEF3C7" });
  });
});
