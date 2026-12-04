import { describe, expect, it } from "vitest";
import { render, screen, within, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App } from "../src/App.jsx";

describe("Rule and Formula Builder", () => {
  it("renders the rule editor, formula builder, and configuration tools", () => {
    render(<App />);

    expect(screen.getByTestId("rule-formula-builder")).toBeInTheDocument();
    expect(screen.getByTestId("condition-tree")).toBeInTheDocument();
    expect(screen.getByTestId("formula-input")).toHaveValue("amount * 0.1");
    expect(screen.getByTestId("sample-amount")).toHaveValue(150);
    expect(screen.getByTestId("export-config")).toBeInTheDocument();
    expect(screen.getByTestId("import-config")).toBeInTheDocument();
  });

  it("evaluates the initial nested-condition rule against sample data", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByTestId("preview-rule"));

    expect(screen.getByTestId("preview-result")).toHaveTextContent(
      "Rule matched",
    );
    expect(screen.getByTestId("preview-result")).toHaveTextContent(
      "Formula result: 15",
    );

    await user.selectOptions(
      screen.getByTestId("sample-customer-type"),
      "individual",
    );
    await user.click(screen.getByTestId("preview-rule"));

    expect(screen.getByTestId("preview-result")).toHaveTextContent(
      "Rule did not match",
    );
  });

  it("adds a condition and a nested group", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByTestId("add-condition"));
    expect(
      screen.getByTestId("condition-field-condition-3"),
    ).toBeInTheDocument();

    await user.click(screen.getByTestId("add-group"));
    expect(screen.getByTestId("condition-group-group-4")).toBeInTheDocument();
    expect(
      screen.getByTestId("condition-field-group-4-condition-1"),
    ).toBeInTheDocument();
  });

  it("restricts operators according to the selected field type", async () => {
    const user = userEvent.setup();
    render(<App />);

    const field = screen.getByTestId("condition-field-condition-1");
    const operator = screen.getByTestId("condition-operator-condition-1");

    await user.selectOptions(field, "active");

    expect(operator).toHaveValue("equals");
    expect(
      within(operator).queryByRole("option", { name: "greater-than" }),
    ).not.toBeInTheDocument();
    expect(
      within(operator).getByRole("option", { name: "not-equals" }),
    ).toBeInTheDocument();
  });

  it("validates empty groups", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByTestId("remove-condition-condition-1"));
    await user.click(screen.getByTestId("remove-condition-condition-2"));
    await user.click(screen.getByTestId("validate-rule"));

    expect(screen.getByTestId("validation-errors")).toHaveTextContent(
      "group must contain at least one condition or group",
    );
  });

  it("evaluates arithmetic formulas with operator precedence and parentheses", async () => {
    const user = userEvent.setup();
    render(<App />);

    const formula = screen.getByTestId("formula-input");

    await user.clear(formula);
    await user.type(formula, "amount * (2 + 3)");

    expect(screen.getByText("Current formula result: 750")).toBeInTheDocument();
  });

  it("reports malformed formulas and blocks preview", async () => {
    const user = userEvent.setup();
    render(<App />);

    const formula = screen.getByTestId("formula-input");

    await user.clear(formula);
    await user.type(formula, "amount +");

    expect(screen.getByTestId("formula-error")).toHaveTextContent(
      "Unexpected end of formula",
    );

    await user.click(screen.getByTestId("preview-rule"));

    expect(screen.queryByTestId("preview-result")).not.toBeInTheDocument();
    expect(screen.getByTestId("validation-errors")).toHaveTextContent(
      "Formula:",
    );
  });

  it("rejects division by zero", async () => {
    const user = userEvent.setup();
    render(<App />);

    const formula = screen.getByTestId("formula-input");

    await user.clear(formula);
    await user.type(formula, "amount / 0");

    expect(screen.getByTestId("formula-error")).toHaveTextContent(
      "Division by zero",
    );
  });

  it("exports the current configuration as JSON", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByTestId("export-config"));

    const exported = JSON.parse(screen.getByTestId("export-json").value);

    expect(exported.name).toBe("Discount eligibility");
    expect(exported.formula).toBe("amount * 0.1");
    expect(exported.root.operator).toBe("AND");
    expect(exported.root.children).toHaveLength(2);
  });

  it("imports a valid configuration and updates the editor", async () => {
    const user = userEvent.setup();
    render(<App />);

    const importedConfig = {
      name: "High value customer",
      formula: "amount * 0.2",
      root: {
        id: "imported-root",
        type: "group",
        operator: "OR",
        children: [
          {
            id: "imported-condition",
            type: "condition",
            field: "amount",
            operator: "greater-than",
            value: "500",
          },
        ],
      },
    };

    fireEvent.change(screen.getByTestId("import-json"), {
      target: { value: JSON.stringify(importedConfig) },
    });
    await user.click(screen.getByTestId("import-config"));

    expect(screen.getByTestId("rule-name")).toHaveValue("High value customer");
    expect(screen.getByTestId("formula-input")).toHaveValue("amount * 0.2");
    expect(screen.getByTestId("root-operator")).toHaveValue("OR");
    expect(
      screen.getByTestId("condition-field-imported-condition"),
    ).toBeInTheDocument();
  });

  it("rejects invalid imported JSON without changing the current configuration", async () => {
    const user = userEvent.setup();
    render(<App />);

    fireEvent.change(screen.getByTestId("import-json"), {
      target: { value: "{invalid json" },
    });
    await user.click(screen.getByTestId("import-config"));

    expect(screen.getByTestId("import-error")).toBeInTheDocument();
    expect(screen.getByTestId("rule-name")).toHaveValue("Discount eligibility");
  });

  it("removes a condition independently", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByTestId("remove-condition-condition-1"));

    expect(
      screen.queryByTestId("condition-field-condition-1"),
    ).not.toBeInTheDocument();
    expect(
      screen.getByTestId("condition-field-condition-2"),
    ).toBeInTheDocument();
  });
});
