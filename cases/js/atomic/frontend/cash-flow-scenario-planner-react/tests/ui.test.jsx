import { describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import {
  App,
  projectCashFlow,
} from "../src/App.jsx";

function simpleConfig(overrides = {}) {
  return {
    openingCashCents: 10000,
    months: 2,
    startMonth: "2027-01",
    inflows: [
      { id: "sales", name: "Sales", amountCents: 1000, monthlyGrowthPct: 0 },
    ],
    outflows: [
      { id: "rent", name: "Rent", amountCents: 500, monthlyGrowthPct: 0 },
    ],
    assumptions: {
      best: { inflowAdjustmentPct: 10, outflowAdjustmentPct: -10 },
      base: { inflowAdjustmentPct: 0, outflowAdjustmentPct: 0 },
      worst: { inflowAdjustmentPct: -10, outflowAdjustmentPct: 10 },
    },
    ...overrides,
  };
}

describe("projectCashFlow", () => {
  it("returns best, base, and worst scenario projections", () => {
    const result = projectCashFlow(simpleConfig());

    expect(Object.keys(result.scenarios)).toEqual(["best", "base", "worst"]);
    expect(result.months).toBe(2);
    expect(result.startMonth).toBe("2027-01");
  });

  it("applies scenario adjustments independently to inflows and outflows", () => {
    const result = projectCashFlow(simpleConfig());

    expect(result.scenarios.best.monthly[0].inflowCents).toBe(1100);
    expect(result.scenarios.best.monthly[0].outflowCents).toBe(450);
    expect(result.scenarios.base.monthly[0].inflowCents).toBe(1000);
    expect(result.scenarios.base.monthly[0].outflowCents).toBe(500);
    expect(result.scenarios.worst.monthly[0].inflowCents).toBe(900);
    expect(result.scenarios.worst.monthly[0].outflowCents).toBe(550);
  });

  it("calculates net cash flow and carries closing cash into the next month", () => {
    const result = projectCashFlow(simpleConfig());
    const base = result.scenarios.base;

    expect(base.monthly[0].openingCashCents).toBe(10000);
    expect(base.monthly[0].netCashFlowCents).toBe(500);
    expect(base.monthly[0].closingCashCents).toBe(10500);
    expect(base.monthly[1].openingCashCents).toBe(10500);
    expect(base.monthly[1].closingCashCents).toBe(11000);
  });

  it("calculates scenario summary totals and ending cash", () => {
    const result = projectCashFlow(simpleConfig());

    expect(result.scenarios.best.summary.totalInflowCents).toBe(2200);
    expect(result.scenarios.best.summary.totalOutflowCents).toBe(900);
    expect(result.scenarios.best.summary.netCashFlowCents).toBe(1300);
    expect(result.scenarios.best.summary.endingCashCents).toBe(11300);

    expect(result.scenarios.base.summary.endingCashCents).toBe(11000);
    expect(result.scenarios.worst.summary.endingCashCents).toBe(10700);
  });

  it("applies monthly growth beginning after the first forecast month", () => {
    const config = simpleConfig({
      months: 3,
      outflows: [],
      assumptions: {
        best: { inflowAdjustmentPct: 0, outflowAdjustmentPct: 0 },
        base: { inflowAdjustmentPct: 0, outflowAdjustmentPct: 0 },
        worst: { inflowAdjustmentPct: 0, outflowAdjustmentPct: 0 },
      },
      inflows: [
        { id: "sales", name: "Sales", amountCents: 1000, monthlyGrowthPct: 10 },
      ],
    });

    const result = projectCashFlow(config);

    expect(
      result.scenarios.base.monthly.map((month) => month.inflowCents),
    ).toEqual([1000, 1100, 1210]);
  });

  it("generates correct month labels across a year boundary", () => {
    const result = projectCashFlow(
      simpleConfig({
        startMonth: "2027-11",
        months: 4,
      }),
    );

    expect(result.scenarios.base.monthly.map((month) => month.month)).toEqual([
      "2027-11",
      "2027-12",
      "2028-01",
      "2028-02",
    ]);
  });

  it("detects months with negative closing cash", () => {
    const config = simpleConfig({
      openingCashCents: 100,
      months: 2,
      inflows: [],
      outflows: [
        {
          id: "cost",
          name: "Operating cost",
          amountCents: 200,
          monthlyGrowthPct: 0,
        },
      ],
    });

    const result = projectCashFlow(config);
    const base = result.scenarios.base;

    expect(base.monthly[0].closingCashCents).toBe(-100);
    expect(base.monthly[1].closingCashCents).toBe(-300);
    expect(base.summary.lowestCashCents).toBe(-300);
    expect(base.summary.monthsBelowZero).toBe(2);
  });

  it("does not mutate configuration, flow records, or assumptions", () => {
    const config = simpleConfig();
    const before = structuredClone(config);

    projectCashFlow(config);

    expect(config).toEqual(before);
  });

  it("accepts empty inflow and outflow collections", () => {
    const result = projectCashFlow(
      simpleConfig({
        inflows: [],
        outflows: [],
      }),
    );

    expect(result.scenarios.base.monthly[0].inflowCents).toBe(0);
    expect(result.scenarios.base.monthly[0].outflowCents).toBe(0);
    expect(result.scenarios.base.summary.endingCashCents).toBe(10000);
  });

  it("rejects a non-object configuration", () => {
    expect(() => projectCashFlow(null)).toThrow(/configuration/i);
  });

  it("rejects invalid opening cash and forecast duration", () => {
    expect(() =>
      projectCashFlow(simpleConfig({ openingCashCents: -1 })),
    ).toThrow(/opening cash/i);

    expect(() =>
      projectCashFlow(simpleConfig({ openingCashCents: 1.5 })),
    ).toThrow(/opening cash/i);

    expect(() => projectCashFlow(simpleConfig({ months: 0 }))).toThrow(
      /forecast duration/i,
    );

    expect(() => projectCashFlow(simpleConfig({ months: 25 }))).toThrow(
      /forecast duration/i,
    );
  });

  it("rejects invalid start months", () => {
    expect(() =>
      projectCashFlow(simpleConfig({ startMonth: "2027-13" })),
    ).toThrow(/start month/i);

    expect(() =>
      projectCashFlow(simpleConfig({ startMonth: "2027-2" })),
    ).toThrow(/start month/i);
  });

  it("rejects duplicate flow IDs within a collection", () => {
    const inflows = [
      { id: "sales", name: "Sales A", amountCents: 100, monthlyGrowthPct: 0 },
      { id: "sales", name: "Sales B", amountCents: 200, monthlyGrowthPct: 0 },
    ];

    expect(() => projectCashFlow(simpleConfig({ inflows }))).toThrow(
      /duplicate/i,
    );
  });

  it("rejects invalid flow amounts and growth rates", () => {
    expect(() =>
      projectCashFlow(
        simpleConfig({
          inflows: [
            {
              id: "sales",
              name: "Sales",
              amountCents: -1,
              monthlyGrowthPct: 0,
            },
          ],
        }),
      ),
    ).toThrow(/amountCents/i);

    expect(() =>
      projectCashFlow(
        simpleConfig({
          inflows: [
            {
              id: "sales",
              name: "Sales",
              amountCents: 100,
              monthlyGrowthPct: -100,
            },
          ],
        }),
      ),
    ).toThrow(/percentage/i);
  });

  it("rejects missing or invalid scenario assumptions", () => {
    expect(() =>
      projectCashFlow(
        simpleConfig({
          assumptions: {
            base: { inflowAdjustmentPct: 0, outflowAdjustmentPct: 0 },
            worst: { inflowAdjustmentPct: -10, outflowAdjustmentPct: 10 },
          },
        }),
      ),
    ).toThrow(/best/i);

    expect(() =>
      projectCashFlow(
        simpleConfig({
          assumptions: {
            best: { inflowAdjustmentPct: -100, outflowAdjustmentPct: 0 },
            base: { inflowAdjustmentPct: 0, outflowAdjustmentPct: 0 },
            worst: { inflowAdjustmentPct: -10, outflowAdjustmentPct: 10 },
          },
        }),
      ),
    ).toThrow(/percentage/i);
  });
});

describe("Cash Flow Scenario Planner UI", () => {
  it("renders the planner, assumptions, and scenario comparison", () => {
    render(<App />);

    expect(screen.getByTestId("cash-flow-scenario-planner")).toBeTruthy();
    expect(screen.getByTestId("assumptions-panel")).toBeTruthy();
    expect(screen.getByTestId("scenario-comparison")).toBeTruthy();
    expect(screen.getByTestId("scenario-card-best")).toBeTruthy();
    expect(screen.getByTestId("scenario-card-base")).toBeTruthy();
    expect(screen.getByTestId("scenario-card-worst")).toBeTruthy();
  });

  it("renders editable flow and scenario assumptions", () => {
    render(<App />);

    expect(screen.getByTestId("inflow-amount-sales")).toBeTruthy();
    expect(screen.getByTestId("inflow-growth-sales")).toBeTruthy();
    expect(screen.getByTestId("outflow-amount-payroll")).toBeTruthy();
    expect(screen.getByTestId("outflow-growth-payroll")).toBeTruthy();
    expect(screen.getByTestId("best-inflow-adjustment")).toBeTruthy();
    expect(screen.getByTestId("base-outflow-adjustment")).toBeTruthy();
    expect(screen.getByTestId("worst-inflow-adjustment")).toBeTruthy();
  });

  it("renders the selected scenario projection table", () => {
    render(<App />);

    expect(screen.getByTestId("cash-flow-projection")).toBeTruthy();
    expect(screen.getByTestId("projection-table")).toBeTruthy();
    expect(screen.getByTestId("projection-row-base-0")).toBeTruthy();
    expect(screen.getByTestId("projection-row-base-5")).toBeTruthy();
  });

  it("updates the projection when opening cash changes", () => {
    render(<App />);

    const before = screen.getByTestId("ending-cash-base").textContent;

    fireEvent.change(screen.getByTestId("opening-cash"), {
      target: { value: "50000" },
    });

    expect(screen.getByTestId("ending-cash-base").textContent).not.toBe(before);
  });

  it("updates the projection when a flow amount changes", () => {
    render(<App />);

    const before = screen.getByTestId("ending-cash-base").textContent;

    fireEvent.change(screen.getByTestId("inflow-amount-sales"), {
      target: { value: "12000" },
    });

    expect(screen.getByTestId("ending-cash-base").textContent).not.toBe(before);
  });

  it("updates the projection when scenario assumptions change", () => {
    render(<App />);

    const before = screen.getByTestId("ending-cash-best").textContent;

    fireEvent.change(screen.getByTestId("best-inflow-adjustment"), {
      target: { value: "25" },
    });

    expect(screen.getByTestId("ending-cash-best").textContent).not.toBe(before);
  });

  it("changes the displayed monthly projection when the scenario changes", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("scenario-select"), {
      target: { value: "worst" },
    });

    expect(screen.getByTestId("projection-row-worst-0")).toBeTruthy();
    expect(screen.queryByTestId("projection-row-base-0")).toBeNull();
  });

  it("updates the forecast duration", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("forecast-months"), {
      target: { value: "3" },
    });

    expect(screen.getByTestId("projection-row-base-2")).toBeTruthy();
    expect(screen.queryByTestId("projection-row-base-3")).toBeNull();
  });

  it("resets inputs and selected scenario", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("opening-cash"), {
      target: { value: "50000" },
    });
    fireEvent.change(screen.getByTestId("scenario-select"), {
      target: { value: "worst" },
    });
    fireEvent.click(screen.getByTestId("reset-planner"));

    expect(screen.getByTestId("opening-cash").value).toBe("25000.00");
    expect(screen.getByTestId("scenario-select").value).toBe("base");
    expect(screen.getByTestId("forecast-months").value).toBe("6");
    expect(screen.getByTestId("start-month").value).toBe("2027-01");
  });
});
