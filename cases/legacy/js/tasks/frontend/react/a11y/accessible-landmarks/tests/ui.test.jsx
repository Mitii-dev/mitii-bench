// @vitest-environment jsdom

import { describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import * as AppModule from "../src/App.jsx";

describe("Accessible landmarks", () => {
  it("provides the required content within each landmark", () => {
    const Page = AppModule.App ?? AppModule.default;
    render(<Page />);

    const banner = screen.getByRole("banner");
    const navigation = screen.getByRole("navigation");
    const main = screen.getByRole("main");
    const complementary = screen.getByRole("complementary");

    expect(banner.textContent.trim()).not.toBe("");

    expect(within(navigation).getAllByRole("link").length).toBeGreaterThan(0);

    expect(within(main).getAllByRole("heading").length).toBeGreaterThan(0);

    expect(main.textContent.trim()).not.toBe("");
    expect(complementary.textContent.trim()).not.toBe("");
  });
});
