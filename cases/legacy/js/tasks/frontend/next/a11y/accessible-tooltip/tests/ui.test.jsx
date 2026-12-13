import { describe, it, expect, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Page from "../app/page.jsx";

describe("accessible-tooltip", () => {
  afterEach(() => cleanup());

  it("renders a hidden tooltip associated with its trigger", () => {
    render(<Page />);

    const trigger = screen.getByRole("button", {
      name: "More information",
    });

    const tooltip = screen.getByRole("tooltip", {
      hidden: true,
    });

    expect(trigger).toHaveAttribute("aria-describedby", tooltip.id);
    expect(tooltip).not.toBeVisible();
  });

  it("shows the tooltip on pointer hover", async () => {
    const user = userEvent.setup();
    render(<Page />);

    await user.hover(screen.getByRole("button", { name: "More information" }));

    expect(screen.getByRole("tooltip")).toBeVisible();
  });

  it("hides the tooltip when the pointer leaves the trigger and tooltip", async () => {
    const user = userEvent.setup();
    render(<Page />);

    const trigger = screen.getByRole("button", {
      name: "More information",
    });

    await user.hover(trigger);
    expect(screen.getByRole("tooltip")).toBeVisible();

    await user.unhover(trigger);

    expect(screen.getByRole("tooltip", { hidden: true })).not.toBeVisible();
  });

  it("keeps the tooltip visible when the pointer moves onto it", async () => {
    const user = userEvent.setup();
    render(<Page />);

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
    render(<Page />);

    await user.tab();

    const trigger = screen.getByRole("button", {
      name: "More information",
    });

    expect(trigger).toHaveFocus();
    expect(screen.getByRole("tooltip")).toBeVisible();
  });

  it("hides the tooltip when keyboard focus leaves the trigger", async () => {
    const user = userEvent.setup();
    render(<Page />);

    await user.tab();
    expect(screen.getByRole("tooltip")).toBeVisible();

    await user.tab();

    expect(screen.getByRole("button", { name: "Continue" })).toHaveFocus();

    expect(screen.getByRole("tooltip", { hidden: true })).not.toBeVisible();
  });

  it("dismisses the tooltip with Escape without moving focus", async () => {
    const user = userEvent.setup();
    render(<Page />);

    await user.tab();

    const trigger = screen.getByRole("button", {
      name: "More information",
    });

    expect(screen.getByRole("tooltip")).toBeVisible();

    await user.keyboard("{Escape}");

    expect(screen.getByRole("tooltip", { hidden: true })).not.toBeVisible();

    expect(trigger).toHaveFocus();
  });

  it("preserves aria-describedby after dismissal", async () => {
    const user = userEvent.setup();
    render(<Page />);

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
