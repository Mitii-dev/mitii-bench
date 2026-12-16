// @vitest-environment jsdom

import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App } from "../src/App";

afterEach(() => {
  cleanup();
  window.history.replaceState({}, "", "/");
});

describe("Active Navigation Links", () => {
  it("identifies Home as active on the home route", () => {
    render(<App />);

    expect(screen.getByTestId("home-link").getAttribute("aria-current")).toBe(
      "page",
    );

    expect(
      screen.getByTestId("dashboard-link").hasAttribute("aria-current"),
    ).toBe(false);
  });

  it("updates the active link when navigating to Dashboard", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByTestId("dashboard-link"));

    expect(
      screen.getByTestId("dashboard-link").getAttribute("aria-current"),
    ).toBe("page");

    expect(screen.getByTestId("home-link").hasAttribute("aria-current")).toBe(
      false,
    );
  });

  it("identifies Dashboard as active when loaded directly", () => {
    window.history.replaceState({}, "", "/dashboard");

    render(<App />);

    expect(
      screen.getByTestId("dashboard-link").getAttribute("aria-current"),
    ).toBe("page");

    expect(screen.getByTestId("home-link").hasAttribute("aria-current")).toBe(
      false,
    );
  });
});
