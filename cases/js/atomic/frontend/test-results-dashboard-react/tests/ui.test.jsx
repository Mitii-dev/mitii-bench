import { afterEach, describe, expect, it } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { App } from "../src/App.jsx";

afterEach(() => {
  cleanup();
});

describe("Test Results Dashboard", () => {
  it("renders the dashboard and its main sections", () => {
    render(<App />);

    expect(screen.getByTestId("test-results-dashboard")).toBeInTheDocument();
    expect(screen.getByTestId("run-history")).toBeInTheDocument();
    expect(screen.getByTestId("flaky-tests")).toBeInTheDocument();
    expect(screen.getByTestId("suite-sharding")).toBeInTheDocument();
    expect(screen.getByTestId("step-recording")).toBeInTheDocument();
    expect(screen.getByTestId("selector-inspection")).toBeInTheDocument();
    expect(screen.getByTestId("visual-regression")).toBeInTheDocument();
    expect(screen.getByTestId("performance-signals")).toBeInTheDocument();
    expect(screen.getByTestId("accessibility-signals")).toBeInTheDocument();
    expect(screen.getByTestId("release-readiness")).toBeInTheDocument();
  });

  it("displays run history and selects a run for inspection", () => {
    render(<App />);

    const history = screen.getByTestId("run-history");

    expect(within(history).getByText("RUN-501")).toBeInTheDocument();
    expect(within(history).getByText("RUN-500")).toBeInTheDocument();
    expect(within(history).getByText("RUN-499")).toBeInTheDocument();

    fireEvent.click(within(history).getByRole("button", { name: /RUN-500/ }));

    expect(screen.getByTestId("selected-run-details")).toHaveTextContent(
      "RUN-500",
    );
    expect(screen.getByTestId("run-test-results")).toHaveTextContent(
      "inventory reservation",
    );
  });

  it("shows test execution outcomes and failure details", () => {
    render(<App />);

    const results = screen.getByTestId("run-test-results");

    expect(results).toHaveTextContent("checkout completes payment");
    expect(results).toHaveTextContent("Passed");
    expect(results).toHaveTextContent("Failed");
    expect(results).toHaveTextContent("Skipped");
    expect(results).toHaveTextContent(
      "Expected HTTP 200 but received HTTP 503.",
    );
  });

  it("identifies tests with both passing and failing outcomes as flaky", () => {
    render(<App />);

    const flakySection = screen.getByTestId("flaky-tests");

    expect(
      within(flakySection).getByText("checkout completes payment"),
    ).toBeInTheDocument();
    expect(
      within(flakySection).getByText("inventory reservation"),
    ).toBeInTheDocument();
    expect(
      within(flakySection).getByText("cart recalculation"),
    ).toBeInTheDocument();

    expect(within(flakySection).getAllByText("Flaky").length).toBeGreaterThan(
      0,
    );
    expect(flakySection).toHaveTextContent("2 passed");
    expect(flakySection).toHaveTextContent("1 failed");
  });

  it("recalculates shard assignments when the shard count changes", () => {
    render(<App />);

    const shardList = screen.getByTestId("shard-list");

    expect(within(shardList).getAllByTestId("shard-item")).toHaveLength(3);

    fireEvent.change(screen.getByTestId("shard-count"), {
      target: { value: "4" },
    });

    expect(within(shardList).getAllByTestId("shard-item")).toHaveLength(4);
  });

  it("assigns every test to exactly one shard", () => {
    render(<App />);

    const shardList = screen.getByTestId("shard-list");
    const shardItems = within(shardList).getAllByTestId("shard-item");

    const assignedTests = shardItems.flatMap((shard) =>
      Array.from(shard.querySelectorAll("div"))
        .filter((element) => element.children.length === 0)
        .map((element) => element.textContent.trim())
        .filter(Boolean),
    );

    expect(assignedTests).toContain("checkout completes payment");
    expect(assignedTests).toContain("inventory reservation");
    expect(assignedTests).toContain("shipping estimate");
    expect(assignedTests).toHaveLength(12);
  });

  it("records an execution step and preserves existing steps", () => {
    render(<App />);

    const recordedSteps = screen.getByTestId("recorded-steps");

    expect(recordedSteps).toHaveTextContent("Initialize test environment");

    fireEvent.change(screen.getByTestId("step-input"), {
      target: { value: "Submit checkout form" },
    });

    fireEvent.click(screen.getByTestId("record-step-button"));

    expect(recordedSteps).toHaveTextContent("Initialize test environment");
    expect(recordedSteps).toHaveTextContent("Load checkout fixture");
    expect(recordedSteps).toHaveTextContent("Submit checkout form");
    expect(screen.getByTestId("step-input")).toHaveValue("");
  });

  it("rejects an empty execution step", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("record-step-button"));

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Enter a step description before recording.",
    );
    expect(screen.getByTestId("recorded-steps")).not.toHaveTextContent(
      "undefined",
    );
  });

  it("finds a known selector and displays its match information", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("selector-input"), {
      target: { value: '[data-testid="checkout-submit"]' },
    });

    fireEvent.click(screen.getByTestId("inspect-selector-button"));

    const result = screen.getByTestId("selector-result");

    expect(result).toHaveTextContent("Passed");
    expect(result).toHaveTextContent("Checkout submit button");
    expect(result).toHaveTextContent("Match count: 1");
  });

  it("reports an unknown selector with zero matches", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("selector-input"), {
      target: { value: ".missing-element" },
    });

    fireEvent.click(screen.getByTestId("inspect-selector-button"));

    const result = screen.getByTestId("selector-result");

    expect(result).toHaveTextContent("Failed");
    expect(result).toHaveTextContent("Match count: 0");
    expect(result).toHaveTextContent(
      "No matching element in the inspection fixtures.",
    );
  });

  it("validates an empty selector", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("selector-input"), {
      target: { value: "   " },
    });

    fireEvent.click(screen.getByTestId("inspect-selector-button"));

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Enter a CSS selector to inspect.",
    );
    expect(screen.queryByTestId("selector-result")).not.toBeInTheDocument();
  });

  it("displays visual differences and accepts a current snapshot", () => {
    render(<App />);

    expect(screen.getByTestId("visual-diff-count")).toHaveTextContent(
      "3 visual differences detected",
    );

    const visualSection = screen.getByTestId("visual-regression");

    fireEvent.click(
      within(visualSection).getAllByTestId("accept-snapshot-button")[0],
    );

    expect(screen.getByTestId("visual-diff-count")).toHaveTextContent(
      "1 visual differences detected",
    );
  });

  it("displays performance values and budget statuses", () => {
    render(<App />);

    const performance = screen.getByTestId("performance-signals");

    expect(performance).toHaveTextContent("Largest Contentful Paint");
    expect(performance).toHaveTextContent("Budget: 2500 ms");
    expect(performance).toHaveTextContent("Cumulative Layout Shift");
    expect(performance).toHaveTextContent("Interaction to Next Paint");
    expect(performance).toHaveTextContent("Failed");
    expect(performance).toHaveTextContent("Passed");
  });

  it("displays accessibility findings and critical finding count", () => {
    render(<App />);

    const accessibility = screen.getByTestId("accessibility-signals");

    expect(accessibility).toHaveTextContent("Critical");
    expect(accessibility).toHaveTextContent("Serious");
    expect(accessibility).toHaveTextContent("Moderate");
    expect(screen.getByTestId("critical-finding-count")).toHaveTextContent(
      "1 unresolved critical findings",
    );
  });

  it("blocks release when quality gates are not satisfied", () => {
    render(<App />);

    const readiness = screen.getByTestId("release-readiness");
    const reasons = screen.getByTestId("readiness-reasons");

    expect(readiness).toHaveTextContent("Release blocked");
    expect(reasons).toHaveTextContent("The latest test run contains failures.");
    expect(reasons).toHaveTextContent("flaky tests require investigation.");
    expect(reasons).toHaveTextContent("visual differences remain unreviewed.");
    expect(reasons).toHaveTextContent("performance budgets are exceeded.");
    expect(reasons).toHaveTextContent(
      "unresolved critical accessibility finding(s) remain.",
    );
  });
});
