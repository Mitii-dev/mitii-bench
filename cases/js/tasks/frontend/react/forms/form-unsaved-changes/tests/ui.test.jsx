import { describe, it, expect, afterEach } from "vitest";
import { render, screen, cleanup, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App } from "../src/App.jsx";

describe("form-unsaved-changes", () => {
  afterEach(() => cleanup());

  it("warns before browser navigation when the form is modified", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByLabelText("Name"), "Alice");

    const event = new Event("beforeunload", {
      cancelable: true,
    });

    fireEvent(window, event);

    expect(event.defaultPrevented).toBe(true);
  });

  it("does not warn when the form is unchanged", () => {
    render(<App />);

    const event = new Event("beforeunload", {
      cancelable: true,
    });

    fireEvent(window, event);

    expect(event.defaultPrevented).toBe(false);
  });

  it("does not warn after saving changes", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByLabelText("Name"), "Alice");
    await user.click(screen.getByRole("button", { name: "Save" }));

    const event = new Event("beforeunload", {
      cancelable: true,
    });

    fireEvent(window, event);

    expect(event.defaultPrevented).toBe(false);
  });
});
