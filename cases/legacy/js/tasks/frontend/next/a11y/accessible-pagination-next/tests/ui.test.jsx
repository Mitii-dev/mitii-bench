import { describe, it, expect, afterEach } from "vitest";
import { render, screen, within, cleanup } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Page from "../app/page.jsx";

describe("Accessible pagination", () => {
  afterEach(() => cleanup());

  it("exposes aria-current on only the active page button", async () => {
    const user = userEvent.setup();

    render(<Page />);

    const navigation = screen.getByRole("navigation", {
      name: "Pagination",
    });

    const page1 = within(navigation).getByRole("button", {
      name: "Page 1",
    });

    const page2 = within(navigation).getByRole("button", {
      name: "Page 2",
    });

    const page3 = within(navigation).getByRole("button", {
      name: "Page 3",
    });

    expect(page1).toHaveAttribute("aria-current", "page");
    expect(page2).not.toHaveAttribute("aria-current");
    expect(page3).not.toHaveAttribute("aria-current");

    await user.click(page2);

    expect(page1).not.toHaveAttribute("aria-current");
    expect(page2).toHaveAttribute("aria-current", "page");
    expect(page3).not.toHaveAttribute("aria-current");

    await user.click(page3);

    expect(page1).not.toHaveAttribute("aria-current");
    expect(page2).not.toHaveAttribute("aria-current");
    expect(page3).toHaveAttribute("aria-current", "page");

    await user.click(
      within(navigation).getByRole("button", {
        name: "Previous page",
      }),
    );

    expect(page1).not.toHaveAttribute("aria-current");
    expect(page2).toHaveAttribute("aria-current", "page");
    expect(page3).not.toHaveAttribute("aria-current");
  });
});
