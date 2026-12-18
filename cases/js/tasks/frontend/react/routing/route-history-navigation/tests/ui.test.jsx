// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App } from "../src/App";

beforeEach(() => {
  window.history.replaceState({}, "", "/");
});

afterEach(() => {
  cleanup();
});

describe("Route History Navigation", () => {
  it("navigates between multiple pages and updates the URL", async () => {
    const user = userEvent.setup();

    render(<App />);

    expect(screen.getByRole("heading", { name: "Home" })).toBeTruthy();
    expect(window.location.pathname).toBe("/");

    await user.click(screen.getByRole("link", { name: "Dashboard" }));

    expect(
      await screen.findByRole("heading", { name: "Dashboard" }),
    ).toBeTruthy();
    expect(window.location.pathname).toBe("/dashboard");

    await user.click(screen.getByRole("link", { name: "Settings" }));

    expect(
      await screen.findByRole("heading", { name: "Settings" }),
    ).toBeTruthy();
    expect(window.location.pathname).toBe("/settings");
  });

  it("supports browser Back and Forward navigation", async () => {
    const user = userEvent.setup();

    render(<App />);

    await user.click(screen.getByRole("link", { name: "Dashboard" }));
    await screen.findByRole("heading", { name: "Dashboard" });

    await user.click(screen.getByRole("link", { name: "Settings" }));
    await screen.findByRole("heading", { name: "Settings" });

    window.history.back();

    await waitFor(() => {
      expect(window.location.pathname).toBe("/dashboard");
      expect(screen.getByRole("heading", { name: "Dashboard" })).toBeTruthy();
    });

    window.history.forward();

    await waitFor(() => {
      expect(window.location.pathname).toBe("/settings");
      expect(screen.getByRole("heading", { name: "Settings" })).toBeTruthy();
    });
  });
});
