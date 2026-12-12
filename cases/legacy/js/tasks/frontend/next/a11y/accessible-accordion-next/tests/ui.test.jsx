import { describe, it, expect, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Page from "../app/page.jsx";

describe("accessible-accordion", () => {
  afterEach(() => cleanup());

  it("renders collapsed sections with correct ARIA relationships", () => {
    render(<Page />);

    const sections = ["Shipping", "Returns"];

    sections.forEach((name) => {
      const button = screen.getByRole("button", { name });

      expect(button).toHaveAttribute("aria-expanded", "false");
      expect(button.id).toBeTruthy();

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
    render(<Page />);

    const button = screen.getByRole("button", { name: "Shipping" });
    const panel = document.getElementById(button.getAttribute("aria-controls"));

    await user.click(button);

    expect(button).toHaveAttribute("aria-expanded", "true");
    expect(panel).toBeVisible();

    await user.click(button);

    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(panel).not.toBeVisible();
  });

  it("allows multiple sections to remain expanded independently", async () => {
    const user = userEvent.setup();
    render(<Page />);

    const shipping = screen.getByRole("button", { name: "Shipping" });
    const returns = screen.getByRole("button", { name: "Returns" });

    await user.click(returns);
    await user.click(shipping);

    expect(returns).toHaveAttribute("aria-expanded", "true");
    expect(shipping).toHaveAttribute("aria-expanded", "true");

    const returnsPanel = document.getElementById(
      returns.getAttribute("aria-controls"),
    );
    const shippingPanel = document.getElementById(
      shipping.getAttribute("aria-controls"),
    );

    expect(returnsPanel).toBeVisible();
    expect(shippingPanel).toBeVisible();
  });
});
