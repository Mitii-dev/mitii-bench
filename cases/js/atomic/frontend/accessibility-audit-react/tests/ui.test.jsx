import React from "react";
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

describe("Accessibility Audit", () => {
  it("renders the audit dashboard and inspection sections", () => {
    render(<App />);

    expect(screen.getByTestId("accessibility-audit")).toBeInTheDocument();
    expect(screen.getByTestId("audit-summary")).toBeInTheDocument();
    expect(screen.getByTestId("contrast-inspector")).toBeInTheDocument();
    expect(screen.getByTestId("heading-hierarchy")).toBeInTheDocument();
    expect(screen.getByTestId("focus-order")).toBeInTheDocument();
    expect(screen.getByTestId("zoom-resilience")).toBeInTheDocument();
    expect(screen.getByTestId("issue-report")).toBeInTheDocument();
  });

  it("calculates the initial contrast ratio and reports the normal-text failure", () => {
    render(<App />);

    expect(screen.getByTestId("contrast-ratio")).toHaveTextContent("4.48:1");
    expect(screen.getByTestId("contrast-status")).toHaveTextContent(
      "AA normal: Fail",
    );
    expect(screen.getByTestId("contrast-status")).toHaveTextContent(
      "AA large: Pass",
    );
  });

  it("recalculates contrast when foreground or background changes", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("foreground-color"), {
      target: { value: "#000000" },
    });

    expect(screen.getByTestId("contrast-ratio")).toHaveTextContent("21.00:1");
    expect(screen.getByTestId("contrast-status")).toHaveTextContent(
      "AA normal: Pass",
    );

    fireEvent.change(screen.getByTestId("background-color"), {
      target: { value: "#000000" },
    });

    expect(screen.getByTestId("contrast-ratio")).toHaveTextContent("1.00:1");
    expect(screen.getByTestId("contrast-status")).toHaveTextContent(
      "AA normal: Fail",
    );
  });

  it("handles invalid contrast color values", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("foreground-color"), {
      target: { value: "not-a-color" },
    });

    expect(screen.getByTestId("contrast-ratio")).toHaveTextContent(
      "Invalid color",
    );
    expect(screen.getByTestId("contrast-status")).toHaveTextContent(
      "Enter valid 6-digit hex colors",
    );
  });

  it("detects skipped heading levels and displays remediation guidance", () => {
    render(<App />);

    const hierarchy = screen.getByTestId("heading-hierarchy");

    expect(within(hierarchy).getAllByTestId("heading-item")).toHaveLength(4);
    expect(hierarchy).toHaveTextContent("H2");
    expect(hierarchy).toHaveTextContent("H4");
    expect(hierarchy).toHaveTextContent("Skipped level");
    expect(hierarchy).toHaveTextContent("Use H3 before H4");
  });

  it("identifies elements that cannot be reached using the keyboard", () => {
    render(<App />);

    const focusOrder = screen.getByTestId("focus-order");

    expect(within(focusOrder).getAllByTestId("focus-item")).toHaveLength(4);
    expect(focusOrder).toHaveTextContent("Address autocomplete");
    expect(focusOrder).toHaveTextContent("Not reachable");
    expect(focusOrder).toHaveTextContent("keyboard accessible");
  });

  it("enables reduced motion and updates the preview", () => {
    render(<App />);

    const toggle = screen.getByTestId("reduced-motion-toggle");
    const preview = screen.getByTestId("motion-preview");

    expect(toggle).not.toBeChecked();
    expect(preview).toHaveTextContent("Motion enabled");

    fireEvent.click(toggle);

    expect(toggle).toBeChecked();
    expect(preview).toHaveTextContent("Reduced motion active");
    expect(preview).toHaveTextContent(
      "Non-essential transitions are disabled.",
    );
    expect(preview).toHaveStyle({ transition: "none" });
  });

  it("detects horizontal overflow at 200% and 400% zoom", () => {
    render(<App />);

    const zoomLevel = screen.getByTestId("zoom-level");
    const zoomSection = screen.getByTestId("zoom-resilience");

    expect(zoomSection).toHaveTextContent("No horizontal overflow");

    fireEvent.change(zoomLevel, { target: { value: "200" } });

    expect(zoomSection).toHaveTextContent("640px");
    expect(zoomSection).toHaveTextContent("Horizontal overflow detected");

    fireEvent.change(zoomLevel, { target: { value: "400" } });

    expect(zoomSection).toHaveTextContent("320px");
    expect(zoomSection).toHaveTextContent("Needs remediation");
  });

  it("creates findings for the initial audit fixture", () => {
    render(<App />);

    const report = screen.getByTestId("issue-report");

    expect(within(report).getAllByTestId("issue-item")).toHaveLength(4);
    expect(report).toHaveTextContent("Insufficient text color contrast");
    expect(report).toHaveTextContent("Heading level skipped");
    expect(report).toHaveTextContent("Keyboard focus sequence");
    expect(report).toHaveTextContent("Motion preference is not enabled");
  });

  it("marks an individual issue as resolved and updates the summary", () => {
    render(<App />);

    const report = screen.getByTestId("issue-report");
    const resolveButtons = within(report).getAllByTestId(
      "resolve-issue-button",
    );

    fireEvent.click(resolveButtons[0]);

    expect(report).toHaveTextContent("Resolved");
    expect(report).toHaveTextContent("3 active");
    expect(report).toHaveTextContent("1 resolved");
    expect(within(report).getAllByTestId("issue-item")).toHaveLength(4);
    expect(within(report).getAllByTestId("resolve-issue-button")).toHaveLength(
      3,
    );
  });

  it("removes a contrast finding when the contrast ratio passes", () => {
    render(<App />);

    const report = screen.getByTestId("issue-report");

    expect(report).toHaveTextContent("Insufficient text color contrast");

    fireEvent.change(screen.getByTestId("foreground-color"), {
      target: { value: "#000000" },
    });

    expect(report).not.toHaveTextContent("Insufficient text color contrast");
    expect(report).toHaveTextContent("3 active");
  });

  it("adds a zoom issue when the selected zoom causes overflow", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("zoom-level"), {
      target: { value: "400" },
    });

    expect(screen.getByTestId("issue-report")).toHaveTextContent(
      "Content overflows at the selected zoom level",
    );
  });

  it("generates a report containing current active and resolved findings", () => {
    render(<App />);

    const report = screen.getByTestId("issue-report");
    fireEvent.click(within(report).getAllByTestId("resolve-issue-button")[0]);
    fireEvent.click(screen.getByTestId("generate-report-button"));

    const generated = screen.getByTestId("generated-report");

    expect(generated).toHaveTextContent("Accessibility Audit Report");
    expect(generated).toHaveTextContent("Active findings: 3");
    expect(generated).toHaveTextContent("Resolved findings: 1");
    expect(generated).toHaveTextContent("Overall status: Action required");
  });

  it("updates the overall audit status when all active findings are resolved", () => {
    render(<App />);

    const report = screen.getByTestId("issue-report");

    const resolveAll = () => {
      const buttons = within(report).queryAllByTestId("resolve-issue-button");
      buttons.forEach((button) => fireEvent.click(button));
    };

    resolveAll();

    expect(report).toHaveTextContent("0 active");
    expect(report).toHaveTextContent("4 resolved");
    expect(screen.getByTestId("accessibility-audit")).toHaveTextContent(
      "Audit passed",
    );
  });
});
