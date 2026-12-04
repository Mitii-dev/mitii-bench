import React from "react";
import { describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { analyzeBudgetVariance, App } from "../src/App.jsx";

const sampleItems = [
  {
    id: "revenue-a",
    name: "Product Revenue",
    department: "Sales",
    type: "revenue",
    budgetCents: 10000,
    actualCents: 12000,
  },
  {
    id: "expense-a",
    name: "Payroll",
    department: "Operations",
    type: "expense",
    budgetCents: 8000,
    actualCents: 9000,
  },
  {
    id: "expense-b",
    name: "Cloud Hosting",
    department: "Engineering",
    type: "expense",
    budgetCents: 5000,
    actualCents: 4000,
  },
];

describe("analyzeBudgetVariance", () => {
  it("calculates revenue and expense variances", () => {
    const result = analyzeBudgetVariance(sampleItems);

    const revenue = result.items.find((item) => item.id === "revenue-a");
    const payroll = result.items.find((item) => item.id === "expense-a");
    const cloud = result.items.find((item) => item.id === "expense-b");

    expect(revenue.varianceCents).toBe(2000);
    expect(revenue.variancePct).toBe(20);
    expect(revenue.impactCents).toBe(2000);
    expect(revenue.favorable).toBe(true);

    expect(payroll.varianceCents).toBe(1000);
    expect(payroll.variancePct).toBe(12.5);
    expect(payroll.impactCents).toBe(-1000);
    expect(payroll.favorable).toBe(false);

    expect(cloud.varianceCents).toBe(-1000);
    expect(cloud.impactCents).toBe(1000);
    expect(cloud.favorable).toBe(true);
  });

  it("calculates aggregate financial totals", () => {
    const { summary } = analyzeBudgetVariance(sampleItems);

    expect(summary.revenueBudgetCents).toBe(10000);
    expect(summary.revenueActualCents).toBe(12000);
    expect(summary.expenseBudgetCents).toBe(13000);
    expect(summary.expenseActualCents).toBe(13000);

    expect(summary.netBudgetCents).toBe(-3000);
    expect(summary.netActualCents).toBe(-1000);
    expect(summary.netVarianceCents).toBe(2000);
  });

  it("identifies material deviations using the percentage threshold", () => {
    const result = analyzeBudgetVariance(sampleItems, 15);

    expect(result.materialDeviations.map((item) => item.id)).toEqual([
      "revenue-a",
      "expense-b",
    ]);
  });

  it("treats a non-zero actual against a zero budget as material", () => {
    const result = analyzeBudgetVariance(
      [
        {
          id: "unbudgeted",
          name: "Unbudgeted Revenue",
          department: "Sales",
          type: "revenue",
          budgetCents: 0,
          actualCents: 5000,
        },
        {
          id: "zero-item",
          name: "Zero Activity",
          department: "Operations",
          type: "expense",
          budgetCents: 0,
          actualCents: 0,
        },
      ],
      10,
    );

    const unbudgeted = result.items.find((item) => item.id === "unbudgeted");
    const zeroItem = result.items.find((item) => item.id === "zero-item");

    expect(unbudgeted.variancePct).toBeNull();
    expect(unbudgeted.material).toBe(true);

    expect(zeroItem.variancePct).toBe(0);
    expect(zeroItem.material).toBe(false);
  });

  it("sorts variance drivers by absolute financial impact", () => {
    const result = analyzeBudgetVariance(sampleItems);

    expect(result.drivers.map((item) => item.id)).toEqual([
      "revenue-a",
      "expense-a",
      "expense-b",
    ]);
  });

  it("groups and sorts department impacts", () => {
    const result = analyzeBudgetVariance(sampleItems);

    expect(result.departments).toEqual([
      { department: "Sales", impactCents: 2000 },
      { department: "Engineering", impactCents: 1000 },
      { department: "Operations", impactCents: -1000 },
    ]);
  });

  it("counts favorable, unfavorable, and material items", () => {
    const result = analyzeBudgetVariance(sampleItems, 10);

    expect(result.summary.favorableCount).toBe(2);
    expect(result.summary.unfavorableCount).toBe(1);
    expect(result.summary.materialCount).toBe(3);
  });

  it("does not mutate the supplied items", () => {
    const original = structuredClone(sampleItems);

    analyzeBudgetVariance(sampleItems);

    expect(sampleItems).toEqual(original);
  });

  it("supports an empty item collection", () => {
    const result = analyzeBudgetVariance([]);

    expect(result.items).toEqual([]);
    expect(result.drivers).toEqual([]);
    expect(result.materialDeviations).toEqual([]);
    expect(result.departments).toEqual([]);

    expect(result.summary.netVarianceCents).toBe(0);
    expect(result.summary.materialCount).toBe(0);
  });

  it("rejects a non-array input", () => {
    expect(() => analyzeBudgetVariance(null)).toThrow(
      "Budget items must be an array.",
    );
  });

  it("rejects an invalid materiality threshold", () => {
    expect(() => analyzeBudgetVariance(sampleItems, -1)).toThrow();
    expect(() => analyzeBudgetVariance(sampleItems, Infinity)).toThrow();
    expect(() => analyzeBudgetVariance(sampleItems, "10")).toThrow();
  });

  it("rejects duplicate item IDs", () => {
    const duplicateItems = [
      sampleItems[0],
      { ...sampleItems[1], id: sampleItems[0].id },
    ];

    expect(() => analyzeBudgetVariance(duplicateItems)).toThrow(
      "Duplicate budget item ID",
    );
  });

  it("rejects an unsupported financial type", () => {
    const invalid = [
      {
        ...sampleItems[0],
        type: "capital",
      },
    ];

    expect(() => analyzeBudgetVariance(invalid)).toThrow(
      "Invalid financial item type",
    );
  });

  it("rejects negative or unsafe monetary amounts", () => {
    const negativeAmount = [
      {
        ...sampleItems[0],
        actualCents: -1,
      },
    ];

    const unsafeAmount = [
      {
        ...sampleItems[0],
        budgetCents: Number.MAX_SAFE_INTEGER + 1,
      },
    ];

    expect(() => analyzeBudgetVariance(negativeAmount)).toThrow(
      "actualCents must be a non-negative safe integer",
    );

    expect(() => analyzeBudgetVariance(unsafeAmount)).toThrow(
      "budgetCents must be a non-negative safe integer",
    );
  });

  it("rejects missing required fields", () => {
    const invalid = [
      {
        id: "missing-name",
        department: "Sales",
        type: "revenue",
        budgetCents: 1000,
        actualCents: 1200,
      },
    ];

    expect(() => analyzeBudgetVariance(invalid)).toThrow(
      "name must be a non-empty string.",
    );
  });
});

describe("Budget Variance Investigation UI", () => {
  it("renders the investigation dashboard", () => {
    render(<App />);

    expect(screen.getByTestId("budget-variance-investigator")).toBeTruthy();

    expect(screen.getByTestId("variance-summary")).toBeTruthy();
    expect(screen.getByTestId("variance-drivers")).toBeTruthy();
    expect(screen.getByTestId("material-deviations")).toBeTruthy();
    expect(screen.getByTestId("line-item-table")).toBeTruthy();

    expect(screen.getByTestId("line-item-row-payroll")).toBeTruthy();
    expect(screen.getByTestId("line-item-row-marketing-campaign")).toBeTruthy();
  });

  it("displays the calculated financial summary", () => {
    render(<App />);

    expect(screen.getByTestId("revenue-budget").textContent).toBe(
      "$280,000.00",
    );
    expect(screen.getByTestId("revenue-actual").textContent).toBe(
      "$285,000.00",
    );
    expect(screen.getByTestId("expense-budget").textContent).toBe(
      "$180,000.00",
    );
    expect(screen.getByTestId("expense-actual").textContent).toBe(
      "$205,000.00",
    );
    expect(screen.getByTestId("net-budget").textContent).toBe("$100,000.00");
    expect(screen.getByTestId("net-actual").textContent).toBe("$80,000.00");
    expect(screen.getByTestId("net-variance").textContent).toBe("-$20,000.00");
  });

  it("shows material deviations at the default threshold", () => {
    render(<App />);

    expect(screen.getByTestId("material-row-marketing-campaign")).toBeTruthy();

    expect(screen.getByTestId("material-row-payroll")).toBeTruthy();

    expect(screen.queryByTestId("material-row-product-sales")).toBeNull();
  });

  it("updates material classifications when the threshold changes", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("materiality-threshold"), {
      target: { value: "50" },
    });

    expect(screen.queryByTestId("material-row-marketing-campaign")).toBeFalsy();

    expect(screen.queryByTestId("material-row-payroll")).toBeFalsy();
  });

  it("filters line items by department", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("department-filter"), {
      target: { value: "Sales" },
    });

    expect(screen.getByTestId("line-item-row-product-sales")).toBeTruthy();

    expect(screen.queryByTestId("line-item-row-payroll")).toBeFalsy();
  });

  it("filters line items by financial type", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("type-filter"), {
      target: { value: "revenue" },
    });

    expect(screen.getByTestId("line-item-row-product-sales")).toBeTruthy();

    expect(screen.queryByTestId("line-item-row-payroll")).toBeFalsy();
  });

  it("searches line items by name", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("line-item-search"), {
      target: { value: "cloud" },
    });

    expect(
      screen.getByTestId("line-item-row-cloud-infrastructure"),
    ).toBeTruthy();

    expect(screen.queryByTestId("line-item-row-payroll")).toBeFalsy();
  });

  it("shows an empty state when no line items match", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("line-item-search"), {
      target: { value: "no matching item" },
    });

    expect(screen.getByTestId("empty-line-items")).toBeTruthy();
  });

  it("saves an investigation annotation for a line item", () => {
    render(<App />);

    fireEvent.change(
      screen.getByTestId("annotation-input-marketing-campaign"),
      {
        target: {
          value: "Campaign spend exceeded plan due to additional promotion.",
        },
      },
    );

    fireEvent.click(screen.getByTestId("save-annotation-marketing-campaign"));

    expect(
      screen.getByTestId("saved-annotation-marketing-campaign").textContent,
    ).toBe("Campaign spend exceeded plan due to additional promotion.");
  });

  it("keeps annotations associated with their line items when filtered", () => {
    render(<App />);

    fireEvent.change(
      screen.getByTestId("annotation-input-marketing-campaign"),
      { target: { value: "Reviewed with marketing." } },
    );

    fireEvent.click(screen.getByTestId("save-annotation-marketing-campaign"));

    fireEvent.change(screen.getByTestId("department-filter"), {
      target: { value: "Sales" },
    });

    fireEvent.change(screen.getByTestId("department-filter"), {
      target: { value: "Marketing" },
    });

    expect(
      screen.getByTestId("saved-annotation-marketing-campaign").textContent,
    ).toBe("Reviewed with marketing.");
  });

  it("resets filters, threshold, and annotations", () => {
    render(<App />);

    fireEvent.change(
      screen.getByTestId("annotation-input-marketing-campaign"),
      { target: { value: "Temporary note" } },
    );

    fireEvent.click(screen.getByTestId("save-annotation-marketing-campaign"));

    fireEvent.change(screen.getByTestId("line-item-search"), {
      target: { value: "cloud" },
    });

    fireEvent.change(screen.getByTestId("materiality-threshold"), {
      target: { value: "50" },
    });

    fireEvent.click(screen.getByTestId("reset-investigation"));

    expect(screen.getByTestId("materiality-threshold").value).toBe("10");
    expect(screen.getByTestId("line-item-search").value).toBe("");
    expect(screen.getByTestId("department-filter").value).toBe("all");

    expect(
      screen.queryByTestId("saved-annotation-marketing-campaign"),
    ).toBeFalsy();

    expect(screen.getByTestId("line-item-row-payroll")).toBeTruthy();
  });
});
