import { afterEach, describe, expect, it } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { App } from "../src/App.jsx";

afterEach(() => {
  cleanup();
});

describe("Graph Structural Diff", () => {
  it("renders the graph comparison controls", () => {
    render(<App />);

    expect(
      screen.getByRole("combobox", { name: "Baseline version" }),
    ).toBeTruthy();

    expect(
      screen.getByRole("combobox", { name: "Comparison version" }),
    ).toBeTruthy();
  });

  it("defaults to comparing Version 1 with Version 2", () => {
    render(<App />);

    expect(
      screen.getByRole("combobox", { name: "Baseline version" }).value,
    ).toBe("v1");

    expect(
      screen.getByRole("combobox", { name: "Comparison version" }).value,
    ).toBe("v2");
  });

  it("prevents selecting the same graph version twice", () => {
    render(<App />);

    fireEvent.change(
      screen.getByRole("combobox", { name: "Baseline version" }),
      {
        target: { value: "v2" },
      },
    );

    const baseline = screen.getByRole("combobox", {
      name: "Baseline version",
    });
    const comparison = screen.getByRole("combobox", {
      name: "Comparison version",
    });

    expect(baseline.value).not.toBe(comparison.value);
  });

  it("summarizes added, removed, and modified nodes", () => {
    render(<App />);

    const summary = screen.getByRole("region", { name: "Change summary" });

    expect(
      within(summary).getByText("Added nodes").nextElementSibling.textContent,
    ).toBe("1");

    expect(
      within(summary).getByText("Removed nodes").nextElementSibling.textContent,
    ).toBe("1");

    expect(
      within(summary).getByText("Modified nodes").nextElementSibling
        .textContent,
    ).toBe("3");
  });

  it("summarizes added and modified edges", () => {
    render(<App />);

    const summary = screen.getByRole("region", { name: "Change summary" });

    expect(
      within(summary).getByText("Added edges").nextElementSibling.textContent,
    ).toBe("1");

    expect(
      within(summary).getByText("Removed edges").nextElementSibling.textContent,
    ).toBe("0");

    expect(
      within(summary).getByText("Modified edges").nextElementSibling
        .textContent,
    ).toBe("2");
  });

  it("reports modified node property values", () => {
    render(<App />);

    const summary = screen.getByRole("region", {
      name: "Change summary",
    });

    const propertyChanges = within(summary)
      .getAllByRole("listitem")
      .map((item) => item.textContent);

    expect(within(summary).getByText("API Gateway")).toBeTruthy();
    expect(propertyChanges).toContain("endpoint: /api → /v2/api");
    expect(propertyChanges).toContain("port: 8080 → 9090");
    expect(propertyChanges).toContain("provider: JWT → OAuth2");
  });

  it("renders the visual graph overlay and its legend", () => {
    render(<App />);

    const overlay = screen.getByRole("region", {
      name: "Graph diff overlay",
    });

    expect(
      within(overlay).getByRole("img", {
        name: "Graph comparison overlay",
      }),
    ).toBeTruthy();

    expect(within(overlay).getAllByText("Added").length).toBeGreaterThan(0);
    expect(within(overlay).getAllByText("Removed").length).toBeGreaterThan(0);
    expect(within(overlay).getAllByText("Modified").length).toBeGreaterThan(0);
    expect(within(overlay).getAllByText("Unchanged").length).toBeGreaterThan(0);
  });

  it("keeps removed and added nodes visible in the overlay", () => {
    render(<App />);

    const overlay = screen.getByRole("img", {
      name: "Graph comparison overlay",
    });

    expect(overlay.textContent).toContain("Legacy Service");
    expect(overlay.textContent).toContain("Notification Service");
  });

  it("recalculates the diff when the comparison version changes", () => {
    render(<App />);

    fireEvent.change(
      screen.getByRole("combobox", { name: "Comparison version" }),
      { target: { value: "v3" } },
    );

    const summary = screen.getByRole("region", { name: "Change summary" });

    expect(
      within(summary).getByText("Added nodes").nextElementSibling.textContent,
    ).toBe("2");

    expect(
      within(summary).getByText("Removed nodes").nextElementSibling.textContent,
    ).toBe("1");

    expect(
      within(summary).getByText("Modified nodes").nextElementSibling
        .textContent,
    ).toBe("4");

    expect(
      within(summary).getByText("Added edges").nextElementSibling.textContent,
    ).toBe("2");

    expect(
      within(summary).getByText("Removed edges").nextElementSibling.textContent,
    ).toBe("1");

    expect(
      within(summary).getByText("Modified edges").nextElementSibling
        .textContent,
    ).toBe("1");
  });

  it("recalculates the diff when the baseline version changes", () => {
    render(<App />);

    fireEvent.change(
      screen.getByRole("combobox", { name: "Baseline version" }),
      { target: { value: "v2" } },
    );

    const summary = screen.getByRole("region", { name: "Change summary" });

    expect(
      within(summary).getByText("Added nodes").nextElementSibling.textContent,
    ).toBe("1");

    expect(
      within(summary).getByText("Removed nodes").nextElementSibling.textContent,
    ).toBe("1");

    expect(
      within(summary).getByText("Modified nodes").nextElementSibling
        .textContent,
    ).toBe("3");
  });
});
