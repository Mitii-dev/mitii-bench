# Forecast Backtesting Console

Build a Forecast Backtesting Console in `src/App.jsx`.

## Goal

Compare multiple forecasting methods against historical actual observations and calculate forecast-error metrics over a fixed backtesting window.

## 1. Historical data

Provide at least 8 chronological historical observations.

Each observation must include:

- A unique period identifier.
- An actual observed value.
- A forecast value from each forecasting method.

Provide at least three forecasting methods:

- Moving Average
- Seasonal Naive
- Exponential Smoothing

All methods must be evaluated against the same actual observations and evaluation periods.

## 2. Forecast error calculations

Export a function named `calculateForecastMetrics(actuals, forecasts)`.

Calculate the following metrics:

### Mean Absolute Error (MAE)

Mean of absolute forecast errors:

`MAE = sum(abs(forecast - actual)) / n`

### Root Mean Squared Error (RMSE)

Square root of the mean squared forecast errors:

`RMSE = sqrt(sum((forecast - actual)^2) / n)`

### Mean Absolute Percentage Error (MAPE)

Mean absolute percentage error:

`MAPE = mean(abs(forecast - actual) / abs(actual)) * 100`

Exclude observations where actual equals zero from the MAPE denominator.

Return null for MAPE when no valid nonzero actual observations exist.

### Symmetric Mean Absolute Percentage Error (sMAPE)

`sMAPE = mean(2 * abs(forecast - actual) / (abs(actual) + abs(forecast))) * 100`

When both actual and forecast are zero, the observation contributes zero.

### Forecast Bias

`Bias = mean(forecast - actual)`

Positive bias indicates overforecasting. Negative bias indicates underforecasting.

### Calculation requirements

- Use only aligned actual/forecast pairs.
- Ignore pairs containing non-finite values.
- Return null metrics when there are no valid pairs.
- Include the valid observation count.
- Do not mutate input arrays.
- Preserve full numeric precision in calculation results.

## 3. Method comparison

Display a comparison table containing all forecasting methods and their:

- MAE
- RMSE
- MAPE
- sMAPE
- Bias

Identify the best-performing method using the lowest MAE.

If two methods have equal MAE, retain their original method order.

## 4. Backtest inspection

Provide a method selector.

When a method is selected, display its period-by-period:

- Period
- Actual value
- Forecast value
- Forecast error (forecast minus actual)

Changing the selected method must update the observations table without changing the underlying comparison metrics.

## 5. Summary

Display:

- Number of evaluated observations.
- Number of forecasting methods.
- Best-performing method.

## Required test IDs

Use these exact IDs:

- `forecast-backtesting-console`
- `method-comparison`
- `method-selector`
- `backtest-observations`
- `best-method`
- `evaluation-count`

## Implementation constraints

- Use React and JavaScript.
- Implement everything in `src/App.jsx`.
- Export `calculateForecastMetrics` as a named function.
- Export `BACKTEST_PERIODS` and `FORECAST_METHODS`.
- Export the component as a named `App` function.
- Use deterministic local sample data.
- Keep styling inside the component.
- Use accessible labels for interactive controls.
- No backend, external API, or additional package is required.
