import React from "react";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App } from "../src/App.jsx";

afterEach(cleanup);

const expectMetric = (summary, label, value) => {
  const metric = summary.getByText(label).closest("article");
  expect(within(metric).getByText(value)).toBeInTheDocument();
};

const renderApp = () => {
  const user = userEvent.setup();
  render(<App />);

  const summary = within(
    screen.getByRole("region", { name: "Commission summary" }),
  );

  const auditSection = within(
    screen.getByRole("heading", { name: "Audit Trail" }).closest("section"),
  );

  return { user, summary, auditSection };
};

describe("Commission Clawback Calculator", () => {
  it("renders the initial dashboard and transactions", () => {
    const { summary, auditSection } = renderApp();

    expectMetric(summary, "Original Sales", "$140,000.00");
    expectMetric(summary, "Eligible Sales", "$140,000.00");
    expectMetric(summary, "Commission Paid", "$10,000.00");
    expectMetric(summary, "Commission Earned", "$10,000.00");
    expectMetric(summary, "Commission Recovered", "$0.00");
    expectMetric(summary, "Outstanding Clawback", "$0.00");

    expect(screen.getByText("TXN-1001")).toBeInTheDocument();
    expect(screen.getByText("TXN-1002")).toBeInTheDocument();
    expect(screen.getByText("TXN-1003")).toBeInTheDocument();

    expect(
      auditSection.getByText("No adjustments recorded yet."),
    ).toBeInTheDocument();
  });

  it("applies a partial refund and records it in the audit trail", async () => {
    const { user, summary, auditSection } = renderApp();

    await user.clear(
      screen.getByRole("spinbutton", { name: "Adjustment amount" }),
    );

    await user.type(
      screen.getByRole("spinbutton", { name: "Adjustment amount" }),
      "1000",
    );

    await user.click(screen.getByRole("button", { name: "Apply Refund" }));

    expectMetric(summary, "Eligible Sales", "$139,000.00");
    expectMetric(summary, "Commission Earned", "$9,900.00");
    expectMetric(summary, "Commission Recovered", "$100.00");

    expect(screen.getByRole("status")).toHaveTextContent("Refund applied.");

    expect(auditSection.getByText("1 recorded adjustment")).toBeInTheDocument();
    expect(auditSection.getByText("Refund")).toBeInTheDocument();
    expect(auditSection.getByText("TXN-1001")).toBeInTheDocument();
  });

  it("rejects a refund greater than the remaining transaction balance", async () => {
    const { user, summary, auditSection } = renderApp();

    await user.clear(
      screen.getByRole("spinbutton", { name: "Adjustment amount" }),
    );

    await user.type(
      screen.getByRole("spinbutton", { name: "Adjustment amount" }),
      "70000",
    );

    await user.click(screen.getByRole("button", { name: "Apply Refund" }));

    expect(screen.getByRole("status")).toHaveTextContent(
      "The adjustment cannot exceed the remaining eligible amount",
    );

    expectMetric(summary, "Original Sales", "$140,000.00");
    expectMetric(summary, "Eligible Sales", "$140,000.00");
    expectMetric(summary, "Commission Paid", "$10,000.00");
    expectMetric(summary, "Commission Earned", "$10,000.00");

    expect(
      auditSection.getByText("0 recorded adjustments"),
    ).toBeInTheDocument();
    expect(
      auditSection.getByText("No adjustments recorded yet."),
    ).toBeInTheDocument();
  });

  it("cancels the remaining eligible balance of a transaction", async () => {
    const { user, summary, auditSection } = renderApp();

    await user.selectOptions(
      screen.getByRole("combobox", { name: "Adjustment type" }),
      "Cancellation",
    );

    await user.click(
      screen.getByRole("button", { name: "Apply Cancellation" }),
    );

    expectMetric(summary, "Eligible Sales", "$80,000.00");
    expectMetric(summary, "Commission Earned", "$4,600.00");
    expectMetric(summary, "Commission Recovered", "$5,400.00");

    expect(screen.getByText("Reversed")).toBeInTheDocument();

    expect(auditSection.getByText("Cancellation")).toBeInTheDocument();
    expect(auditSection.getByText("1 recorded adjustment")).toBeInTheDocument();
  });

  it("recalculates commission and records a threshold change", async () => {
    const { user, summary, auditSection } = renderApp();

    const firstRate = screen.getByRole("spinbutton", {
      name: "First Tier Rate (%)",
    });
    const secondRate = screen.getByRole("spinbutton", {
      name: "Second Tier Rate (%)",
    });
    const topRate = screen.getByRole("spinbutton", {
      name: "Top Tier Rate (%)",
    });

    await user.clear(firstRate);
    await user.type(firstRate, "4");

    await user.clear(secondRate);
    await user.type(secondRate, "5");

    await user.clear(topRate);
    await user.type(topRate, "6");

    await user.click(
      screen.getByRole("button", {
        name: "Apply New Commission Plan",
      }),
    );

    expectMetric(summary, "Commission Earned", "$6,900.00");
    expectMetric(summary, "Commission Recovered", "$3,100.00");

    expect(auditSection.getByText("Threshold Change")).toBeInTheDocument();

    expect(auditSection.getByText("1 recorded adjustment")).toBeInTheDocument();
  });

  it("rejects invalid commission thresholds without changing the plan", async () => {
    const { user, summary, auditSection } = renderApp();

    const firstLimit = screen.getByRole("spinbutton", {
      name: "First Tier Limit",
    });
    const secondLimit = screen.getByRole("spinbutton", {
      name: "Second Tier Limit",
    });

    await user.clear(firstLimit);
    await user.type(firstLimit, "100000");

    await user.clear(secondLimit);
    await user.type(secondLimit, "50000");

    await user.click(
      screen.getByRole("button", {
        name: "Apply New Commission Plan",
      }),
    );

    expect(screen.getByRole("status")).toHaveTextContent(
      "Enter positive increasing thresholds",
    );

    expectMetric(summary, "Commission Paid", "$10,000.00");
    expectMetric(summary, "Commission Earned", "$10,000.00");

    expect(
      auditSection.getByText("0 recorded adjustments"),
    ).toBeInTheDocument();
    expect(
      auditSection.getByText("No adjustments recorded yet."),
    ).toBeInTheDocument();
  });

  it("resets all transactions, commission values, and audit entries", async () => {
    const { user, summary, auditSection } = renderApp();

    await user.click(screen.getByRole("button", { name: "Apply Refund" }));

    expect(auditSection.getByText("1 recorded adjustment")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Reset Demo" }));

    expect(screen.getByRole("status")).toHaveTextContent(
      "Demo data has been reset.",
    );

    expectMetric(summary, "Original Sales", "$140,000.00");
    expectMetric(summary, "Eligible Sales", "$140,000.00");
    expectMetric(summary, "Commission Paid", "$10,000.00");
    expectMetric(summary, "Commission Earned", "$10,000.00");
    expectMetric(summary, "Commission Recovered", "$0.00");
    expectMetric(summary, "Outstanding Clawback", "$0.00");

    expect(
      auditSection.getByText("0 recorded adjustments"),
    ).toBeInTheDocument();
    expect(
      auditSection.getByText("No adjustments recorded yet."),
    ).toBeInTheDocument();
  });
});
