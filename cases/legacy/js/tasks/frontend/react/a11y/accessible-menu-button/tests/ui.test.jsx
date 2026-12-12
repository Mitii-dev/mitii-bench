import { describe, it, expect, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App } from "../src/App.jsx";

afterEach(() => cleanup());

describe("accessible-menu-button", () => {
  it("renders the menu button with correct ARIA semantics", () => {
    render(<App />);

    const trigger = screen.getByRole("button", {
      name: "Account options",
    });

    expect(trigger).toHaveAttribute("aria-haspopup", "menu");
    expect(trigger).toHaveAttribute("aria-expanded", "false");

    const menu = document.getElementById(trigger.getAttribute("aria-controls"));

    expect(menu).toBeInTheDocument();
    expect(menu).toHaveAttribute("role", "menu");
    expect(menu).not.toBeVisible();
  });

  it("opens the menu and focuses the first item", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("button", { name: "Account options" }));

    const menu = screen.getByRole("menu");

    expect(menu).toBeVisible();
    expect(
      screen.getByRole("button", { name: "Account options" }),
    ).toHaveAttribute("aria-expanded", "true");

    expect(
      screen.getByRole("menuitem", { name: "View profile" }),
    ).toHaveFocus();
  });

  it("supports ArrowDown and ArrowUp navigation with wrapping", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("button", { name: "Account options" }));

    const profile = screen.getByRole("menuitem", {
      name: "View profile",
    });
    const settings = screen.getByRole("menuitem", {
      name: "Settings",
    });
    const help = screen.getByRole("menuitem", {
      name: "Help",
    });

    await user.keyboard("{ArrowDown}");
    expect(settings).toHaveFocus();

    await user.keyboard("{ArrowDown}");
    expect(help).toHaveFocus();

    await user.keyboard("{ArrowDown}");
    expect(profile).toHaveFocus();

    await user.keyboard("{ArrowUp}");
    expect(help).toHaveFocus();

    await user.keyboard("{ArrowUp}");
    expect(settings).toHaveFocus();
  });

  it("opens on ArrowDown and ArrowUp from the trigger", async () => {
    const user = userEvent.setup();
    render(<App />);

    const trigger = screen.getByRole("button", {
      name: "Account options",
    });

    trigger.focus();
    await user.keyboard("{ArrowDown}");

    expect(
      screen.getByRole("menuitem", { name: "View profile" }),
    ).toHaveFocus();

    await user.keyboard("{Escape}");

    trigger.focus();
    await user.keyboard("{ArrowUp}");

    expect(screen.getByRole("menuitem", { name: "Help" })).toHaveFocus();
  });

  it("selects a menu item with Enter and closes the menu", async () => {
    const user = userEvent.setup();
    render(<App />);

    const trigger = screen.getByRole("button", {
      name: "Account options",
    });

    await user.click(trigger);
    await user.keyboard("{ArrowDown}{Enter}");

    expect(screen.getByRole("status")).toHaveTextContent("Selected: Settings");

    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(trigger).toHaveFocus();
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  it("selects a menu item when clicked", async () => {
    const user = userEvent.setup();
    render(<App />);

    const trigger = screen.getByRole("button", {
      name: "Account options",
    });

    await user.click(trigger);
    await user.click(screen.getByRole("menuitem", { name: "Help" }));

    expect(screen.getByRole("status")).toHaveTextContent("Selected: Help");
    expect(trigger).toHaveFocus();
    expect(trigger).toHaveAttribute("aria-expanded", "false");
  });

  it("supports Space activation on a focused menu item", async () => {
    const user = userEvent.setup();
    render(<App />);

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
    render(<App />);

    const trigger = screen.getByRole("button", {
      name: "Account options",
    });

    await user.click(trigger);
    await user.keyboard("{ArrowDown}{Escape}");

    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(trigger).toHaveFocus();
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });
});
