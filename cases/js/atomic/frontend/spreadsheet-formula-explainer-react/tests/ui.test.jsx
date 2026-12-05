import { describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App } from "../src/App.jsx";

describe("Formula Dependency Explainer", () => {
  it("renders the graph and all initial spreadsheet cells", () => {
    render(<App />);

    expect(
      screen.getByRole("img", { name: "Formula dependency graph" }),
    ).toBeInTheDocument();

    expect(
      screen.getByText("Formula Dependency Explainer"),
    ).toBeInTheDocument();

    for (const cell of ["A2", "B2", "C2", "D2", "E2", "F2"]) {
      expect(
        screen.getAllByRole("button", { name: new RegExp(cell) }).length,
      ).toBeGreaterThan(0);
    }
  });

  it("shows the selected cell formula and its direct dependencies", async () => {
    const user = userEvent.setup();
    render(<App />);

    const cellButtons = screen.getAllByRole("button", {
      name: "C2 · Revenue",
    });

    await user.click(cellButtons[0]);

    expect(screen.getAllByText("=A2*B2").length).toBeGreaterThan(0);
    expect(screen.getByText("Direct dependencies")).toBeInTheDocument();
    expect(
      screen.getAllByRole("button", { name: "A2 · Quantity" }).length,
    ).toBeGreaterThan(0);
    expect(
      screen.getAllByRole("button", { name: "B2 · Unit Price" }).length,
    ).toBeGreaterThan(0);
  });

  it("shows transitive upstream dependencies", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("button", { name: "Show upstream" }));

    expect(
      screen.getByRole("button", { name: "Show upstream" }),
    ).toHaveAttribute("aria-pressed", "true");

    expect(screen.getByText("All upstream cells")).toBeInTheDocument();

    expect(
      screen.getAllByRole("button", { name: "A2 · Quantity" }).length,
    ).toBeGreaterThan(0);
    expect(
      screen.getAllByRole("button", { name: "B2 · Unit Price" }).length,
    ).toBeGreaterThan(0);
    expect(
      screen.getAllByRole("button", { name: "C2 · Revenue" }).length,
    ).toBeGreaterThan(0);
    expect(
      screen.getAllByRole("button", { name: "E2 · Tax" }).length,
    ).toBeGreaterThan(0);
  });

  it("shows transitive downstream dependents for an input cell", async () => {
    const user = userEvent.setup();
    render(<App />);

    const quantityButtons = screen.getAllByRole("button", {
      name: "A2 · Quantity",
    });

    await user.click(quantityButtons[0]);
    await user.click(screen.getByRole("button", { name: "Show downstream" }));

    expect(
      screen.getByRole("button", { name: "Show downstream" }),
    ).toHaveAttribute("aria-pressed", "true");

    expect(screen.getByText("All downstream cells")).toBeInTheDocument();

    for (const cell of ["C2", "E2", "F2"]) {
      expect(
        screen.getAllByRole("button", { name: new RegExp(cell) }).length,
      ).toBeGreaterThan(0);
    }
  });

  it("filters cells by reference or label and selects a search result", async () => {
    const user = userEvent.setup();
    render(<App />);

    const search = screen.getByRole("searchbox", { name: "Search cells" });

    await user.type(search, "Revenue");

    const results = screen.getAllByRole("button", {
      name: "C2 · Revenue",
    });

    await user.click(results[0]);

    expect(screen.getAllByText("=A2*B2").length).toBeGreaterThan(0);
  });

  it("shows an empty state when search has no matches", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(
      screen.getByRole("searchbox", { name: "Search cells" }),
      "NOT_A_CELL",
    );

    expect(screen.getByText("No matching cells found.")).toBeInTheDocument();
  });

  it("returns to the full graph view when Show all is selected", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("button", { name: "Show upstream" }));

    await user.click(screen.getByRole("button", { name: "Show all" }));

    expect(screen.getByRole("button", { name: "Show all" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });
});
