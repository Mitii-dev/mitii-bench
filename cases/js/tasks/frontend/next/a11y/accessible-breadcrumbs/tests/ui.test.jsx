import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import Page from "../app/page.jsx";

afterEach(cleanup);

describe("accessible breadcrumbs", () => {
  it("identifies the current page using aria-current", () => {
    render(<Page />);

    const breadcrumb = screen.getByRole("navigation", {
      name: /breadcrumb navigation/i,
    });

    const currentItems = breadcrumb.querySelectorAll('[aria-current="page"]');

    expect(currentItems).toHaveLength(1);

    const breadcrumbItems = within(breadcrumb).getAllByRole("listitem");
    const lastItem = breadcrumbItems[breadcrumbItems.length - 1];

    expect(lastItem.contains(currentItems[0])).toBe(true);
  });
});
