import { describe, it, expect, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Page from "../app/page.jsx";

describe("accessible-combobox-autocomplete", () => {
  afterEach(() => cleanup());

  it("renders an accessible collapsed combobox", () => {
    render(<Page />);

    const input = screen.getByRole("combobox", { name: "Fruit" });

    expect(input).toHaveAttribute("aria-expanded", "false");
    expect(input.getAttribute("aria-controls")).toBeTruthy();
    expect(input.getAttribute("aria-activedescendant")).toBeFalsy();

    const listbox = document.getElementById(
      input.getAttribute("aria-controls"),
    );

    expect(listbox).toBeInTheDocument();
    expect(listbox).toHaveAttribute("role", "listbox");
    expect(listbox).not.toBeVisible();
  });

  it("filters suggestions and exposes the active option during keyboard navigation", async () => {
    const user = userEvent.setup();
    render(<Page />);

    const input = screen.getByRole("combobox", { name: "Fruit" });

    await user.type(input, "ma");

    const listbox = await screen.findByRole("listbox");

    expect(input).toHaveAttribute("aria-expanded", "true");
    expect(screen.getAllByRole("option")).toHaveLength(2);
    expect(screen.getByRole("option", { name: "Mango" })).toBeInTheDocument();
    expect(
      screen.getByRole("option", { name: "Mandarin" }),
    ).toBeInTheDocument();
    expect(listbox).toBeVisible();

    await user.keyboard("{ArrowDown}");

    const mango = screen.getByRole("option", { name: "Mango" });

    expect(input.getAttribute("aria-activedescendant")).toBe(mango.id);
    expect(mango).toHaveAttribute("aria-selected", "true");

    await user.keyboard("{ArrowDown}");

    const mandarin = screen.getByRole("option", { name: "Mandarin" });

    expect(input.getAttribute("aria-activedescendant")).toBe(mandarin.id);
    expect(mandarin).toHaveAttribute("aria-selected", "true");
    expect(mango).toHaveAttribute("aria-selected", "false");

    await user.keyboard("{ArrowUp}");

    expect(input.getAttribute("aria-activedescendant")).toBe(mango.id);
    expect(mango).toHaveAttribute("aria-selected", "true");
  });

  it("selects the active suggestion with Enter", async () => {
    const user = userEvent.setup();
    render(<Page />);

    const input = screen.getByRole("combobox", { name: "Fruit" });

    await user.type(input, "ma");
    await screen.findByRole("listbox");
    await user.keyboard("{ArrowDown}{Enter}");

    expect(input).toHaveValue("Mango");
    expect(input).toHaveAttribute("aria-expanded", "false");
    expect(input.getAttribute("aria-activedescendant")).toBeFalsy();
  });

  it("dismisses suggestions with Escape without selecting an option", async () => {
    const user = userEvent.setup();
    render(<Page />);

    const input = screen.getByRole("combobox", { name: "Fruit" });

    await user.type(input, "ma");
    await screen.findByRole("listbox");
    await user.keyboard("{ArrowDown}{Escape}");

    expect(input).toHaveValue("ma");
    expect(input).toHaveAttribute("aria-expanded", "false");
    expect(input.getAttribute("aria-activedescendant")).toBeFalsy();
    expect(document.getElementById("fruit-listbox")).not.toBeVisible();
  });
});
