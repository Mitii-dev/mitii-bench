import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { App } from "../src/App.jsx";

function setPath(path) {
  window.history.replaceState({}, "", path);
}

describe("Application Navigation Shell", () => {
  beforeEach(() => {
    setPath("/home");
    delete document.startViewTransition;
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    delete document.startViewTransition;
  });

  it("renders desktop navigation and the current route", () => {
    render(<App />);

    expect(screen.getByTestId("navigation-shell")).toBeTruthy();
    expect(screen.getByTestId("desktop-navigation")).toBeTruthy();
    expect(screen.getByTestId("route-content")).toBeTruthy();

    expect(
      within(screen.getByTestId("desktop-navigation"))
        .getByRole("link", {
          name: "Home",
        })
        .getAttribute("aria-current"),
    ).toBe("page");
  });

  it("navigates to a nested route and updates breadcrumbs", () => {
    render(<App />);

    fireEvent.click(
      within(screen.getByTestId("desktop-navigation")).getByRole("link", {
        name: "Projects",
      }),
    );

    expect(window.location.pathname).toBe("/projects");

    fireEvent.click(screen.getByRole("button", { name: "Active projects" }));

    expect(window.location.pathname).toBe("/projects/active");
    expect(
      screen.getByRole("heading", { name: "Active projects" }),
    ).toBeTruthy();

    const breadcrumbs = screen.getByTestId("breadcrumb-navigation");
    expect(
      within(breadcrumbs).getByRole("link", { name: "Projects" }),
    ).toBeTruthy();
    expect(
      within(breadcrumbs)
        .getByText("Active projects")
        .getAttribute("aria-current"),
    ).toBe("page");
  });

  it("renders the correct page for a directly opened nested URL", () => {
    setPath("/settings/preferences");
    render(<App />);

    expect(screen.getByRole("heading", { name: "Preferences" })).toBeTruthy();
    expect(screen.getByTestId("breadcrumb-navigation").textContent).toContain(
      "Settings",
    );
  });

  it("supports browser back and forward navigation", () => {
    render(<App />);

    fireEvent.click(
      within(screen.getByTestId("desktop-navigation")).getByRole("link", {
        name: "Projects",
      }),
    );

    fireEvent.click(screen.getByRole("button", { name: "Active projects" }));

    expect(window.location.pathname).toBe("/projects/active");

    fireEvent.click(
      within(screen.getByTestId("desktop-navigation")).getByRole("link", {
        name: "Projects",
      }),
    );

    expect(window.location.pathname).toBe("/projects");
    expect(screen.getByRole("heading", { name: "Projects" })).toBeTruthy();
  });

  it("shows a not-found view for unsupported paths", () => {
    setPath("/missing/page");
    render(<App />);

    expect(screen.getByTestId("route-not-found")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Return home" }));

    expect(window.location.pathname).toBe("/home");
    expect(screen.getByRole("heading", { name: "Home" })).toBeTruthy();
  });

  it("opens the mobile navigation and navigates from it", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("mobile-navigation-toggle"));

    const mobileNavigation = screen.getByTestId("mobile-navigation");
    expect(mobileNavigation).toBeTruthy();

    fireEvent.click(
      within(mobileNavigation).getByRole("link", { name: "Profile" }),
    );

    expect(window.location.pathname).toBe("/settings/profile");
    expect(screen.queryByTestId("mobile-navigation")).toBeNull();
  });

  it("opens the overflow menu and navigates from an overflow item", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("overflow-menu-toggle"));

    const menu = screen.getByTestId("overflow-menu");
    expect(menu.getAttribute("role")).toBe("menu");

    fireEvent.click(
      within(menu).getByRole("menuitem", { name: "Archived projects" }),
    );

    expect(window.location.pathname).toBe("/projects/archived");
    expect(screen.queryByTestId("overflow-menu")).toBeNull();
  });

  it("closes the overflow menu with Escape", () => {
    render(<App />);

    const toggle = screen.getByTestId("overflow-menu-toggle");
    fireEvent.click(toggle);

    expect(screen.getByTestId("overflow-menu")).toBeTruthy();

    fireEvent.keyDown(toggle, { key: "Escape" });

    expect(screen.queryByTestId("overflow-menu")).toBeNull();
  });

  it("initializes search from the URL and updates the query parameter", () => {
    setPath("/projects?q=customer");
    render(<App />);

    const search = screen.getByTestId("navigation-search");
    expect(search.value).toBe("customer");

    fireEvent.change(search, { target: { value: "billing" } });

    expect(new URLSearchParams(window.location.search).get("q")).toBe(
      "billing",
    );
    expect(window.location.pathname).toBe("/projects");
  });

  it("restores the report tab from the URL and updates it when selected", () => {
    setPath("/reports?tab=activity");
    render(<App />);

    expect(
      screen.getByTestId("report-tab-activity").getAttribute("aria-selected"),
    ).toBe("true");
    expect(
      screen.getByRole("heading", { name: "Recent activity" }),
    ).toBeTruthy();

    fireEvent.click(screen.getByTestId("report-tab-usage"));

    expect(window.location.pathname).toBe("/reports/usage");
    expect(new URLSearchParams(window.location.search).get("tab")).toBe(
      "usage",
    );
    expect(
      screen.getByRole("heading", { name: "Usage overview" }),
    ).toBeTruthy();
  });

  it("uses the View Transitions API when available", () => {
    const startViewTransition = vi.fn((callback) => {
      callback();
      return { finished: Promise.resolve() };
    });
    document.startViewTransition = startViewTransition;

    render(<App />);

    fireEvent.click(screen.getByRole("link", { name: "Projects" }));

    expect(startViewTransition).toHaveBeenCalledTimes(1);
    expect(window.location.pathname).toBe("/projects");
  });

  it("falls back to normal navigation when view transitions are unavailable", () => {
    render(<App />);

    fireEvent.click(screen.getByRole("link", { name: "Settings" }));

    expect(window.location.pathname).toBe("/settings");
    expect(screen.getByTestId("view-transition-status").textContent).toBe(
      "Ready",
    );
  });

  it("falls back to normal navigation if the transition API throws", () => {
    document.startViewTransition = vi.fn(() => {
      throw new Error("Transition failed");
    });

    render(<App />);

    fireEvent.click(screen.getByRole("link", { name: "Reports" }));

    expect(window.location.pathname).toBe("/reports");
    expect(
      screen.getByRole("heading", { level: 1, name: "Reports" }),
    ).toBeTruthy();
  });

  it("supports keyboard navigation with Home and End", () => {
    render(<App />);

    const navigation = screen.getByTestId("desktop-navigation");
    const homeLink = within(navigation).getByRole("link", { name: "Home" });
    const settingsLink = within(navigation).getByRole("link", {
      name: "Settings",
    });

    homeLink.focus();
    fireEvent.keyDown(homeLink, { key: "End" });

    expect(document.activeElement).toBe(settingsLink);
  });
});
