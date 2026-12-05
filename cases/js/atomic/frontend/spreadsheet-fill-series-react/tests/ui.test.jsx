import React from "react";
import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App } from "../src/App.jsx";

describe("Spreadsheet Fill Series Engine", () => {
  beforeEach(() => {
    render(<App />);
  });

  async function selectVerticalRange(user, column, startRow, endRow) {
    const startCell = screen.getByRole("textbox", {
      name: `Cell ${column}${startRow}`,
    });
    const endCell = screen.getByRole("textbox", {
      name: `Cell ${column}${endRow}`,
    });

    await user.click(startCell);
    await user.keyboard("{Shift>}");
    await user.click(endCell);
    await user.keyboard("{/Shift}");
  }

  it("renders the editable spreadsheet and fill controls", () => {
    expect(screen.getByTestId("spreadsheet-grid")).toBeInTheDocument();
    expect(screen.getAllByTestId("spreadsheet-cell")).toHaveLength(32);
    expect(screen.getByTestId("series-type")).toHaveValue("auto");
    expect(screen.getByTestId("fill-series")).toBeInTheDocument();
  });

  it("auto-detects and extends a numeric linear sequence", async () => {
    const user = userEvent.setup();

    await selectVerticalRange(user, "A", 1, 5);
    await user.click(screen.getByTestId("fill-series"));

    expect(screen.getByRole("textbox", { name: "Cell A3" })).toHaveValue("3");
    expect(screen.getByRole("textbox", { name: "Cell A4" })).toHaveValue("4");
    expect(screen.getByRole("textbox", { name: "Cell A5" })).toHaveValue("5");
  });

  it("auto-detects and extends a date sequence", async () => {
    const user = userEvent.setup();

    await selectVerticalRange(user, "B", 1, 4);
    await user.click(screen.getByTestId("fill-series"));

    expect(screen.getByRole("textbox", { name: "Cell B3" })).toHaveValue(
      "2026-01-03",
    );
    expect(screen.getByRole("textbox", { name: "Cell B4" })).toHaveValue(
      "2026-01-04",
    );
  });

  it("recognizes and extends weekday names", async () => {
    const user = userEvent.setup();

    await selectVerticalRange(user, "C", 1, 5);
    await user.click(screen.getByTestId("fill-series"));

    expect(screen.getByRole("textbox", { name: "Cell C3" })).toHaveValue(
      "Wednesday",
    );
    expect(screen.getByRole("textbox", { name: "Cell C4" })).toHaveValue(
      "Thursday",
    );
    expect(screen.getByRole("textbox", { name: "Cell C5" })).toHaveValue(
      "Friday",
    );
  });

  it("fills a custom sequence repeatedly", async () => {
    const user = userEvent.setup();

    await selectVerticalRange(user, "D", 1, 6);
    await user.clear(screen.getByTestId("custom-sequence"));
    await user.type(screen.getByTestId("custom-sequence"), "Red, Green, Blue");
    await user.selectOptions(screen.getByTestId("series-type"), "custom");
    await user.click(screen.getByTestId("fill-series"));

    expect(screen.getByRole("textbox", { name: "Cell D3" })).toHaveValue("Red");
    expect(screen.getByRole("textbox", { name: "Cell D4" })).toHaveValue(
      "Green",
    );
    expect(screen.getByRole("textbox", { name: "Cell D5" })).toHaveValue(
      "Blue",
    );
    expect(screen.getByRole("textbox", { name: "Cell D6" })).toHaveValue("Red");
  });

  it("uses the configured numeric step for a single seed cell", async () => {
    const user = userEvent.setup();

    const firstCell = screen.getByRole("textbox", { name: "Cell D1" });
    await user.clear(firstCell);
    await user.type(firstCell, "10");

    await user.click(firstCell);
    await user.keyboard("{Shift>}");
    await user.click(screen.getByRole("textbox", { name: "Cell D4" }));
    await user.keyboard("{/Shift}");

    await user.selectOptions(screen.getByTestId("series-type"), "numeric");
    await user.clear(screen.getByTestId("numeric-step"));
    await user.type(screen.getByTestId("numeric-step"), "5");
    await user.click(screen.getByTestId("fill-series"));

    expect(screen.getByRole("textbox", { name: "Cell D2" })).toHaveValue("15");
    expect(screen.getByRole("textbox", { name: "Cell D3" })).toHaveValue("20");
    expect(screen.getByRole("textbox", { name: "Cell D4" })).toHaveValue("25");
  });

  it("supports month increments without overflowing the calendar", async () => {
    const user = userEvent.setup();

    const firstCell = screen.getByRole("textbox", { name: "Cell D1" });
    const secondCell = screen.getByRole("textbox", { name: "Cell D2" });

    await user.clear(firstCell);
    await user.type(firstCell, "2026-01-31");
    await user.clear(secondCell);
    await user.type(secondCell, "2026-02-28");

    await selectVerticalRange(user, "D", 1, 4);
    await user.selectOptions(screen.getByTestId("series-type"), "date");
    await user.selectOptions(screen.getByTestId("date-unit"), "month");
    await user.click(screen.getByTestId("fill-series"));

    expect(screen.getByRole("textbox", { name: "Cell D3" })).toHaveValue(
      "2026-02-28",
    );
    expect(screen.getByRole("textbox", { name: "Cell D4" })).toHaveValue(
      "2026-03-31",
    );
  });

  it("shows an error when the selection is not a valid range", async () => {
    const user = userEvent.setup();

    await user.click(screen.getByTestId("fill-series"));

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Select at least two cells in the same row or column.",
    );
  });

  it("does not modify cells outside the selected range", async () => {
    const user = userEvent.setup();

    await selectVerticalRange(user, "A", 1, 4);
    await user.click(screen.getByTestId("fill-series"));

    expect(screen.getByRole("textbox", { name: "Cell A5" })).toHaveValue("");
    expect(screen.getByRole("textbox", { name: "Cell B3" })).toHaveValue("");
  });

  it("supports horizontal range selection", async () => {
    const user = userEvent.setup();

    // Set up two seed values: 1, 2
    await user.clear(screen.getByRole("textbox", { name: "Cell B1" }));
    await user.type(screen.getByRole("textbox", { name: "Cell B1" }), "2");
    await user.click(screen.getByRole("textbox", { name: "Cell A1" }));
    await user.keyboard("{Shift>}");
    await user.click(screen.getByRole("textbox", { name: "Cell D1" }));
    await user.keyboard("{/Shift}");

    await user.click(screen.getByTestId("fill-series"));

    expect(screen.getByRole("textbox", { name: "Cell A1" })).toHaveValue("1");
    expect(screen.getByRole("textbox", { name: "Cell B1" })).toHaveValue("2");
    expect(screen.getByRole("textbox", { name: "Cell C1" })).toHaveValue("3");
    expect(screen.getByRole("textbox", { name: "Cell D1" })).toHaveValue("4");
  });
});
