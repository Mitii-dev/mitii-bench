import React from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { App } from "../src/App";

describe("Pivot Table Explorer", () => {
  it("renders the default pivot table and dataset summary", () => {
    render(<App />);

    expect(screen.getByTestId("pivot-explorer")).toBeInTheDocument();
    expect(screen.getByTestId("source-row-count")).toHaveTextContent("12");
    expect(screen.getByTestId("filtered-row-count")).toHaveTextContent("12");
    expect(screen.getByTestId("group-count")).toHaveTextContent("3");

    const table = screen.getByTestId("pivot-table");

    expect(table).toHaveTextContent("North");
    expect(table).toHaveTextContent("South");
    expect(table).toHaveTextContent("East");
    expect(table).toHaveTextContent("200");
    expect(table).toHaveTextContent("250");
    expect(table).toHaveTextContent("1210");
  });

  it("changes the row grouping dimension", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("row-dimension"), {
      target: { value: "product" },
    });

    const table = screen.getByTestId("pivot-table");

    expect(table).toHaveTextContent("Widget");
    expect(table).toHaveTextContent("Gadget");
    expect(screen.getByTestId("group-count")).toHaveTextContent("2");
  });

  it("supports average aggregation", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("aggregation"), {
      target: { value: "average" },
    });

    const table = screen.getByTestId("pivot-table");

    expect(table).toHaveTextContent("100");
    expect(table).toHaveTextContent("125");
    expect(table).toHaveTextContent("100.83");
  });

  it("supports count aggregation", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("aggregation"), {
      target: { value: "count" },
    });

    const table = screen.getByTestId("pivot-table");

    expect(table).toHaveTextContent("12");
    expect(table).toHaveTextContent("2");
  });

  it("supports minimum and maximum aggregations", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("aggregation"), {
      target: { value: "minimum" },
    });

    expect(screen.getByTestId("pivot-table")).toHaveTextContent("60");

    fireEvent.change(screen.getByTestId("aggregation"), {
      target: { value: "maximum" },
    });

    expect(screen.getByTestId("pivot-table")).toHaveTextContent("150");
  });

  it("filters records by a selected dimension value", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("filter-field"), {
      target: { value: "region" },
    });

    fireEvent.change(screen.getByTestId("filter-value"), {
      target: { value: "South" },
    });

    expect(screen.getByTestId("filtered-row-count")).toHaveTextContent("4");
    expect(screen.getByTestId("group-count")).toHaveTextContent("1");

    const table = screen.getByTestId("pivot-table");

    expect(table).toHaveTextContent("South");
    expect(table).toHaveTextContent("330");
    expect(table).not.toHaveTextContent("North");
  });

  it("resets the filter value when the filter field changes", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("filter-field"), {
      target: { value: "region" },
    });

    fireEvent.change(screen.getByTestId("filter-value"), {
      target: { value: "South" },
    });

    fireEvent.change(screen.getByTestId("filter-field"), {
      target: { value: "product" },
    });

    expect(screen.getByTestId("filter-value")).toHaveValue("all");
    expect(screen.getByTestId("filtered-row-count")).toHaveTextContent("12");
  });

  it("disables the filter value selector when no filter is selected", () => {
    render(<App />);

    const filterValue = screen.getByTestId("filter-value");

    expect(filterValue).toBeDisabled();

    fireEvent.change(screen.getByTestId("filter-field"), {
      target: { value: "region" },
    });

    expect(filterValue).toBeEnabled();
  });

  it("supports a pivot without a column dimension", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("column-dimension"), {
      target: { value: "none" },
    });

    const table = screen.getByTestId("pivot-table");

    expect(table).toHaveTextContent("Value");
    expect(table).toHaveTextContent("450");
    expect(table).toHaveTextContent("330");
    expect(table).toHaveTextContent("430");
    expect(table).toHaveTextContent("1210");
  });

  it("changes the selected measure", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("column-dimension"), {
      target: { value: "none" },
    });

    fireEvent.change(screen.getByTestId("measure"), {
      target: { value: "units" },
    });

    const table = screen.getByTestId("pivot-table");

    expect(table).toHaveTextContent("11");
    expect(table).toHaveTextContent("8");
    expect(table).toHaveTextContent("10");
    expect(table).toHaveTextContent("29");
  });

  it("shows the correct totals after filtering by product", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("filter-field"), {
      target: { value: "product" },
    });

    fireEvent.change(screen.getByTestId("filter-value"), {
      target: { value: "Gadget" },
    });

    expect(screen.getByTestId("filtered-row-count")).toHaveTextContent("6");

    const table = screen.getByTestId("pivot-table");
    expect(table).toHaveTextContent("470");
  });

  it("renders one pivot row per distinct row dimension value", () => {
    render(<App />);

    const table = screen.getByTestId("pivot-table");
    expect(within(table).getAllByTestId("pivot-row")).toHaveLength(3);
  });

  it("renders the grand total row", () => {
    render(<App />);

    expect(screen.getByTestId("pivot-grand-total")).toHaveTextContent(
      "Grand total",
    );
    expect(screen.getByTestId("pivot-grand-total")).toHaveTextContent("1210");
  });
});
