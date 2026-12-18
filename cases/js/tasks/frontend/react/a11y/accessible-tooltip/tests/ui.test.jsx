import { describe, it, expect, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App } from "../src/App.jsx";

describe("accessible-tooltip", () => {
  afterEach(() => cleanup());

  it("renders a hidden tooltip associated with its trigger", () => {
    render(<App />);

    const trigger = screen.getByRole("button", {
      name: "More information",
    });

    const tooltip = screen.getByRole("tooltip", {
      hidden: true,
    });

    expect(trigger).toHaveAttribute("aria-describedby", tooltip.id);

    expect(tooltip).not.toBeVisible();
  });

  it("shows the tooltip when the pointer enters the trigger", async () => {
    const user = userEvent.setup();
    render(<App />);

    const trigger = screen.getByRole("button", {
      name: "More information",
    });

    await user.hover(trigger);

    expect(screen.getByRole("tooltip")).toBeVisible();
  });

  it("hides the tooltip when the pointer leaves the trigger", async () => {
    const user = userEvent.setup();
    render(<App />);

    const trigger = screen.getByRole("button", {
      name: "More information",
    });

    await user.hover(trigger);

    expect(screen.getByRole("tooltip")).toBeVisible();

    await user.unhover(trigger);

    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
  });

  it("keeps the tooltip visible when the pointer moves onto it", async () => {
    const user = userEvent.setup();
    render(<App />);

    const trigger = screen.getByRole("button", {
      name: "More information",
    });

    await user.hover(trigger);

    const tooltip = screen.getByRole("tooltip");

    await user.hover(tooltip);

    expect(tooltip).toBeVisible();
  });

  it("shows the tooltip when the trigger receives keyboard focus", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.tab();

    const trigger = screen.getByRole("button", {
      name: "More information",
    });

    expect(trigger).toHaveFocus();
    expect(screen.getByRole("tooltip")).toBeVisible();
  });

  it("hides the tooltip when keyboard focus leaves the trigger", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.tab();

    expect(screen.getByRole("tooltip")).toBeVisible();

    await user.tab();

    expect(screen.getByRole("button", { name: "Continue" })).toHaveFocus();

    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
  });

  it("dismisses the tooltip with Escape without moving focus", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.tab();

    const trigger = screen.getByRole("button", {
      name: "More information",
    });

    expect(screen.getByRole("tooltip")).toBeVisible();

    await user.keyboard("{Escape}");

    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it("preserves the aria-describedby relationship after dismissal", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.tab();

    const trigger = screen.getByRole("button", {
      name: "More information",
    });

    const tooltip = screen.getByRole("tooltip", {
      hidden: true,
    });

    await user.keyboard("{Escape}");

    expect(trigger).toHaveAttribute("aria-describedby", tooltip.id);
  });
});
