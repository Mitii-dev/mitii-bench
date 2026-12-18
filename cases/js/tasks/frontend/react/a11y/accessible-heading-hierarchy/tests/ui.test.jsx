import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { App } from "../src/App.jsx";

afterEach(() => cleanup());

const expectedHeadings = [
  { testId: "page-title", tag: "H1" },
  { testId: "destinations-heading", tag: "H2" },
  { testId: "mountain-trails-heading", tag: "H3" },
  { testId: "travel-planning-heading", tag: "H2" },
  { testId: "when-to-go-heading", tag: "H3" },
];

describe("accessible heading hierarchy", () => {
  it("uses the required semantic heading level for each section", () => {
    render(<App />);

    const headings = expectedHeadings.map(({ testId, tag }) => {
      const element = screen.getByTestId(testId);

      expect(element.tagName).toBe(tag);

      return element;
    });

    expect(document.querySelectorAll("h1")).toHaveLength(1);
    expect(headings[0].tagName).toBe("H1");
  });

  it("preserves the required heading document order", () => {
    render(<App />);

    const headings = expectedHeadings.map(({ testId }) =>
      screen.getByTestId(testId),
    );

    for (let index = 1; index < headings.length; index++) {
      const position = headings[index - 1].compareDocumentPosition(
        headings[index],
      );

      expect(position & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    }
  });
});
