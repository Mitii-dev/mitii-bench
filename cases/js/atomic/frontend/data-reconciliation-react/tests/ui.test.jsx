import { describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App } from "../src/App.jsx";

describe("Data Reconciliation", () => {
  it("renders the workspace and reconciliation summary", () => {
    render(<App />);

    expect(screen.getByTestId("reconciliation-workspace")).toBeInTheDocument();
    expect(screen.getByTestId("reconciliation-summary")).toBeInTheDocument();
    expect(screen.getByTestId("reconciliation-list")).toBeInTheDocument();
    expect(screen.getByTestId("comparison-panel")).toBeInTheDocument();

    expect(screen.getByTestId("exact-match-count")).toHaveTextContent("1");
    expect(screen.getByTestId("partial-match-count")).toHaveTextContent("2");
    expect(screen.getByTestId("unmatched-count")).toHaveTextContent("2");
    expect(screen.getByTestId("resolved-count")).toHaveTextContent("0");
  });

  it("shows field-level differences and provenance for a partial match", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("button", { name: /PAIR-002/i }));

    expect(screen.getByTestId("provenance-system-a")).toHaveTextContent(
      "A-1002",
    );
    expect(screen.getByTestId("provenance-system-b")).toHaveTextContent(
      "B-502",
    );

    const rows = screen.getAllByTestId("field-comparison");
    expect(rows).toHaveLength(5);
    expect(rows[1]).toHaveTextContent("Different");
    expect(rows[3]).toHaveTextContent("Different");
  });

  it("does not allow conflict resolution for unmatched records", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("button", { name: /PAIR-004/i }));

    expect(screen.getByRole("status")).toHaveTextContent("unmatched");
    expect(screen.queryByTestId("apply-resolution")).not.toBeInTheDocument();
  });

  it("allows a field to be resolved using System B and records an audit entry", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("button", { name: /PAIR-002/i }));

    await user.selectOptions(
      screen.getByRole("combobox", { name: "Resolution for amount" }),
      "B",
    );

    await user.click(screen.getByTestId("apply-resolution"));

    expect(screen.getByTestId("resolved-count")).toHaveTextContent("1");
    expect(screen.getByTestId("audit-history")).toHaveTextContent(
      "Resolution applied",
    );
    expect(screen.getByTestId("comparison-panel")).toHaveTextContent(
      "This record pair has been resolved",
    );
  });

  it("accepts a manual field value and uses it in the resolution", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("button", { name: /PAIR-002/i }));

    await user.selectOptions(
      screen.getByRole("combobox", { name: "Resolution for amount" }),
      "Manual",
    );

    await user.type(
      screen.getByRole("textbox", { name: "Manual value for amount" }),
      "900.75",
    );

    await user.click(screen.getByTestId("apply-resolution"));

    expect(screen.getByTestId("comparison-panel")).toHaveTextContent("900.75");
    expect(screen.getByTestId("audit-history")).toHaveTextContent("amount");
  });

  it("filters the reconciliation queue by match type", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.selectOptions(screen.getByTestId("match-filter"), "Exact");

    const list = within(screen.getByTestId("reconciliation-list"));
    expect(list.getAllByRole("button")).toHaveLength(1);
    expect(list.getByText("PAIR-001")).toBeInTheDocument();
    expect(list.queryByText("PAIR-002")).not.toBeInTheDocument();
  });

  it("generates an audit report with reconciliation totals", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByTestId("generate-report"));

    const report = screen.getByTestId("audit-report");
    expect(report).toBeInTheDocument();
    expect(report).toHaveTextContent("Audit report");
    expect(report).toHaveTextContent("exact");
    expect(report).toHaveTextContent("partial");
    expect(report).toHaveTextContent("unmatched");
  });

  it("updates the generated report after a resolution is applied", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByTestId("generate-report"));
    expect(screen.getByTestId("audit-report")).toHaveTextContent(
      "Resolution events: 0",
    );

    await user.click(screen.getByRole("button", { name: /PAIR-002/i }));
    await user.click(screen.getByTestId("apply-resolution"));
    await user.click(screen.getByTestId("generate-report"));

    expect(screen.getByTestId("audit-report")).toHaveTextContent(
      "Resolution events: 1",
    );
  });
});
