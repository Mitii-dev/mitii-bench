import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import DocumentationPage from "../app/docs/[...slug]/page";

function getRenderedSegments(slug) {
  const markup = renderToStaticMarkup(<DocumentationPage params={{ slug }} />);

  const document = new DOMParser().parseFromString(markup, "text/html");

  return Array.from(
    document.querySelectorAll(
      '[data-testid="route-segments"] [data-testid="route-segment"]',
    ),
    (element) => element.textContent.trim(),
  );
}

describe("Catch-All Routes", () => {
  it("renders all nested URL segments in their original order", () => {
    expect(getRenderedSegments(["guides", "routing", "nested-routes"])).toEqual(
      ["guides", "routing", "nested-routes"],
    );
  });

  it("renders a single URL segment", () => {
    expect(getRenderedSegments(["getting-started"])).toEqual([
      "getting-started",
    ]);
  });

  it("renders two URL segments", () => {
    expect(getRenderedSegments(["api", "components"])).toEqual([
      "api",
      "components",
    ]);
  });
});
