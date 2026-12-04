import React from "react";
import { describe, it, expect } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App } from "../src/App.jsx";

describe("Spreadsheet Range Selection Engine", () => {
  it("renders an 80-cell spreadsheet", () => {
    render(<App />);

    expect(screen.getByTestId("spreadsheet-grid")).toBeInTheDocument();
    expect(screen.getAllByTestId("spreadsheet-cell")).toHaveLength(80);
  });

  it("starts with A1 as the active cell", () => {
    render(<App />);

    expect(screen.getByTestId("spreadsheet-status")).toHaveTextContent("A1");

    expect(screen.getByTestId("selection-count")).toHaveTextContent(
      "1 selected range",
    );
  });

  it("supports cell editing", async () => {
    const user = userEvent.setup();
    render(<App />);

    const cell = screen.getByRole("textbox", { name: "Cell A1" });

    await user.clear(cell);
    await user.type(cell, "Updated");

    expect(cell).toHaveValue("Updated");
  });

  it("supports arrow-key navigation", () => {
    render(<App />);

    const grid = screen.getByTestId("spreadsheet-grid");

    fireEvent.keyDown(grid, { key: "ArrowRight" });

    expect(screen.getByTestId("spreadsheet-status")).toHaveTextContent("B1");
  });

  it("does not navigate outside grid boundaries", () => {
    render(<App />);

    const grid = screen.getByTestId("spreadsheet-grid");

    fireEvent.keyDown(grid, { key: "ArrowUp" });
    fireEvent.keyDown(grid, { key: "ArrowLeft" });

    expect(screen.getByTestId("spreadsheet-status")).toHaveTextContent("A1");
  });

  it("supports Home and End navigation", () => {
    render(<App />);

    const grid = screen.getByTestId("spreadsheet-grid");

    fireEvent.keyDown(grid, { key: "End" });

    expect(screen.getByTestId("spreadsheet-status")).toHaveTextContent("H1");

    fireEvent.keyDown(grid, { key: "Home" });

    expect(screen.getByTestId("spreadsheet-status")).toHaveTextContent("A1");
  });

  it("selects the entire spreadsheet with Ctrl+A", () => {
    render(<App />);

    fireEvent.keyDown(screen.getByTestId("spreadsheet-grid"), {
      key: "a",
      ctrlKey: true,
    });

    expect(
      screen
        .getAllByRole("gridcell")
        .every((cell) => cell.getAttribute("aria-selected") === "true"),
    ).toBe(true);
  });

  it("supports pointer selection", () => {
    render(<App />);

    const first = screen.getByRole("textbox", { name: "Cell A1" });
    const target = screen.getByRole("textbox", { name: "Cell C3" });

    fireEvent.mouseDown(first);
    fireEvent.mouseEnter(target);

    expect(screen.getByTestId("spreadsheet-status")).toHaveTextContent("C3");
  });

  it("supports adding independent ranges", () => {
    render(<App />);

    fireEvent.mouseDown(screen.getByRole("textbox", { name: "Cell A1" }));

    fireEvent.mouseDown(screen.getByRole("textbox", { name: "Cell C3" }), {
      ctrlKey: true,
    });

    expect(screen.getByTestId("selection-count")).toHaveTextContent(
      "2 selected ranges",
    );
  });

  it("supports extending a selection with Shift", () => {
    render(<App />);

    const grid = screen.getByTestId("spreadsheet-grid");

    fireEvent.keyDown(grid, {
      key: "ArrowRight",
      shiftKey: true,
    });

    expect(screen.getByTestId("spreadsheet-status")).toHaveTextContent("B1");
  });

  it("copies selected data to the clipboard event", () => {
    render(<App />);

    let copied = "";

    fireEvent.copy(screen.getByTestId("spreadsheet-grid"), {
      clipboardData: {
        setData: (type, value) => {
          if (type === "text/plain") copied = value;
        },
      },
    });

    expect(copied).toBe("A1");
  });

  it("pastes tab-separated data into the active position", () => {
    render(<App />);

    fireEvent.paste(screen.getByTestId("spreadsheet-grid"), {
      clipboardData: {
        getData: () => "Hello\tWorld\nOne\tTwo",
      },
    });

    expect(screen.getByRole("textbox", { name: "Cell A1" })).toHaveValue(
      "Hello",
    );

    expect(screen.getByRole("textbox", { name: "Cell B1" })).toHaveValue(
      "World",
    );

    expect(screen.getByRole("textbox", { name: "Cell A2" })).toHaveValue("One");
  });

  it("does not render cells outside the spreadsheet dimensions", () => {
    render(<App />);

    expect(
      screen.queryByRole("textbox", { name: "Cell I1" }),
    ).not.toBeInTheDocument();

    expect(
      screen.queryByRole("textbox", { name: "Cell A11" }),
    ).not.toBeInTheDocument();
  });
});
