import { describe, it, expect, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App } from "../src/App.jsx";

describe("accessible-accordion", () => {
  afterEach(() => cleanup());

  it("renders collapsed sections with correct ARIA relationships", () => {
    render(<App />);

    const sections = ["Shipping", "Returns"];

    sections.forEach((name) => {
      const button = screen.getByRole("button", { name });

      expect(button).toHaveAttribute("aria-expanded", "false");

      const panelId = button.getAttribute("aria-controls");
      expect(panelId).toBeTruthy();

      const panel = document.getElementById(panelId);

      expect(panel).toBeInTheDocument();
      expect(panel).toHaveAttribute("aria-labelledby", button.id);
      expect(panel).not.toBeVisible();
    });
  });

  it("expands and collapses a section when its button is clicked", async () => {
    const user = userEvent.setup();
    render(<App />);

    const button = screen.getByRole("button", { name: "Shipping" });
    const panel = document.getElementById(button.getAttribute("aria-controls"));

    await user.click(button);

    expect(button).toHaveAttribute("aria-expanded", "true");
    expect(panel).toBeVisible();

    await user.click(button);

    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(panel).not.toBeVisible();
  });

  it("maintains correct ARIA state when different sections are toggled", async () => {
    const user = userEvent.setup();
    render(<App />);

    const shipping = screen.getByRole("button", { name: "Shipping" });
    const returns = screen.getByRole("button", { name: "Returns" });

    await user.click(returns);

    expect(returns).toHaveAttribute("aria-expanded", "true");

    await user.click(shipping);

    expect(shipping).toHaveAttribute("aria-expanded", "true");
  });
});
