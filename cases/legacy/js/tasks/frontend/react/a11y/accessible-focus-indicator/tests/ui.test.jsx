import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App } from "../src/App.jsx";

afterEach(cleanup);

function getFocusStyles(element) {
  const styles = window.getComputedStyle(element);

  return {
    outlineStyle: styles.outlineStyle,
    outlineWidth: styles.outlineWidth,
    outlineColor: styles.outlineColor,
    boxShadow: styles.boxShadow,
    borderStyle: styles.borderStyle,
    borderWidth: styles.borderWidth,
    borderColor: styles.borderColor,
    backgroundColor: styles.backgroundColor,
  };
}

function hasVisibleFocusChange(before, after) {
  return (
    (after.outlineStyle !== "none" && after.outlineWidth !== "0px") ||
    (after.boxShadow !== "none" && after.boxShadow !== "") ||
    after.borderStyle !== before.borderStyle ||
    after.borderWidth !== before.borderWidth ||
    after.borderColor !== before.borderColor ||
    after.backgroundColor !== before.backgroundColor
  );
}

describe("accessible focus indicators", () => {
  it("visually distinguishes controls when reached by keyboard", async () => {
    const user = userEvent.setup();
    render(<App />);

    const controls = [screen.getByRole("link"), screen.getByRole("button")];

    for (const control of controls) {
      const before = getFocusStyles(control);

      await user.tab();

      expect(control).toHaveFocus();

      const after = getFocusStyles(control);

      expect(hasVisibleFocusChange(before, after)).toBe(true);
    }
  });
});
