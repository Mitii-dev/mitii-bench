import { describe, it, expect, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import HomePage from "../app/page.jsx";

afterEach(() => cleanup());

describe("accessible toggle switch keyboard interaction", () => {
  it("toggles its checked state using Space", async () => {
    const user = userEvent.setup();

    render(<HomePage />);

    const toggle = screen.getByRole("switch", {
      name: "Enable notifications",
    });

    expect(toggle).not.toBeChecked();

    toggle.focus();
    await user.keyboard(" ");

    expect(toggle).toBeChecked();

    await user.keyboard(" ");

    expect(toggle).not.toBeChecked();
  });
});
