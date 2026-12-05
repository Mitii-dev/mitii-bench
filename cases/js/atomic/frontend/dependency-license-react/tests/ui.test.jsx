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

function auditInventory(inventory) {
  fireEvent.change(screen.getByTestId("dependency-inventory"), {
    target: { value: JSON.stringify(inventory, null, 2) },
  });

  fireEvent.click(screen.getByTestId("audit-dependencies"));
}

function getCount(testId) {
  return screen.getByTestId(testId).textContent;
}

describe("Dependency License Audit UI", () => {
  it("renders the sample inventory and initial classification summary", () => {
    render(<App />);

    expect(screen.getByTestId("dependency-license-audit")).toBeTruthy();
    expect(getCount("total-count")).toBe("6");
    expect(getCount("allowed-count")).toBe("3");
    expect(getCount("review-count")).toBe("1");
    expect(getCount("prohibited-count")).toBe("1");
    expect(getCount("unknown-count")).toBe("1");
    expect(screen.getByTestId("policy-conflicts").textContent).toContain(
      "2 conflicts",
    );
  });

  it("classifies a newly submitted dependency inventory", () => {
    render(<App />);

    auditInventory([
      { name: "safe-lib", version: "1.0.0", license: "ISC" },
      { name: "copyleft-lib", version: "2.0.0", license: "AGPL-3.0-only" },
      { name: "review-lib", version: "3.0.0", license: "EPL-2.0" },
    ]);

    expect(getCount("total-count")).toBe("3");
    expect(getCount("allowed-count")).toBe("1");
    expect(getCount("review-count")).toBe("1");
    expect(getCount("prohibited-count")).toBe("1");
    expect(getCount("unknown-count")).toBe("0");
  });

  it("evaluates OR expressions using the least restrictive option", () => {
    render(<App />);

    auditInventory([
      {
        name: "dual-license",
        version: "1.0.0",
        license: "GPL-3.0-only OR MIT",
      },
      {
        name: "review-choice",
        version: "1.0.0",
        license: "MPL-2.0 OR GPL-3.0-only",
      },
    ]);

    const rows = screen.getAllByTestId("dependency-row");

    expect(within(rows[0]).getByTestId("dependency-status").textContent).toBe(
      "Allowed",
    );
    expect(within(rows[1]).getByTestId("dependency-status").textContent).toBe(
      "Review",
    );
  });

  it("evaluates AND expressions using the most restrictive license", () => {
    render(<App />);

    auditInventory([
      {
        name: "combined-license",
        version: "1.0.0",
        license: "MIT AND GPL-3.0-only",
      },
      {
        name: "review-combination",
        version: "1.0.0",
        license: "MIT AND MPL-2.0",
      },
    ]);

    const rows = screen.getAllByTestId("dependency-row");

    expect(within(rows[0]).getByTestId("dependency-status").textContent).toBe(
      "Prohibited",
    );
    expect(within(rows[1]).getByTestId("dependency-status").textContent).toBe(
      "Review",
    );
  });

  it("supports parentheses and operator precedence in SPDX expressions", () => {
    render(<App />);

    auditInventory([
      {
        name: "expression-lib",
        version: "1.0.0",
        license: "MIT AND (GPL-3.0-only OR Apache-2.0)",
      },
    ]);

    const row = screen.getByTestId("dependency-row");

    expect(within(row).getByTestId("dependency-status").textContent).toBe(
      "Allowed",
    );
  });

  it("classifies unknown and invalid license expressions as Unknown", () => {
    render(<App />);

    auditInventory([
      { name: "custom-lib", version: "1.0.0", license: "Custom-License-1.0" },
      { name: "invalid-lib", version: "1.0.0", license: "MIT OR" },
    ]);

    expect(getCount("unknown-count")).toBe("2");
    expect(getCount("policy-conflicts")).toContain("2 conflicts");
  });

  it("filters the inventory to policy conflicts and unknown licenses", () => {
    render(<App />);

    const filters = screen.getAllByTestId("license-filter");

    fireEvent.click(
      filters.find((button) => button.textContent === "Conflicts"),
    );

    expect(screen.getAllByTestId("dependency-row")).toHaveLength(2);

    fireEvent.click(
      screen
        .getAllByTestId("license-filter")
        .find((button) => button.textContent === "Unknown"),
    );

    const rows = screen.getAllByTestId("dependency-row");

    expect(rows).toHaveLength(1);
    expect(within(rows[0]).getByTestId("dependency-name").textContent).toBe(
      "unknown-tool",
    );
  });

  it("reports malformed JSON without replacing the previous audit", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("dependency-inventory"), {
      target: { value: "{invalid json" },
    });
    fireEvent.click(screen.getByTestId("audit-dependencies"));

    expect(screen.getByTestId("audit-error").textContent).toContain("JSON");
    expect(getCount("total-count")).toBe("6");
  });

  it("rejects invalid entries and duplicate dependency names", () => {
    render(<App />);

    auditInventory([
      { name: "missing-license", version: "1.0.0", license: "" },
    ]);

    expect(screen.getByTestId("audit-error").textContent).toContain(
      "non-empty name, version, and license",
    );

    auditInventory([
      { name: "duplicate-lib", version: "1.0.0", license: "MIT" },
      { name: "DUPLICATE-LIB", version: "2.0.0", license: "ISC" },
    ]);

    expect(screen.getByTestId("audit-error").textContent).toContain(
      "Duplicate dependency name",
    );
    expect(getCount("total-count")).toBe("6");
  });

  it("shows an empty state when the selected filter has no matches", () => {
    render(<App />);

    auditInventory([{ name: "safe-lib", version: "1.0.0", license: "MIT" }]);

    fireEvent.click(
      screen
        .getAllByTestId("license-filter")
        .find((button) => button.textContent === "Unknown"),
    );

    expect(screen.getByTestId("empty-filter-state").textContent).toContain(
      "No dependencies match this filter",
    );
  });
});
