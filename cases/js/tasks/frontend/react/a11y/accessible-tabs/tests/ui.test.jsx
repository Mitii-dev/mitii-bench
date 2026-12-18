import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App } from "../src/App.jsx";

describe("accessible-tabs", () => {
  afterEach(() => cleanup());

  let user;

  beforeEach(() => {
    user = userEvent.setup();
  });

  it("renders tabs with the correct default selection and panel", () => {
    render(<App />);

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

    expect(screen.getByRole("tabpanel")).toBeVisible();
    expect(screen.getByRole("tabpanel")).toHaveAttribute(
      "id",
      overview.getAttribute("aria-controls"),
    );
  });

  it("selects the associated panel when a tab is clicked", async () => {
    render(<App />);

    await user.click(screen.getByRole("tab", { name: /activity/i }));

    expect(screen.getByRole("tab", { name: /activity/i })).toHaveAttribute(
      "aria-selected",
      "true",
    );

    expect(screen.getByRole("tabpanel")).toHaveTextContent(/activity/i);

    await user.click(screen.getByRole("tab", { name: /settings/i }));

    expect(screen.getByRole("tab", { name: /settings/i })).toHaveAttribute(
      "aria-selected",
      "true",
    );

    expect(screen.getByRole("tabpanel")).toHaveTextContent(/settings/i);
  });

  it("supports ArrowRight navigation and wraps to the first tab", async () => {
    render(<App />);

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
    render(<App />);

    const overview = screen.getByRole("tab", { name: /overview/i });
    const settings = screen.getByRole("tab", { name: /settings/i });

    overview.focus();
    await user.keyboard("{ArrowLeft}");

    expect(settings).toHaveFocus();
    expect(settings).toHaveAttribute("aria-selected", "true");
  });

  it("supports Home and End keyboard navigation", async () => {
    render(<App />);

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

  it("provides the required test identifiers", () => {
    render(<App />);

    [
      "tabs-list",
      "tab-overview",
      "tab-activity",
      "tab-settings",
      "panel-overview",
      "panel-activity",
      "panel-settings",
    ].forEach((id) => {
      expect(screen.getByTestId(id)).toBeInTheDocument();
    });
  });
});
