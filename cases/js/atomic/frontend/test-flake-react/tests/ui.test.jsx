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

function run(runId, tests) {
  return { runId, tests };
}

function passed(name) {
  return { name, status: "passed" };
}

function failed(name, errorMessage, errorType = "Error") {
  return {
    name,
    status: "failed",
    errorType,
    errorMessage,
  };
}

function analyze(runs) {
  fireEvent.change(screen.getByTestId("test-runs-input"), {
    target: { value: JSON.stringify(runs, null, 2) },
  });

  fireEvent.click(screen.getByTestId("analyze-runs"));
}

describe("Flaky Test Investigation Dashboard", () => {
  it("detects tests that pass and fail across repeated runs", () => {
    render(<App />);

    analyze([
      run("run-1", [passed("checkout"), failed("login", "Timed out")]),
      run("run-2", [failed("checkout", "Timed out"), passed("login")]),
      run("run-3", [passed("checkout"), passed("login")]),
    ]);

    expect(screen.getByTestId("flaky-count").textContent).toBe("2");
    expect(screen.getByTestId("consistently-failing-count").textContent).toBe(
      "0",
    );

    const rows = screen.getAllByTestId("test-result-row");
    const checkout = rows.find(
      (row) => within(row).getByTestId("test-name").textContent === "checkout",
    );

    expect(
      within(checkout).getByTestId("test-classification").textContent,
    ).toBe("Flaky");
    expect(within(checkout).getByTestId("observed-runs").textContent).toBe("3");
    expect(within(checkout).getByTestId("pass-count").textContent).toBe("2");
    expect(within(checkout).getByTestId("failure-count").textContent).toBe("1");
    expect(within(checkout).getByTestId("failure-rate").textContent).toBe(
      "33.3%",
    );
  });

  it("distinguishes consistently passing and consistently failing tests", () => {
    render(<App />);

    analyze([
      run("run-1", [
        passed("healthy-test"),
        failed("broken-test", "Database unavailable"),
      ]),
      run("run-2", [
        passed("healthy-test"),
        failed("broken-test", "Database unavailable"),
      ]),
    ]);

    const rows = screen.getAllByTestId("test-result-row");

    const healthy = rows.find(
      (row) =>
        within(row).getByTestId("test-name").textContent === "healthy-test",
    );

    const broken = rows.find(
      (row) =>
        within(row).getByTestId("test-name").textContent === "broken-test",
    );

    expect(within(healthy).getByTestId("test-classification").textContent).toBe(
      "Consistently passing",
    );

    expect(within(broken).getByTestId("test-classification").textContent).toBe(
      "Consistently failing",
    );

    expect(screen.getByTestId("consistently-failing-count").textContent).toBe(
      "1",
    );
  });

  it("does not count tests missing from a run as passing or failing", () => {
    render(<App />);

    analyze([
      run("run-1", [passed("intermittent")]),
      run("run-2", []),
      run("run-3", [failed("intermittent", "Connection lost")]),
    ]);

    const row = screen.getByTestId("test-result-row");

    expect(within(row).getByTestId("observed-runs").textContent).toBe("2");
    expect(within(row).getByTestId("pass-count").textContent).toBe("1");
    expect(within(row).getByTestId("failure-count").textContent).toBe("1");
    expect(within(row).getByTestId("failure-rate").textContent).toBe("50.0%");
    expect(within(row).getByTestId("test-classification").textContent).toBe(
      "Flaky",
    );
  });

  it("groups equivalent failures after trimming, whitespace collapsing, and case normalization", () => {
    render(<App />);

    analyze([
      run("run-1", [
        failed("test-a", "  Connection   REFUSED ", "NetworkError"),
      ]),
      run("run-2", [failed("test-b", "connection refused", "networkerror")]),
    ]);

    expect(screen.getByTestId("failure-group-count").textContent).toBe("1");

    const group = screen.getByTestId("failure-group");

    expect(within(group).getByTestId("group-occurrences").textContent).toBe(
      "2",
    );
    expect(within(group).getByTestId("affected-test-count").textContent).toBe(
      "2",
    );
    expect(within(group).getByTestId("affected-tests").textContent).toBe(
      "test-a, test-b",
    );
  });

  it("groups failures across different tests with the same signature", () => {
    render(<App />);

    analyze([
      run("run-1", [
        failed("login", "Request timed out", "TimeoutError"),
        failed("checkout", "Request timed out", "TimeoutError"),
      ]),
    ]);

    expect(screen.getByTestId("failure-group-count").textContent).toBe("1");

    const group = screen.getByTestId("failure-group");

    expect(within(group).getByTestId("group-occurrences").textContent).toBe(
      "2",
    );
    expect(within(group).getByTestId("affected-test-count").textContent).toBe(
      "2",
    );
  });

  it("does not use stack traces to distinguish failure signatures", () => {
    render(<App />);

    analyze([
      run("run-1", [
        {
          ...failed("test-a", "Cannot read property", "TypeError"),
          stackTrace: "at /project/a.js:10:4",
        },
      ]),
      run("run-2", [
        {
          ...failed("test-b", "Cannot read property", "TypeError"),
          stackTrace: "at /project/b.js:90:2",
        },
      ]),
    ]);

    expect(screen.getByTestId("failure-group-count").textContent).toBe("1");
    expect(
      within(screen.getByTestId("failure-group")).getByTestId(
        "group-occurrences",
      ).textContent,
    ).toBe("2");
  });

  it("sorts failure groups by occurrence count descending", () => {
    render(<App />);

    analyze([
      run("run-1", [
        failed("a", "Error alpha"),
        failed("b", "Error beta"),
        failed("c", "Error beta"),
      ]),
      run("run-2", [failed("a", "Error alpha"), failed("b", "Error beta")]),
    ]);

    const signatures = screen
      .getAllByTestId("failure-signature")
      .map((element) => element.textContent);

    expect(signatures).toEqual(["error: error beta", "error: error alpha"]);
  });

  it("rejects invalid JSON and hides previous analysis", () => {
    render(<App />);

    analyze([run("run-1", [passed("test-a")])]);

    expect(screen.getByTestId("analysis-results")).toBeTruthy();

    fireEvent.change(screen.getByTestId("test-runs-input"), {
      target: { value: "{invalid" },
    });
    fireEvent.click(screen.getByTestId("analyze-runs"));

    expect(screen.getByTestId("analysis-error").textContent).toContain(
      "Invalid JSON",
    );
    expect(screen.queryByTestId("analysis-results")).toBeNull();
  });

  it("rejects duplicate run IDs", () => {
    render(<App />);

    analyze([run("same-run", []), run("same-run", [])]);

    expect(screen.getByTestId("analysis-error").textContent).toContain(
      'Duplicate run ID "same-run"',
    );
  });

  it("rejects duplicate test names within a run", () => {
    render(<App />);

    analyze([run("run-1", [passed("duplicate"), passed("duplicate")])]);

    expect(screen.getByTestId("analysis-error").textContent).toContain(
      'Duplicate test "duplicate"',
    );
  });

  it("rejects unsupported statuses", () => {
    render(<App />);

    analyze([run("run-1", [{ name: "test-a", status: "skipped" }])]);

    expect(screen.getByTestId("analysis-error").textContent).toContain(
      "unsupported status",
    );
  });

  it("requires an error message for failed tests", () => {
    render(<App />);

    analyze([run("run-1", [{ name: "test-a", status: "failed" }])]);

    expect(screen.getByTestId("analysis-error").textContent).toContain(
      'Failed test "test-a" must have an errorMessage',
    );
  });

  it("uses Error when a failed test omits errorType", () => {
    render(<App />);

    analyze([
      run("run-1", [
        { name: "test-a", status: "failed", errorMessage: "Unexpected result" },
      ]),
    ]);

    expect(screen.getByTestId("failure-signature").textContent).toBe(
      "error: unexpected result",
    );
  });

  it("clears a previous validation error after successful analysis", () => {
    render(<App />);

    analyze([run("run-1", [{ name: "test-a", status: "failed" }])]);

    expect(screen.getByTestId("analysis-error")).toBeTruthy();

    analyze([run("run-1", [passed("test-a")])]);

    expect(screen.queryByTestId("analysis-error")).toBeNull();
    expect(screen.getByTestId("analysis-results")).toBeTruthy();
  });

  it("handles an empty array", () => {
    render(<App />);

    analyze([]);

    expect(screen.getByTestId("total-tests").textContent).toBe("0");
    expect(screen.getByTestId("flaky-count").textContent).toBe("0");
    expect(screen.getByTestId("failed-occurrences").textContent).toBe("0");
    expect(screen.getByTestId("failure-group-count").textContent).toBe("0");
    expect(screen.getByText("No test results found.")).toBeTruthy();
    expect(
      screen.getByText("No failures found across the supplied runs."),
    ).toBeTruthy();
  });

  it("sorts test results alphabetically by test name", () => {
    render(<App />);

    analyze([
      run("run-1", [passed("zebra"), passed("alpha"), passed("middle")]),
    ]);

    const names = screen
      .getAllByTestId("test-name")
      .map((element) => element.textContent);

    expect(names).toEqual(["alpha", "middle", "zebra"]);
  });
});
