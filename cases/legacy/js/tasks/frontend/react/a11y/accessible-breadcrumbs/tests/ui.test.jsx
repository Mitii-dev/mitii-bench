import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { App } from "../src/App.jsx";

afterEach(cleanup);

describe("accessible breadcrumbs", () => {
  it("identifies the current page using aria-current", () => {
    const { container } = render(<App />);

    const breadcrumb = container.querySelector("nav");
    expect(breadcrumb).not.toBeNull();

    const currentItems = breadcrumb.querySelectorAll('[aria-current="page"]');

    expect(currentItems).toHaveLength(1);

    const lastItem = breadcrumb.querySelector("ol > li:last-child");

    expect(lastItem.contains(currentItems[0])).toBe(true);
  });
});
