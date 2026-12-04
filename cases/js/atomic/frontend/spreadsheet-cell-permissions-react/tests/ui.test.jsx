import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { App } from "../src/App.jsx";

afterEach(cleanup);

function chooseRole(role) {
  fireEvent.change(screen.getByTestId("role-selector"), {
    target: { value: role },
  });
}

function chooseUser(user) {
  fireEvent.change(screen.getByTestId("current-user"), {
    target: { value: user },
  });
}

function editCell(address, value) {
  fireEvent.change(screen.getByTestId(`cell-${address}`), {
    target: { value },
  });
}

describe("Spreadsheet Cell-Level Permissions", () => {
  it("renders the workbook with the default Contributor role", () => {
    render(<App />);

    expect(screen.getByTestId("permission-workbook")).toBeInTheDocument();
    expect(screen.getByTestId("role-selector")).toHaveValue("Contributor");
    expect(screen.getByTestId("current-user")).toHaveValue("Alex");
    expect(screen.getByTestId("cell-E2")).not.toHaveAttribute("readonly");
    expect(screen.getByTestId("cell-E3")).toHaveAttribute("readonly");
  });

  it("allows Admin to edit data cells", () => {
    render(<App />);
    chooseRole("Admin");

    expect(screen.getByTestId("cell-B2")).not.toHaveAttribute("readonly");
    expect(screen.getByTestId("cell-C2")).not.toHaveAttribute("readonly");
    expect(screen.getByTestId("cell-D2")).not.toHaveAttribute("readonly");
    expect(screen.getByTestId("cell-E2")).not.toHaveAttribute("readonly");
  });

  it("keeps IDs read-only for Admin", () => {
    render(<App />);
    chooseRole("Admin");

    expect(screen.getByTestId("cell-A2")).toHaveAttribute("readonly");
    expect(screen.getByTestId("cell-permission-A2")).toHaveTextContent(
      "Read-only",
    );

    fireEvent.focus(screen.getByTestId("cell-A2"));

    expect(screen.getByTestId("permission-explanation")).toHaveTextContent(
      "IDs are immutable",
    );
  });

  it("allows Managers to edit budgets on non-Approved rows", () => {
    render(<App />);
    chooseRole("Manager");

    expect(screen.getByTestId("cell-D2")).not.toHaveAttribute("readonly");
    expect(screen.getByTestId("cell-D3")).not.toHaveAttribute("readonly");
    expect(screen.getByTestId("cell-D5")).not.toHaveAttribute("readonly");
  });

  it("denies Managers access to Approved row budgets", () => {
    render(<App />);
    chooseRole("Manager");

    expect(screen.getByTestId("cell-D4")).toHaveAttribute("readonly");

    fireEvent.focus(screen.getByTestId("cell-D4"));

    expect(screen.getByTestId("permission-explanation")).toHaveTextContent(
      "Approved rows are read-only for Managers",
    );
  });

  it("allows Contributors to edit their own Draft notes", () => {
    render(<App />);

    expect(screen.getByTestId("cell-E2")).not.toHaveAttribute("readonly");
    expect(screen.getByTestId("cell-E4")).toHaveAttribute("readonly");
    expect(screen.getByTestId("cell-E6")).toHaveAttribute("readonly");
  });

  it("updates Contributor permissions when the current user changes", () => {
    render(<App />);

    expect(screen.getByTestId("cell-E2")).not.toHaveAttribute("readonly");

    chooseUser("Jordan");

    expect(screen.getByTestId("cell-E2")).toHaveAttribute("readonly");
    expect(screen.getByTestId("cell-E5")).not.toHaveAttribute("readonly");
  });

  it("keeps all cells read-only for Viewers", () => {
    render(<App />);
    chooseRole("Viewer");

    ["A2", "B2", "C2", "D2", "E2", "E6"].forEach((address) => {
      expect(screen.getByTestId(`cell-${address}`)).toHaveAttribute("readonly");
    });
  });

  it("updates row-based permissions when Status changes", () => {
    render(<App />);

    chooseRole("Admin");
    editCell("C2", "Draft");

    chooseRole("Manager");
    expect(screen.getByTestId("cell-D2")).not.toHaveAttribute("readonly");

    editCell("C2", "Draft");

    expect(screen.getByTestId("cell-D2")).not.toHaveAttribute("readonly");
  });

  it("updates row-based permissions when Owner changes", () => {
    render(<App />);

    chooseRole("Admin");
    editCell("B2", "Jordan");

    chooseRole("Contributor");

    expect(screen.getByTestId("cell-E2")).toHaveAttribute("readonly");

    chooseUser("Jordan");

    expect(screen.getByTestId("cell-E2")).not.toHaveAttribute("readonly");
  });

  it("allows edits to permitted cells and updates the workbook", () => {
    render(<App />);

    editCell("E2", "Updated project notes");

    expect(screen.getByTestId("cell-E2")).toHaveValue("Updated project notes");
  });

  it("does not change read-only cell values", () => {
    render(<App />);

    const cell = screen.getByTestId("cell-E3");

    expect(cell).toHaveAttribute("readonly");
    expect(cell).toHaveValue("Awaiting review");
  });

  it("displays the selected cell permission and explanation", () => {
    render(<App />);

    fireEvent.focus(screen.getByTestId("cell-E2"));

    expect(screen.getByTestId("selected-cell")).toHaveTextContent("E2");
    expect(screen.getByTestId("permission-status")).toHaveTextContent(
      "Editable",
    );
    expect(screen.getByTestId("permission-explanation")).toHaveTextContent(
      "Contributors can edit Notes",
    );
  });

  it("displays the configured permission rules", () => {
    render(<App />);

    const rules = screen.getByTestId("permission-rules");

    expect(rules).toHaveTextContent("Admin");
    expect(rules).toHaveTextContent("Manager");
    expect(rules).toHaveTextContent("Contributor");
    expect(rules).toHaveTextContent("B2:E6");
    expect(rules).toHaveTextContent("D2:D6");
    expect(rules).toHaveTextContent("E2:E6");
    expect(rules).toHaveTextContent("ALLOW");
    expect(rules).toHaveTextContent("DENY");
  });
});
