import { describe, it, expect, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Page from "../app/page.jsx";

describe("accessible-menu-button", () => {
  afterEach(() => cleanup());

  it("renders the menu button with correct ARIA semantics", () => {
    render(<Page />);

    const trigger = screen.getByRole("button", {
      name: "Account options",
    });

    expect(trigger).toHaveAttribute("aria-haspopup", "menu");
    expect(trigger).toHaveAttribute("aria-expanded", "false");

    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  it("opens the menu and focuses the first item", async () => {
    const user = userEvent.setup();
    render(<Page />);

    await user.click(screen.getByRole("button", { name: "Account options" }));

    expect(screen.getByRole("menu")).toBeVisible();
    expect(
      screen.getByRole("menuitem", { name: "View profile" }),
    ).toHaveFocus();
  });

  it("supports ArrowDown and ArrowUp navigation with wrapping", async () => {
    const user = userEvent.setup();
    render(<Page />);

    await user.click(screen.getByRole("button", { name: "Account options" }));

    const first = screen.getByRole("menuitem", {
      name: "View profile",
    });
    const second = screen.getByRole("menuitem", {
      name: "Settings",
    });
    const last = screen.getByRole("menuitem", {
      name: "Help",
    });

    await user.keyboard("{ArrowDown}");
    expect(second).toHaveFocus();

    await user.keyboard("{ArrowDown}");
    expect(last).toHaveFocus();

    await user.keyboard("{ArrowDown}");
    expect(first).toHaveFocus();

    await user.keyboard("{ArrowUp}");
    expect(last).toHaveFocus();

    await user.keyboard("{ArrowUp}");
    expect(second).toHaveFocus();
  });

  it("opens on ArrowDown and ArrowUp from the trigger", async () => {
    const user = userEvent.setup();
    render(<Page />);

    const trigger = screen.getByRole("button", {
      name: "Account options",
    });

    trigger.focus();
    await user.keyboard("{ArrowDown}");

    expect(
      screen.getByRole("menuitem", {
        name: "View profile",
      }),
    ).toHaveFocus();

    await user.keyboard("{Escape}");

    trigger.focus();
    await user.keyboard("{ArrowUp}");

    expect(
      screen.getByRole("menuitem", {
        name: "Help",
      }),
    ).toHaveFocus();
  });

  it("selects a menu item with Enter and closes the menu", async () => {
    const user = userEvent.setup();
    render(<Page />);

    const trigger = screen.getByRole("button", {
      name: "Account options",
    });

    await user.click(trigger);
    await user.keyboard("{ArrowDown}{Enter}");

    expect(screen.getByRole("status")).toHaveTextContent("Selected: Settings");

    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it("selects a menu item when clicked", async () => {
    const user = userEvent.setup();
    render(<Page />);

    const trigger = screen.getByRole("button", {
      name: "Account options",
    });

    await user.click(trigger);
    await user.click(screen.getByRole("menuitem", { name: "Help" }));

    expect(screen.getByRole("status")).toHaveTextContent("Selected: Help");

    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it("supports Space activation on a focused menu item", async () => {
    const user = userEvent.setup();
    render(<Page />);

    const trigger = screen.getByRole("button", {
      name: "Account options",
    });

    await user.click(trigger);
    await user.keyboard("{ArrowDown} ");

    expect(screen.getByRole("status")).toHaveTextContent("Selected: Settings");

    expect(trigger).toHaveFocus();
  });

  it("closes with Escape without selecting an item", async () => {
    const user = userEvent.setup();
    render(<Page />);

    const trigger = screen.getByRole("button", {
      name: "Account options",
    });

    await user.click(trigger);
    await user.keyboard("{Escape}");

    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });
});
