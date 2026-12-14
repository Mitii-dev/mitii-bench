import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "@testing-library/react";
import Page from "../app/page.jsx";

afterEach(() => {
  cleanup();
});

describe("accessible heading hierarchy", () => {
  it("uses exactly one top-level heading", () => {
    const { container } = render(<Page />);

    const headings = Array.from(
      container.querySelectorAll("h1, h2, h3, h4, h5, h6"),
    );

    const topLevelHeadings = headings.filter(
      (heading) => heading.tagName === "H1",
    );

    expect(topLevelHeadings).toHaveLength(1);
    expect(headings[0]?.tagName).toBe("H1");
    expect(headings.length).toBeGreaterThan(1);
  });

  it("does not skip heading levels when moving into deeper sections", () => {
    const { container } = render(<Page />);

    const headings = Array.from(
      container.querySelectorAll("h1, h2, h3, h4, h5, h6"),
    );

    const levels = headings.map((heading) =>
      Number(heading.tagName.substring(1)),
    );

    for (let index = 1; index < levels.length; index++) {
      expect(levels[index]).toBeLessThanOrEqual(levels[index - 1] + 1);
    }
  });
});
