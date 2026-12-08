import { describe, expect, it } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";

import {
  App,
  BACKTEST_PERIODS,
  FORECAST_METHODS,
  calculateForecastMetrics,
} from "../src/App.jsx";

describe("calculateForecastMetrics", () => {
  it("calculates MAE correctly", () => {
    const result = calculateForecastMetrics([100, 200, 300], [110, 180, 330]);

    expect(result.mae).toBe(20);
  });

  it("calculates RMSE correctly", () => {
    const result = calculateForecastMetrics([100, 200, 300], [110, 180, 330]);

    expect(result.rmse).toBeCloseTo(Math.sqrt(1400 / 3), 8);
  });

  it("calculates MAPE correctly", () => {
    const result = calculateForecastMetrics([100, 200, 300], [110, 180, 330]);

    expect(result.mape).toBeCloseTo(10, 8);
  });

  it("calculates sMAPE correctly", () => {
    const result = calculateForecastMetrics([100, 200, 300], [110, 180, 330]);

    expect(result.smape).toBeCloseTo(9.85798, 4);
  });

  it("calculates forecast bias correctly", () => {
    const result = calculateForecastMetrics([100, 200, 300], [110, 180, 330]);

    expect(result.bias).toBeCloseTo(20 / 3, 8);
  });

  it("returns a negative bias for underforecasting", () => {
    const result = calculateForecastMetrics([100, 200], [90, 180]);

    expect(result.bias).toBe(-15);
  });

  it("returns a positive bias for overforecasting", () => {
    const result = calculateForecastMetrics([100, 200], [110, 220]);

    expect(result.bias).toBe(15);
  });

  it("excludes zero actual values from the MAPE denominator", () => {
    const result = calculateForecastMetrics([0, 100], [10, 110]);

    expect(result.count).toBe(2);
    expect(result.mape).toBe(10);
  });

  it("returns null MAPE when all actual values are zero", () => {
    const result = calculateForecastMetrics([0, 0], [10, 20]);

    expect(result.mape).toBeNull();
  });

  it("handles zero actual and zero forecast in sMAPE", () => {
    const result = calculateForecastMetrics([0, 100], [0, 110]);

    expect(result.smape).toBeCloseTo(4.7619, 4);
  });

  it("returns zero errors for identical actual and forecast values", () => {
    const result = calculateForecastMetrics([100, 200, 300], [100, 200, 300]);

    expect(result.mae).toBe(0);
    expect(result.rmse).toBe(0);
    expect(result.mape).toBe(0);
    expect(result.smape).toBe(0);
    expect(result.bias).toBe(0);
  });

  it("uses only aligned pairs when array lengths differ", () => {
    const result = calculateForecastMetrics([100, 200, 300], [110]);

    expect(result.count).toBe(1);
    expect(result.mae).toBe(10);
  });

  it("ignores pairs containing non-finite values", () => {
    const result = calculateForecastMetrics(
      [100, NaN, 200],
      [110, 120, Infinity],
    );

    expect(result.count).toBe(1);
    expect(result.mae).toBe(10);
  });

  it("returns null metrics when no valid pairs exist", () => {
    const result = calculateForecastMetrics([], []);

    expect(result).toEqual({
      count: 0,
      mae: null,
      rmse: null,
      mape: null,
      smape: null,
      bias: null,
    });
  });

  it("does not mutate input arrays", () => {
    const actuals = [100, 200, 300];
    const forecasts = [110, 180, 330];

    const originalActuals = [...actuals];
    const originalForecasts = [...forecasts];

    calculateForecastMetrics(actuals, forecasts);

    expect(actuals).toEqual(originalActuals);
    expect(forecasts).toEqual(originalForecasts);
  });

  it("reports the valid observation count", () => {
    const result = calculateForecastMetrics(
      [100, NaN, 300, 400],
      [110, 200, 290, 410],
    );

    expect(result.count).toBe(3);
  });
});

describe("forecast backtesting data", () => {
  it("provides at least eight historical observations", () => {
    expect(BACKTEST_PERIODS.length).toBeGreaterThanOrEqual(8);
  });

  it("provides at least three forecasting methods", () => {
    expect(FORECAST_METHODS.length).toBeGreaterThanOrEqual(3);
  });

  it("provides a forecast for every method in every period", () => {
    BACKTEST_PERIODS.forEach((period) => {
      FORECAST_METHODS.forEach((method) => {
        expect(Number.isFinite(period.forecasts[method.id])).toBe(true);
      });
    });
  });

  it("keeps historical periods in chronological order", () => {
    const periods = BACKTEST_PERIODS.map((item) => item.period);
    const sorted = [...periods].sort();

    expect(periods).toEqual(sorted);
  });
});

describe("Forecast Backtesting Console UI", () => {
  it("renders the console and comparison table", () => {
    render(<App />);

    expect(
      screen.getByTestId("forecast-backtesting-console"),
    ).toBeInTheDocument();

    expect(screen.getByTestId("method-comparison")).toBeInTheDocument();
  });

  it("renders every forecasting method in the comparison", () => {
    render(<App />);

    const table = screen.getByTestId("method-comparison");

    FORECAST_METHODS.forEach((method) => {
      expect(within(table).getByText(method.name)).toBeInTheDocument();
    });
  });

  it("identifies Exponential Smoothing as the best method by MAE", () => {
    render(<App />);

    expect(screen.getByTestId("best-method")).toHaveTextContent(
      "Exponential Smoothing",
    );
  });

  it("displays the evaluation observation count", () => {
    render(<App />);

    expect(screen.getByTestId("evaluation-count")).toHaveTextContent(
      String(BACKTEST_PERIODS.length),
    );
  });

  it("renders all required error metrics", () => {
    render(<App />);

    const table = screen.getByTestId("method-comparison");

    expect(within(table).getByText("MAE ↓")).toBeInTheDocument();
    expect(within(table).getByText("RMSE")).toBeInTheDocument();
    expect(within(table).getByText("MAPE")).toBeInTheDocument();
    expect(within(table).getByText("sMAPE")).toBeInTheDocument();
    expect(within(table).getByText("Bias")).toBeInTheDocument();
  });

  it("renders the period inspection table", () => {
    render(<App />);

    expect(screen.getByTestId("backtest-observations").children).toHaveLength(
      BACKTEST_PERIODS.length,
    );
  });

  it("renders the forecast method selector", () => {
    render(<App />);

    expect(
      screen.getByRole("combobox", { name: "Forecast method" }),
    ).toBeInTheDocument();
  });

  it("updates period forecasts when another method is selected", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("method-selector"), {
      target: { value: "exponential-smoothing" },
    });

    expect(screen.getByTestId("forecast-value-2025-01")).toHaveTextContent(
      "119.00",
    );
  });

  it("does not change method comparison metrics when the selected method changes", () => {
    render(<App />);

    const initialMae = within(
      screen.getByTestId("method-comparison"),
    ).getByTestId("method-row-moving-average").textContent;

    fireEvent.change(screen.getByTestId("method-selector"), {
      target: { value: "seasonal-naive" },
    });

    const updatedMae = within(
      screen.getByTestId("method-comparison"),
    ).getByTestId("method-row-moving-average").textContent;

    expect(updatedMae).toBe(initialMae);
  });
});
