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

function generatePlan(migrations) {
  fireEvent.change(screen.getByTestId("migration-input"), {
    target: { value: JSON.stringify(migrations, null, 2) },
  });

  fireEvent.click(screen.getByTestId("generate-plan"));
}

function migration(id, dependsOn = [], extra = {}) {
  return {
    id,
    description: `Migration ${id}`,
    dependsOn,
    operation: "ALTER_TABLE",
    ...extra,
  };
}

function getOrderedIds() {
  return screen.getAllByTestId("step-id").map((element) => element.textContent);
}

describe("Database Migration Planner", () => {
  it("orders migrations after all their dependencies", () => {
    render(<App />);

    generatePlan([
      migration("add-index", ["create-table"]),
      migration("create-table"),
      migration("backfill", ["create-table"]),
      migration("cleanup", ["add-index", "backfill"]),
    ]);

    expect(getOrderedIds()).toEqual([
      "create-table",
      "add-index",
      "backfill",
      "cleanup",
    ]);
  });

  it("preserves input order when multiple migrations are eligible", () => {
    render(<App />);

    generatePlan([
      migration("first"),
      migration("second"),
      migration("third", ["first"]),
      migration("fourth", ["second"]),
    ]);

    expect(getOrderedIds()).toEqual(["first", "second", "third", "fourth"]);
  });

  it("classifies all four risk combinations", () => {
    render(<App />);

    generatePlan([
      migration("safe"),
      migration("destructive", [], { destructive: true }),
      migration("irreversible", [], { irreversible: true }),
      migration("both", [], {
        destructive: true,
        irreversible: true,
      }),
    ]);

    const risks = screen
      .getAllByTestId("risk-indicator")
      .map((element) => element.textContent);

    expect(risks).toEqual([
      "Safe",
      "Destructive",
      "Irreversible",
      "Destructive & Irreversible",
    ]);

    expect(screen.getByTestId("safe-count").textContent).toBe("1");
    expect(screen.getByTestId("risky-count").textContent).toBe("3");
    expect(screen.getByTestId("total-migrations").textContent).toBe("4");
  });

  it("defaults omitted risk flags to safe", () => {
    render(<App />);

    generatePlan([migration("create-table")]);

    expect(screen.getByTestId("risk-indicator").textContent).toBe("Safe");
    expect(screen.getByTestId("safe-count").textContent).toBe("1");
    expect(screen.getByTestId("risky-count").textContent).toBe("0");
  });

  it("rejects invalid JSON", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("migration-input"), {
      target: { value: "[invalid" },
    });
    fireEvent.click(screen.getByTestId("generate-plan"));

    expect(screen.getByTestId("migration-error").textContent).toContain(
      "Invalid JSON",
    );
    expect(screen.queryByTestId("execution-plan")).toBeNull();
  });

  it("rejects non-array input", () => {
    render(<App />);

    generatePlan({ id: "not-an-array" });

    expect(screen.getByTestId("migration-error").textContent).toContain(
      "must be a JSON array",
    );
  });

  it("rejects duplicate migration IDs", () => {
    render(<App />);

    generatePlan([migration("create-table"), migration("create-table")]);

    expect(screen.getByTestId("migration-error").textContent).toContain(
      'Duplicate migration ID "create-table"',
    );
  });

  it("rejects dependencies that do not exist", () => {
    render(<App />);

    generatePlan([migration("add-index", ["missing-table"])]);

    expect(screen.getByTestId("migration-error").textContent).toContain(
      'depends on missing migration "missing-table"',
    );
  });

  it("rejects self-dependencies", () => {
    render(<App />);

    generatePlan([migration("create-table", ["create-table"])]);

    expect(screen.getByTestId("migration-error").textContent).toContain(
      "cannot depend on itself",
    );
  });

  it("detects dependency cycles and does not show a partial plan", () => {
    render(<App />);

    generatePlan([
      migration("first", ["third"]),
      migration("second", ["first"]),
      migration("third", ["second"]),
    ]);

    expect(screen.getByTestId("migration-error").textContent).toContain(
      "Dependency cycle detected",
    );
    expect(screen.queryByTestId("execution-plan")).toBeNull();
    expect(screen.queryByTestId("plan-summary")).toBeNull();
  });

  it("rejects duplicate dependencies within a migration", () => {
    render(<App />);

    generatePlan([
      migration("create-table"),
      migration("add-index", ["create-table", "create-table"]),
    ]);

    expect(screen.getByTestId("migration-error").textContent).toContain(
      "contains duplicate dependencies",
    );
  });

  it("rejects invalid risk flag types", () => {
    render(<App />);

    generatePlan([migration("drop-table", [], { destructive: "yes" })]);

    expect(screen.getByTestId("migration-error").textContent).toContain(
      "invalid destructive flag",
    );
  });

  it("rejects missing required fields", () => {
    render(<App />);

    generatePlan([
      {
        id: "create-table",
        dependsOn: [],
        operation: "CREATE_TABLE",
      },
    ]);

    expect(screen.getByTestId("migration-error").textContent).toContain(
      'Migration "create-table" must have a description',
    );
  });

  it("clears a previous error after a valid plan is generated", () => {
    render(<App />);

    generatePlan([migration("add-index", ["missing-table"])]);

    expect(screen.getByTestId("migration-error")).toBeTruthy();

    generatePlan([
      migration("create-table"),
      migration("add-index", ["create-table"]),
    ]);

    expect(screen.queryByTestId("migration-error")).toBeNull();
    expect(screen.getByTestId("execution-plan")).toBeTruthy();
    expect(getOrderedIds()).toEqual(["create-table", "add-index"]);
  });

  it("handles an empty migration array", () => {
    render(<App />);

    generatePlan([]);

    expect(screen.getByTestId("total-migrations").textContent).toBe("0");
    expect(screen.getByTestId("safe-count").textContent).toBe("0");
    expect(screen.getByTestId("risky-count").textContent).toBe("0");
    expect(screen.getByText("No migrations to execute.")).toBeTruthy();
  });

  it("shows dependencies for each migration", () => {
    render(<App />);

    generatePlan([
      migration("create-table"),
      migration("add-index", ["create-table"]),
    ]);

    const rows = screen.getAllByTestId("migration-step");

    expect(within(rows[0]).getByTestId("step-dependencies").textContent).toBe(
      "None",
    );

    expect(within(rows[1]).getByTestId("step-dependencies").textContent).toBe(
      "create-table",
    );
  });
});
