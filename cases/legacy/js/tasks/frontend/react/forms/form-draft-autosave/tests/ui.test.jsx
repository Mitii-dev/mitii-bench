import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App } from "../src/App";

describe("Form Draft Autosave", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    cleanup();
    localStorage.clear();
  });

  it("saves incomplete form values and restores them after remounting", async () => {
    const user = userEvent.setup();

    const { unmount } = render(<App />);

    await user.type(screen.getByLabelText("Name"), "Alex");
    await user.type(screen.getByLabelText("Email"), "alex@example.com");

    await waitFor(() => {
      expect(localStorage.length).toBeGreaterThan(0);
      expect(
        Object.values(localStorage).some(
          (value) =>
            value.includes("Alex") && value.includes("alex@example.com"),
        ),
      ).toBe(true);
    });

    unmount();
    render(<App />);

    expect(screen.getByLabelText("Name")).toHaveValue("Alex");
    expect(screen.getByLabelText("Email")).toHaveValue("alex@example.com");
  });
});
