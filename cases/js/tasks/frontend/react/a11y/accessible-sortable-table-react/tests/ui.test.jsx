
import { describe, it, expect } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App } from "../src/App";

describe("Accessible sortable table", () => {
  it("sorts rows and updates aria-sort when the Name button is clicked", async () => {
    const user = userEvent.setup();

    render(<App />);

    const table = screen.getByRole("table");
    const nameButton = screen.getByRole("button", { name: "Name" });
    const nameHeader = within(table).getByRole("columnheader", {
      name: "Name",
    });

    const getNames = () =>
      within(table)
        .getAllByRole("row")
        .slice(1)
        .map((row) => within(row).getAllByRole("cell")[0].textContent);

    expect(nameHeader.getAttribute("aria-sort")).toBe("none");
    expect(getNames()).toEqual(["Charlie", "Alice", "Bob"]);

    await user.click(nameButton);

    expect(nameHeader.getAttribute("aria-sort")).toBe("ascending");
    expect(getNames()).toEqual(["Alice", "Bob", "Charlie"]);

    await user.click(nameButton);

    expect(nameHeader.getAttribute("aria-sort")).toBe("descending");
    expect(getNames()).toEqual(["Charlie", "Bob", "Alice"]);

    await user.click(nameButton);

    expect(nameHeader.getAttribute("aria-sort")).toBe("ascending");
    expect(getNames()).toEqual(["Alice", "Bob", "Charlie"]);
  });
});
