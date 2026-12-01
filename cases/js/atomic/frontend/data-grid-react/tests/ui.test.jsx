import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App } from "../src/App.jsx";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("Data Grid", () => {
  it("renders the grid and its initial records", () => {
    render(<App />);

    expect(screen.getByTestId("data-grid")).toBeInTheDocument();
    expect(
      screen.getByRole("grid", { name: /employee data grid/i }),
    ).toBeInTheDocument();
    expect(screen.getAllByTestId("grid-row").length).toBeGreaterThan(0);
    expect(screen.getByText("Employee 001")).toBeInTheDocument();
  });

  it("filters rows by search text and status", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByTestId("grid-search"), "Employee 001");

    expect(screen.getByText("Employee 001")).toBeInTheDocument();
    expect(screen.queryByText("Employee 002")).not.toBeInTheDocument();

    await user.clear(screen.getByTestId("grid-search"));
    await user.selectOptions(screen.getByTestId("status-filter"), "Pending");

    expect(screen.getAllByTestId("grid-row").length).toBeGreaterThan(0);
    expect(screen.queryByText("Employee 001")).not.toBeInTheDocument();
  });

  it("sorts rows when a column header is clicked", async () => {
    const user = userEvent.setup();
    render(<App />);

    const nameHeader = screen.getByRole("columnheader", { name: /name/i });

    await user.click(nameHeader);
    expect(nameHeader).toHaveTextContent("↑");

    await user.click(nameHeader);
    expect(nameHeader).toHaveTextContent("↓");
  });

  it("groups filtered rows by department", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.selectOptions(screen.getByTestId("group-by"), "department");

    expect(screen.getByText(/Engineering \(\d+\)/)).toBeInTheDocument();

    const viewport = screen.getByTestId("grid-viewport");

    fireEvent.scroll(viewport, {
      target: { scrollTop: 31 * 38 },
    });

    expect(screen.getByText(/Sales \(\d+\)/)).toBeInTheDocument();
  });

  it("allows columns to be hidden and prevents hiding every column", async () => {
    const user = userEvent.setup();
    render(<App />);

    const visibility = screen.getByTestId("column-visibility");
    const toggles = within(visibility).getAllByTestId("column-toggle");

    await user.click(toggles[0]);
    expect(
      screen.queryByRole("columnheader", { name: /^ID/ }),
    ).not.toBeInTheDocument();

    const remainingToggles = within(visibility).getAllByTestId("column-toggle");
    for (let index = 1; index < remainingToggles.length; index += 1) {
      if (remainingToggles[index].checked) {
        await user.click(remainingToggles[index]);
      }
    }

    expect(
      within(visibility)
        .getAllByTestId("column-toggle")
        .some((toggle) => toggle.checked),
    ).toBe(true);
  });

  it("supports pinning and resizing columns", async () => {
    const user = userEvent.setup();
    render(<App />);

    const visibility = screen.getByTestId("column-visibility");
    const pinControls = within(visibility).getAllByTestId("pin-column");
    await user.click(pinControls[1]);
    expect(pinControls[1]).toBeChecked();

    const resize = within(visibility).getByRole("slider", {
      name: "Resize Name",
    });
    fireEvent.change(resize, { target: { value: "240" } });
    expect(resize).toHaveValue("240");
  });

  it("renders a virtualized subset of the dataset and updates on scroll", () => {
    render(<App />);

    const viewport = screen.getByTestId("grid-viewport");
    const initialRows = screen.getAllByTestId("grid-row");

    expect(initialRows.length).toBeLessThan(30);

    fireEvent.scroll(viewport, { target: { scrollTop: 1800 } });

    expect(screen.getAllByTestId("grid-row").length).toBeLessThan(30);
    expect(screen.getByText("Employee 050")).toBeInTheDocument();
  });

  it("edits a cell and commits the change", async () => {
    const user = userEvent.setup();
    render(<App />);

    const nameCell = screen.getByRole("gridcell", {
      name: "Name, Employee 001",
    });

    await user.dblClick(nameCell);

    const editor = screen.getByTestId("cell-editor");
    await user.clear(editor);
    await user.type(editor, "Updated Employee");
    await user.click(screen.getByRole("button", { name: "Save edit" }));

    expect(screen.getByText("Updated Employee")).toBeInTheDocument();
  });

  it("rejects an invalid numeric score", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.dblClick(screen.getByRole("gridcell", { name: "Score, 50" }));

    const editor = screen.getByTestId("cell-editor");
    await user.clear(editor);
    await user.type(editor, "150");
    await user.click(screen.getByRole("button", { name: "Save edit" }));

    expect(screen.getByTestId("cell-error")).toHaveTextContent(
      /between 0 and 100/i,
    );
  });

  it("supports arrow-key navigation and Enter to edit", async () => {
    const user = userEvent.setup();
    render(<App />);

    const viewport = screen.getByTestId("grid-viewport");
    viewport.focus();

    await user.keyboard("{ARROWDOWN}");
    await user.keyboard("{ARROWRIGHT}");
    await user.keyboard("{ENTER}");

    expect(screen.getByTestId("cell-editor")).toBeInTheDocument();
  });

  it("selects rows and applies a bulk status update", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByLabelText("Select row 1"));
    await user.click(screen.getByLabelText("Select row 2"));

    expect(screen.getByTestId("selected-count")).toHaveTextContent(
      "2 selected",
    );

    await user.selectOptions(screen.getByTestId("bulk-status"), "Inactive");
    await user.click(screen.getByTestId("apply-bulk-status"));

    expect(screen.getByTestId("selected-count")).toHaveTextContent(
      "0 selected",
    );
    expect(screen.getByTestId("undo")).toBeEnabled();
  });

  it("copies selected rows and provides feedback", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByLabelText("Select row 1"));
    await user.click(screen.getByTestId("copy-selection"));

    expect(screen.getByTestId("paste-status")).toHaveTextContent(/copied/i);
  });

  it("pastes a value into the active editable cell", async () => {
    render(<App />);

    const nameCell = screen.getByRole("gridcell", {
      name: "Name, Employee 001",
    });
    fireEvent.click(nameCell);

    fireEvent.paste(screen.getByTestId("grid-viewport"), {
      clipboardData: {
        getData: () => "Pasted Employee",
      },
    });

    expect(screen.getByText("Pasted Employee")).toBeInTheDocument();
  });

  it("undoes and redoes a committed cell edit", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.dblClick(
      screen.getByRole("gridcell", { name: "Name, Employee 001" }),
    );

    const editor = screen.getByTestId("cell-editor");
    await user.clear(editor);
    await user.type(editor, "Changed Name");
    await user.click(screen.getByRole("button", { name: "Save edit" }));

    expect(screen.getByText("Changed Name")).toBeInTheDocument();

    await user.click(screen.getByTestId("undo"));
    expect(screen.getByText("Employee 001")).toBeInTheDocument();

    await user.click(screen.getByTestId("redo"));
    expect(screen.getByText("Changed Name")).toBeInTheDocument();
  });

  it("detects an external edit conflict and allows using the latest value", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.dblClick(
      screen.getByRole("gridcell", { name: "Name, Employee 001" }),
    );

    const editor = screen.getByTestId("cell-editor");
    await user.clear(editor);
    await user.type(editor, "My Version");

    await user.click(screen.getByTestId("conflict-simulation"));

    expect(screen.getByTestId("conflict-resolution")).toBeInTheDocument();

    await user.click(screen.getByTestId("use-latest"));

    expect(screen.queryByTestId("conflict-resolution")).not.toBeInTheDocument();
    expect(screen.getByText("Employee 001 (external)")).toBeInTheDocument();
  });

  it("allows keeping the user's edit when a conflict occurs", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.dblClick(
      screen.getByRole("gridcell", { name: "Name, Employee 001" }),
    );

    const editor = screen.getByTestId("cell-editor");
    await user.clear(editor);
    await user.type(editor, "My Version");

    await user.click(screen.getByTestId("conflict-simulation"));
    await user.click(screen.getByTestId("keep-mine"));

    expect(screen.queryByTestId("conflict-resolution")).not.toBeInTheDocument();
    expect(screen.getByText("My Version")).toBeInTheDocument();
  });
});
