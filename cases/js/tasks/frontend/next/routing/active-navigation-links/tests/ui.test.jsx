// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";

const { mockUsePathname } = vi.hoisted(() => ({
  mockUsePathname: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  usePathname: mockUsePathname,
}));

import Navigation from "../app/components/Navigation";

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("Active Navigation Links", () => {
  it("marks Home as active on the home route", () => {
    mockUsePathname.mockReturnValue("/");

    render(<Navigation />);

    expect(screen.getByTestId("home-link").getAttribute("aria-current")).toBe(
      "page",
    );

    expect(
      screen.getByTestId("dashboard-link").hasAttribute("aria-current"),
    ).toBe(false);
  });

  it("marks Dashboard as active on the dashboard route", () => {
    mockUsePathname.mockReturnValue("/dashboard");

    render(<Navigation />);

    expect(
      screen.getByTestId("dashboard-link").getAttribute("aria-current"),
    ).toBe("page");

    expect(screen.getByTestId("home-link").hasAttribute("aria-current")).toBe(
      false,
    );
  });

  it("updates the active link when the route changes", () => {
    mockUsePathname.mockReturnValue("/");

    const { rerender } = render(<Navigation />);

    expect(screen.getByTestId("home-link").getAttribute("aria-current")).toBe(
      "page",
    );

    mockUsePathname.mockReturnValue("/dashboard");
    rerender(<Navigation />);

    expect(
      screen.getByTestId("dashboard-link").getAttribute("aria-current"),
    ).toBe("page");

    expect(screen.getByTestId("home-link").hasAttribute("aria-current")).toBe(
      false,
    );
  });
});
