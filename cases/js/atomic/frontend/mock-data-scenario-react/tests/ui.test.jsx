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

function generate() {
  fireEvent.click(screen.getByTestId("generate-mocks"));
}

function setValue(testId, value) {
  fireEvent.change(screen.getByTestId(testId), {
    target: { value },
  });
}

function setScenarios(scenarios) {
  setValue("scenarios-input", JSON.stringify(scenarios, null, 2));
}

function getDataset() {
  return screen.getAllByTestId("dataset-record").map((record) => {
    const text = record.textContent;
    const email = text.match(/user\d+-[a-f0-9]+@example\.test/)?.[0];
    const name = text.match(/#\d+ — (.+)/)?.[1];
    const role = text.match(/Role: (admin|editor|viewer)/)?.[1];
    const active = text.match(/Active: (true|false)/)?.[1];

    return { name, email, role, active };
  });
}

const scenarios = [
  {
    id: "list",
    name: "List records",
    method: "GET",
    path: "/api/items",
    status: 200,
    responseMode: "collection",
  },
  {
    id: "first",
    name: "First record",
    method: "GET",
    path: "/api/items/1",
    status: 200,
    responseMode: "first",
  },
  {
    id: "empty",
    name: "Empty response",
    method: "GET",
    path: "/api/items/empty",
    status: 200,
    responseMode: "empty",
  },
  {
    id: "error",
    name: "Error response",
    method: "GET",
    path: "/api/items/error",
    status: 503,
    responseMode: "error",
  },
];

describe("Deterministic Mock Scenario Builder", () => {
  it("generates the same dataset for the same seed and count", () => {
    render(<App />);

    setValue("seed-input", "stable-seed");
    setValue("record-count", "5");
    generate();

    const first = getDataset();

    setValue("seed-input", "another-seed");
    generate();

    setValue("seed-input", "stable-seed");
    generate();

    expect(getDataset()).toEqual(first);
  });

  it("generates different datasets for different seeds", () => {
    render(<App />);

    setValue("seed-input", "seed-alpha");
    generate();
    const first = getDataset();

    setValue("seed-input", "seed-beta");
    generate();
    const second = getDataset();

    expect(second).not.toEqual(first);
  });

  it("preserves existing records as a prefix when the count increases", () => {
    render(<App />);

    setValue("seed-input", "prefix-seed");
    setValue("record-count", "3");
    generate();

    const firstThree = getDataset();

    setValue("record-count", "6");
    generate();

    expect(getDataset().slice(0, 3)).toEqual(firstThree);
  });

  it("generates sequential IDs and unique email addresses", () => {
    render(<App />);

    setValue("record-count", "12");
    generate();

    const records = screen.getAllByTestId("dataset-record");
    const emails = getDataset().map((record) => record.email);

    expect(
      records.map((record) => record.textContent.match(/^#(\d+)/)?.[1]),
    ).toEqual(Array.from({ length: 12 }, (_, index) => String(index + 1)));

    expect(new Set(emails).size).toBe(12);
  });

  it("generates records with the required roles and boolean values", () => {
    render(<App />);

    setValue("record-count", "20");
    generate();

    const records = getDataset();

    records.forEach((record) => {
      expect(["admin", "editor", "viewer"]).toContain(record.role);
      expect(["true", "false"]).toContain(record.active);
      expect(record.email).toMatch(/^user\d+-[a-f0-9]{8}@example\.test$/);
    });
  });

  it("resolves all supported API response modes", () => {
    render(<App />);

    setScenarios(scenarios);
    setValue("record-count", "3");
    generate();

    const previews = screen.getAllByTestId("scenario-preview");
    expect(previews).toHaveLength(4);

    const collection = JSON.parse(
      within(previews[0]).getByTestId("scenario-response").textContent,
    );
    const first = JSON.parse(
      within(previews[1]).getByTestId("scenario-response").textContent,
    );
    const empty = JSON.parse(
      within(previews[2]).getByTestId("scenario-response").textContent,
    );
    const error = JSON.parse(
      within(previews[3]).getByTestId("scenario-response").textContent,
    );

    expect(collection).toHaveLength(3);
    expect(first).toEqual(collection[0]);
    expect(empty).toEqual([]);
    expect(error).toEqual({ error: "Mock scenario error" });
  });

  it("displays scenario method, path, status, and name", () => {
    render(<App />);

    setScenarios([scenarios[0]]);
    generate();

    const preview = screen.getByTestId("scenario-preview");

    expect(within(preview).getByTestId("scenario-name").textContent).toBe(
      "List records",
    );
    expect(within(preview).getByTestId("scenario-method").textContent).toBe(
      "GET",
    );
    expect(within(preview).getByTestId("scenario-path").textContent).toBe(
      "/api/items",
    );
    expect(within(preview).getByTestId("scenario-status").textContent).toBe(
      "200",
    );
  });

  it("rejects an empty seed", () => {
    render(<App />);

    setValue("seed-input", "   ");
    generate();

    expect(screen.getByTestId("generation-error").textContent).toContain(
      "Seed must not be empty",
    );
    expect(screen.queryByTestId("generation-results")).toBeNull();
  });

  it("rejects invalid record counts", () => {
    render(<App />);

    setValue("record-count", "101");
    generate();

    expect(screen.getByTestId("generation-error").textContent).toContain(
      "integer from 1 to 100",
    );

    setValue("record-count", "2.5");
    generate();

    expect(screen.getByTestId("generation-error").textContent).toContain(
      "integer from 1 to 100",
    );
  });

  it("rejects malformed scenario JSON", () => {
    render(<App />);

    setValue("scenarios-input", "[invalid");
    generate();

    expect(screen.getByTestId("generation-error").textContent).toContain(
      "Invalid scenario JSON",
    );
    expect(screen.queryByTestId("generation-results")).toBeNull();
  });

  it("rejects duplicate scenario IDs", () => {
    render(<App />);

    setScenarios([scenarios[0], { ...scenarios[1], id: scenarios[0].id }]);
    generate();

    expect(screen.getByTestId("generation-error").textContent).toContain(
      'Duplicate scenario ID "list"',
    );
  });

  it("rejects unsupported methods and response modes", () => {
    render(<App />);

    setScenarios([{ ...scenarios[0], method: "OPTIONS" }]);
    generate();

    expect(screen.getByTestId("generation-error").textContent).toContain(
      "unsupported HTTP method",
    );

    setScenarios([{ ...scenarios[0], responseMode: "random" }]);
    generate();

    expect(screen.getByTestId("generation-error").textContent).toContain(
      "unsupported response mode",
    );
  });

  it("rejects invalid paths and HTTP status codes", () => {
    render(<App />);

    setScenarios([{ ...scenarios[0], path: "api/items" }]);
    generate();

    expect(screen.getByTestId("generation-error").textContent).toContain(
      "absolute path",
    );

    setScenarios([{ ...scenarios[0], status: 700 }]);
    generate();

    expect(screen.getByTestId("generation-error").textContent).toContain(
      "invalid HTTP status",
    );
  });

  it("does not update generated results until the generate button is pressed", () => {
    render(<App />);

    setValue("seed-input", "original-seed");
    generate();

    const originalDataset = getDataset();

    setValue("seed-input", "edited-seed");

    expect(getDataset()).toEqual(originalDataset);

    generate();

    expect(getDataset()).not.toEqual(originalDataset);
  });

  it("clears a previous error after successful generation", () => {
    render(<App />);

    setValue("record-count", "0");
    generate();

    expect(screen.getByTestId("generation-error")).toBeTruthy();

    setValue("record-count", "3");
    generate();

    expect(screen.queryByTestId("generation-error")).toBeNull();
    expect(screen.getByTestId("generation-results")).toBeTruthy();
  });

  it("handles an empty scenario list", () => {
    render(<App />);

    setScenarios([]);
    generate();

    expect(screen.getByTestId("generation-results")).toBeTruthy();
    expect(screen.getByText("No scenarios defined.")).toBeTruthy();
    expect(screen.getAllByTestId("dataset-record")).toHaveLength(5);
  });
});
