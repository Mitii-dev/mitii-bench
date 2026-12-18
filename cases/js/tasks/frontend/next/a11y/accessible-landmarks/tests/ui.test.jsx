// @vitest-environment jsdom

import { describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import Page from "../app/page.jsx";

describe("Accessible landmarks", () => {
  it("provides the required content within each landmark", () => {
    render(<Page />);

    const banner = screen.getByRole("banner");
    const navigation = screen.getByRole("navigation");
    const main = screen.getByRole("main");
    const complementary = screen.getByRole("complementary");


    expect(banner.textContent.trim()).not.toBe("");

    // Navigation contains accessible links.
    expect(within(navigation).getAllByRole("link").length).toBeGreaterThan(0);

    // Main contains at least one heading.
    expect(within(main).getAllByRole("heading").length).toBeGreaterThan(0);

    expect(main.textContent.trim()).not.toBe("");

    // Complementary contains supporting information.
    expect(complementary.textContent.trim()).not.toBe("");
  });
});
