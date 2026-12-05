import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { App } from "../src/App.jsx";

afterEach(cleanup);

function editCell(address, value) {
  fireEvent.change(screen.getByTestId(`cell-${address}`), {
    target: { value },
  });
}

describe("Spreadsheet Formula Auditor", () => {
  it("renders the initial workbook and formula summary", () => {
    render(<App />);

    expect(screen.getByTestId("spreadsheet-grid")).toBeInTheDocument();
    expect(screen.getByTestId("formula-auditor")).toBeInTheDocument();
    expect(screen.getByTestId("cell-A1")).toHaveValue("120");
    expect(screen.getByTestId("cell-C1")).toHaveValue("=A1+B1");
    expect(screen.getByTestId("audit-summary")).toHaveTextContent("4");
    expect(
      screen.getByText("No calculation errors detected"),
    ).toBeInTheDocument();
  });

  it("calculates formulas using operator precedence and parentheses", () => {
    render(<App />);

    editCell("E1", "=2+3*4");
    expect(screen.getByTestId("cell-E1").parentElement).toHaveTextContent("14");

    editCell("E2", "=(2+3)*4");
    expect(screen.getByTestId("cell-E2").parentElement).toHaveTextContent("20");
  });

  it("calculates SUM ranges and updates when source cells change", () => {
    render(<App />);

    editCell("E1", "=SUM(A1:B1)");
    expect(screen.getByTestId("cell-E1").parentElement).toHaveTextContent(
      "150",
    );

    editCell("A1", "200");
    expect(screen.getByTestId("cell-E1").parentElement).toHaveTextContent(
      "230",
    );
  });

  it("shows direct dependencies for the selected cell", () => {
    render(<App />);

    fireEvent.focus(screen.getByTestId("cell-C1"));

    const dependencies = screen.getByTestId("dependency-list");

    expect(dependencies).toHaveTextContent("A1");
    expect(dependencies).toHaveTextContent("B1");
    expect(screen.getByTestId("selected-cell")).toHaveTextContent("C1");
    expect(screen.getByTestId("formula-bar")).toHaveValue("=A1+B1");
  });

  it("detects references outside the workbook", () => {
    render(<App />);

    editCell("E1", "=G1+1");

    expect(screen.getByTestId("cell-E1").parentElement).toHaveTextContent(
      "#REF!",
    );
    expect(screen.getByTestId("error-report")).toHaveTextContent("E1");
    expect(screen.getByTestId("error-report")).toHaveTextContent(
      "outside the A1:F6 workbook",
    );
  });

  it("detects indirect circular dependencies and marks every cycle cell", () => {
    render(<App />);

    editCell("A1", "=B1");
    editCell("B1", "=C1");
    editCell("C1", "=A1");

    expect(screen.getByTestId("cell-A1").parentElement).toHaveTextContent(
      "#CYCLE!",
    );
    expect(screen.getByTestId("cell-B1").parentElement).toHaveTextContent(
      "#CYCLE!",
    );
    expect(screen.getByTestId("cell-C1").parentElement).toHaveTextContent(
      "#CYCLE!",
    );
  });

  it("detects division by zero", () => {
    render(<App />);

    editCell("E1", "=A1/0");

    expect(screen.getByTestId("cell-E1").parentElement).toHaveTextContent(
      "#DIV/0!",
    );
    expect(screen.getByTestId("error-report")).toHaveTextContent(
      "attempts to divide by zero",
    );
  });

  it("reports malformed formulas and unsupported functions", () => {
    render(<App />);

    editCell("E1", "=A1+");
    expect(screen.getByTestId("cell-E1").parentElement).toHaveTextContent(
      "#PARSE!",
    );

    editCell("E2", "=AVERAGE(A1:B2)");
    expect(screen.getByTestId("cell-E2").parentElement).toHaveTextContent(
      "#PARSE!",
    );
  });

  it("propagates dependency errors and identifies the source cell", () => {
    render(<App />);

    editCell("E1", "=A1/0");
    editCell("E2", "=E1+10");

    expect(screen.getByTestId("cell-E1").parentElement).toHaveTextContent(
      "#DIV/0!",
    );
    expect(screen.getByTestId("cell-E2").parentElement).toHaveTextContent(
      "#DEPENDENCY!",
    );
    expect(screen.getByTestId("error-report")).toHaveTextContent(
      "E1 contains #DIV/0!",
    );
  });

  it("reports non-numeric literal values", () => {
    render(<App />);

    editCell("E1", "hello");

    expect(screen.getByTestId("cell-E1").parentElement).toHaveTextContent(
      "#VALUE!",
    );
    expect(screen.getByTestId("error-report")).toHaveTextContent("E1");
  });

  it("recalculates formulas after editing a referenced cell", () => {
    render(<App />);

    expect(screen.getByTestId("cell-C1").parentElement).toHaveTextContent(
      "150",
    );
    expect(screen.getByTestId("cell-D1").parentElement).toHaveTextContent(
      "300",
    );

    editCell("B1", "80");

    expect(screen.getByTestId("cell-C1").parentElement).toHaveTextContent(
      "200",
    );
    expect(screen.getByTestId("cell-D1").parentElement).toHaveTextContent(
      "400",
    );
  });
});
