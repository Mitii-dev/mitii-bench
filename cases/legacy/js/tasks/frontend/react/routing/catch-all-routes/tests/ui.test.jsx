import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App } from "../src/App";

beforeEach(() => {
  window.history.replaceState({}, "", "/");
});

afterEach(() => {
  cleanup();
});

function getRenderedSegments() {
  const segmentList = screen.getByTestId("route-segments");

  return within(segmentList)
    .getAllByTestId("route-segment")
    .map((element) => element.textContent.trim());
}

describe("Catch-All Routes", () => {
  it("extracts all nested URL segments in their original order", () => {
    window.history.replaceState({}, "", "/docs/guides/routing/nested-routes");

    render(<App />);

    expect(screen.getByTestId("documentation-page")).toBeTruthy();

    expect(getRenderedSegments()).toEqual([
      "guides",
      "routing",
      "nested-routes",
    ]);
  });

  it("updates the segment list when navigating to another documentation route", async () => {
    const user = userEvent.setup();

    window.history.replaceState({}, "", "/docs/guides/routing/nested-routes");

    render(<App />);

    expect(getRenderedSegments()).toEqual([
      "guides",
      "routing",
      "nested-routes",
    ]);

    await user.click(screen.getByRole("link", { name: "API Components" }));

    expect(await screen.findByTestId("documentation-page")).toBeTruthy();

    expect(getRenderedSegments()).toEqual(["api", "components"]);
  });

  it("supports directly loading a documentation URL with one segment", () => {
    window.history.replaceState({}, "", "/docs/getting-started");

    render(<App />);

    expect(screen.getByTestId("documentation-page")).toBeTruthy();

    expect(getRenderedSegments()).toEqual(["getting-started"]);
  });

  it("supports directly loading another nested documentation URL", () => {
    window.history.replaceState({}, "", "/docs/api/components");

    render(<App />);

    expect(screen.getByTestId("documentation-page")).toBeTruthy();

    expect(getRenderedSegments()).toEqual(["api", "components"]);
  });
});
