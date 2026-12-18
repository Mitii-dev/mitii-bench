import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Page from "../app/page.jsx";

describe("accessible-tabs", () => {
  it("renders the default selected tab and its associated panel", () => {
    render(<Page />);

    const overview = screen.getByRole("tab", { name: /overview/i });
    const activity = screen.getByRole("tab", { name: /activity/i });
    const settings = screen.getByRole("tab", { name: /settings/i });

    expect(screen.getByRole("tablist")).toBeInTheDocument();

    expect(overview).toHaveAttribute("aria-selected", "true");
    expect(activity).toHaveAttribute("aria-selected", "false");
    expect(settings).toHaveAttribute("aria-selected", "false");

    expect(overview).toHaveAttribute("tabindex", "0");
    expect(activity).toHaveAttribute("tabindex", "-1");
    expect(settings).toHaveAttribute("tabindex", "-1");

    const panel = screen.getByRole("tabpanel");

    expect(panel).toBeVisible();
    expect(panel.id).toBe(overview.getAttribute("aria-controls"));
  });

  it("switches the selected tab and panel when clicked", async () => {
    const user = userEvent.setup();
    render(<Page />);

    const activity = screen.getByRole("tab", { name: /activity/i });
    await user.click(activity);

    expect(activity).toHaveAttribute("aria-selected", "true");
    expect(activity).toHaveAttribute("tabindex", "0");
    expect(screen.getByRole("tabpanel").id).toBe(
      activity.getAttribute("aria-controls"),
    );

    const settings = screen.getByRole("tab", { name: /settings/i });
    await user.click(settings);

    expect(settings).toHaveAttribute("aria-selected", "true");
    expect(settings).toHaveAttribute("tabindex", "0");
    expect(screen.getByRole("tabpanel").id).toBe(
      settings.getAttribute("aria-controls"),
    );
  });

  it("supports ArrowRight navigation and wraps to the first tab", async () => {
    const user = userEvent.setup();
    render(<Page />);

    const overview = screen.getByRole("tab", { name: /overview/i });
    const activity = screen.getByRole("tab", { name: /activity/i });
    const settings = screen.getByRole("tab", { name: /settings/i });

    overview.focus();
    await user.keyboard("{ArrowRight}");

    expect(activity).toHaveFocus();
    expect(activity).toHaveAttribute("aria-selected", "true");

    await user.keyboard("{ArrowRight}");

    expect(settings).toHaveFocus();
    expect(settings).toHaveAttribute("aria-selected", "true");

    await user.keyboard("{ArrowRight}");

    expect(overview).toHaveFocus();
    expect(overview).toHaveAttribute("aria-selected", "true");
  });

  it("supports ArrowLeft navigation and wraps to the last tab", async () => {
    const user = userEvent.setup();
    render(<Page />);

    const overview = screen.getByRole("tab", { name: /overview/i });
    const settings = screen.getByRole("tab", { name: /settings/i });

    overview.focus();
    await user.keyboard("{ArrowLeft}");

    expect(settings).toHaveFocus();
    expect(settings).toHaveAttribute("aria-selected", "true");
  });

  it("supports Home and End keyboard navigation", async () => {
    const user = userEvent.setup();
    render(<Page />);

    const overview = screen.getByRole("tab", { name: /overview/i });
    const activity = screen.getByRole("tab", { name: /activity/i });
    const settings = screen.getByRole("tab", { name: /settings/i });

    activity.focus();
    await user.keyboard("{Home}");

    expect(overview).toHaveFocus();
    expect(overview).toHaveAttribute("aria-selected", "true");

    await user.keyboard("{End}");

    expect(settings).toHaveFocus();
    expect(settings).toHaveAttribute("aria-selected", "true");
  });
});
