import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { App } from "../src/App.jsx";

afterEach(cleanup);

function openExpense(reference) {
  fireEvent.click(screen.getByRole("button", { name: reference }));
}

function evaluateSelected() {
  fireEvent.click(
    screen.getByRole("button", { name: "Evaluate Selected Expense" }),
  );
}

describe("Expense Policy Audit Engine", () => {
  it("renders seeded expense submissions and policy sections", () => {
    render(<App />);

    expect(screen.getByText("Expense Submissions")).toBeTruthy();
    expect(screen.getByText("Policy Configuration")).toBeTruthy();
    expect(screen.getByText("Exception Rules")).toBeTruthy();
    expect(screen.getByText("Audit Log")).toBeTruthy();

    expect(screen.getByRole("button", { name: "EXP-1042" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "EXP-1043" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "EXP-1044" })).toBeTruthy();
  });

  it("applies a matching active exception to a category limit breach", () => {
    render(<App />);

    evaluateSelected();

    expect(screen.getAllByText("Needs Review").length).toBeGreaterThan(0);
    expect(screen.getByText(/Exception applied:/i)).toBeTruthy();
  });

  it("flags an expense that exceeds its category limit without an exception", () => {
    render(<App />);

    openExpense("EXP-1043");
    evaluateSelected();

    expect(screen.getAllByText("Policy Violation").length).toBeGreaterThan(0);
    expect(screen.getByText("Category Limit Exceeded")).toBeTruthy();
  });

  it("does not allow an exception to bypass a restricted category", () => {
    render(<App />);

    openExpense("EXP-1045");
    evaluateSelected();

    expect(screen.getByText("Restricted Category")).toBeTruthy();
    expect(screen.getAllByText("Policy Violation").length).toBeGreaterThan(0);
  });

  it("flags a missing receipt when the expense meets the receipt threshold", () => {
    render(<App />);

    openExpense("EXP-1044");
    evaluateSelected();

    expect(screen.getByText("Receipt Required")).toBeTruthy();
    expect(screen.getAllByText("Policy Violation").length).toBeGreaterThan(0);
  });

  it("uses updated category limits in subsequent evaluations", () => {
    render(<App />);

    fireEvent.change(
      screen.getByRole("spinbutton", { name: "Category limit for Meals" }),
      { target: { value: "100" } },
    );
    fireEvent.blur(
      screen.getByRole("spinbutton", { name: "Category limit for Meals" }),
    );

    openExpense("EXP-1042");
    evaluateSelected();

    expect(screen.getAllByText("Compliant").length).toBeGreaterThan(0);
  });

  it("creates an exception rule and uses it in evaluation", () => {
    render(<App />);

    fireEvent.change(screen.getByLabelText("Exception category"), {
      target: { value: "Travel" },
    });
    fireEvent.change(screen.getByLabelText("Exception merchant"), {
      target: { value: "CityCab" },
    });
    fireEvent.change(screen.getByLabelText("Exception maximum amount"), {
      target: { value: "700" },
    });
    fireEvent.change(
      screen.getByLabelText("Exception business justification"),
      {
        target: { value: "Approved airport transfer" },
      },
    );

    fireEvent.click(screen.getByRole("button", { name: "Add Exception" }));

    expect(screen.getByText("Approved airport transfer")).toBeTruthy();

    openExpense("EXP-1043");
    evaluateSelected();

    expect(screen.getAllByText("Needs Review").length).toBeGreaterThan(0);
  });

  it("does not apply a deactivated exception", () => {
    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: "Deactivate" }));
    openExpense("EXP-1042");
    evaluateSelected();

    expect(screen.getAllByText("Policy Violation").length).toBeGreaterThan(0);
    expect(screen.getByText("Category Limit Exceeded")).toBeTruthy();
  });

  it("evaluates all submissions and records audit activity", () => {
    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: "Evaluate All" }));

    expect(
      screen.getAllByText(/5 expense submissions evaluated/i).length,
    ).toBeGreaterThan(0);
    expect(screen.getByText("Bulk Evaluation")).toBeTruthy();
    expect(
      screen.getByText(
        /5 expense submissions evaluated using the current policy/i,
      ),
    ).toBeTruthy();
  });

  it("removes an exception rule", () => {
    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: "Remove" }));

    expect(screen.queryByText("Approved client meeting venue")).toBeNull();
    expect(screen.getByText("Exception Removed")).toBeTruthy();
  });

  it("restores the initial demo state", () => {
    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: "Evaluate All" }));
    expect(screen.getByText("Bulk Evaluation")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Reset Demo" }));

    expect(
      screen.getByText("Demo data and policy configuration restored."),
    ).toBeTruthy();
    expect(screen.queryByText("Bulk Evaluation")).toBeNull();
    expect(screen.getByText("Approved client meeting venue")).toBeTruthy();
  });
});
