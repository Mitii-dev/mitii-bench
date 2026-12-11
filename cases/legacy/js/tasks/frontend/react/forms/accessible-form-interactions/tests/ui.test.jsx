import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App } from "../src/App.jsx";

afterEach(() => cleanup());

describe("accessible form interactions", () => {
  it("associates validation errors with their inputs", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("button", { name: /submit/i }));

    const fields = [
      screen.getByRole("textbox", { name: "Name" }),
      screen.getByRole("textbox", { name: "Email" }),
    ];

    for (const field of fields) {
      expect(field.getAttribute("aria-invalid")).toBe("true");

      const describedBy = field.getAttribute("aria-describedby");
      expect(describedBy).toBeTruthy();

      const error = document.getElementById(describedBy);
      expect(error).toBeTruthy();
      expect(error.textContent.trim()).not.toBe("");
    }
  });
});
