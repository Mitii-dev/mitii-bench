import React from "react";
import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { App } from "../src/App.jsx";

describe("Observability Console", () => {
  beforeEach(() => {
    render(<App />);
  });

  it("renders all observability sections", () => {
    [
      "observability-console",
      "log-search",
      "trace-waterfall",
      "performance-metrics",
      "web-vitals-monitor",
      "slo-error-budget",
      "alerts-panel",
      "incident-timeline",
    ].forEach((testId) => {
      expect(screen.getByTestId(testId)).toBeInTheDocument();
    });
  });

  it("filters logs by search text", () => {
    fireEvent.change(screen.getByTestId("log-search"), {
      target: { value: "Payment provider" },
    });

    const results = screen.getByTestId("log-results");
    expect(
      within(results).getByText("Payment provider request timed out"),
    ).toBeInTheDocument();
    expect(
      within(results).queryByText("Order validation completed"),
    ).not.toBeInTheDocument();
  });

  it("filters logs by severity", () => {
    fireEvent.change(screen.getByLabelText("Filter by severity"), {
      target: { value: "Error" },
    });

    const results = screen.getByTestId("log-results");
    expect(
      within(results).getByText("Payment provider request timed out"),
    ).toBeInTheDocument();
    expect(
      within(results).getByText("Database connection pool exhausted"),
    ).toBeInTheDocument();
    expect(
      within(results).queryByText("Order validation completed"),
    ).not.toBeInTheDocument();
  });

  it("filters logs by service", () => {
    fireEvent.change(screen.getByLabelText("Filter by service"), {
      target: { value: "orders-api" },
    });

    const results = screen.getByTestId("log-results");
    expect(
      within(results).getByText("Order validation completed"),
    ).toBeInTheDocument();
    expect(
      within(results).getByText("Database connection pool exhausted"),
    ).toBeInTheDocument();
    expect(
      within(results).queryByText("Payment provider request timed out"),
    ).not.toBeInTheDocument();
  });

  it("shows an empty state when no logs match", () => {
    fireEvent.change(screen.getByTestId("log-search"), {
      target: { value: "no-such-log-entry" },
    });

    expect(
      screen.getByText("No logs match the selected filters."),
    ).toBeInTheDocument();
  });

  it("shows structured details for the selected log", () => {
    fireEvent.click(screen.getByText("Order validation completed"));

    expect(screen.getByText("LOG-903 · orders-api")).toBeInTheDocument();
    expect(screen.getByText(/Trace:\s*trc-b207/)).toBeInTheDocument();
    expect(screen.getByText(/ORD-4812/)).toBeInTheDocument();
  });

  it("updates the trace waterfall when a different trace is selected", () => {
    fireEvent.change(screen.getByTestId("trace-select"), {
      target: { value: "trc-b207" },
    });

    expect(screen.getByText("POST /api/orders")).toBeInTheDocument();
    expect(screen.getByText("Reserve inventory")).toBeInTheDocument();
    expect(screen.getAllByText("245 ms")).toHaveLength(2);
  });

  it("changes the selected performance metric", () => {
    fireEvent.change(screen.getByTestId("metric-selector"), {
      target: { value: "latency" },
    });

    expect(screen.getByTestId("metric-selector")).toHaveValue("latency");
    expect(screen.getByTestId("performance-metrics")).toHaveTextContent(
      "P95 latency",
    );
    expect(screen.getByTestId("performance-metrics")).toHaveTextContent(
      "284 ms",
    );
  });

  it("adds a long-task observation and updates the warning count", () => {
    fireEvent.click(
      screen.getByRole("button", { name: /Simulate long task/i }),
    );

    expect(screen.getByTestId("long-task-list")).toHaveTextContent("96 ms");
    expect(screen.getByTestId("long-task-warning-count")).toHaveTextContent(
      "2",
    );
  });

  it("adds a layout-shift observation", () => {
    fireEvent.click(
      screen.getByRole("button", { name: /Record layout shift/i }),
    );

    expect(screen.getByTestId("layout-shift-list")).toHaveTextContent(
      "CLS 0.18",
    );
    expect(screen.getByTestId("layout-shift-warning-count")).toHaveTextContent(
      "2",
    );
  });

  it("shows the remaining error budget", () => {
    expect(screen.getByTestId("error-budget-remaining")).toHaveTextContent(
      "62%",
    );
  });

  it("allows a firing alert to be acknowledged", () => {
    const alertList = screen.getByTestId("alert-list");
    const alertTitle = within(alertList).getByText(
      "Payment provider error rate elevated",
    );
    const alert =
      alertTitle.closest("div").parentElement.parentElement.parentElement;

    fireEvent.click(within(alert).getByRole("button", { name: "Acknowledge" }));

    expect(within(alert).getByText("Acknowledged")).toBeInTheDocument();
    expect(
      within(alert).queryByRole("button", { name: "Acknowledge" }),
    ).not.toBeInTheDocument();
  });

  it("allows an acknowledged alert to be resolved", () => {
    const alertList = screen.getByTestId("alert-list");
    const alertTitle = within(alertList).getByText(
      "P95 latency above threshold",
    );
    const alert =
      alertTitle.closest("div").parentElement.parentElement.parentElement;

    fireEvent.click(within(alert).getByRole("button", { name: "Resolve" }));

    expect(within(alert).getByText("Resolved")).toBeInTheDocument();
    expect(
      within(alert).queryByRole("button", { name: "Resolve" }),
    ).not.toBeInTheDocument();
  });

  it("adds a non-empty note to the incident timeline", () => {
    fireEvent.change(screen.getByTestId("incident-note"), {
      target: { value: "Payment provider confirmed elevated latency." },
    });
    fireEvent.click(screen.getByTestId("add-incident-note"));

    expect(
      screen.getByText("Payment provider confirmed elevated latency."),
    ).toBeInTheDocument();
    expect(screen.getByTestId("incident-note")).toHaveValue("");
  });

  it("does not add an empty incident note", () => {
    fireEvent.click(screen.getByTestId("add-incident-note"));

    expect(
      screen.queryByText("Payment provider confirmed elevated latency."),
    ).not.toBeInTheDocument();
    expect(screen.getByTestId("incident-note")).toHaveValue("");
  });

  it("resolves an incident and records the resolution in its timeline", () => {
    fireEvent.click(screen.getByRole("button", { name: "Resolve incident" }));

    const incident = screen.getByTestId("incident-timeline");
    expect(within(incident).getByText("Resolved")).toBeInTheDocument();
    expect(
      within(incident).getByText("Incident marked as resolved."),
    ).toBeInTheDocument();
    expect(screen.getByTestId("incident-note")).toBeDisabled();
  });
});
