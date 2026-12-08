import { useMemo, useState } from "react";

export const FORECAST_METHODS = [
  {
    id: "moving-average",
    name: "Moving Average",
  },
  {
    id: "seasonal-naive",
    name: "Seasonal Naive",
  },
  {
    id: "exponential-smoothing",
    name: "Exponential Smoothing",
  },
];

export const BACKTEST_PERIODS = [
  {
    period: "2025-01",
    actual: 120,
    forecasts: {
      "moving-average": 118,
      "seasonal-naive": 115,
      "exponential-smoothing": 119,
    },
  },
  {
    period: "2025-02",
    actual: 128,
    forecasts: {
      "moving-average": 122,
      "seasonal-naive": 120,
      "exponential-smoothing": 126,
    },
  },
  {
    period: "2025-03",
    actual: 125,
    forecasts: {
      "moving-average": 128,
      "seasonal-naive": 123,
      "exponential-smoothing": 127,
    },
  },
  {
    period: "2025-04",
    actual: 140,
    forecasts: {
      "moving-average": 130,
      "seasonal-naive": 130,
      "exponential-smoothing": 137,
    },
  },
  {
    period: "2025-05",
    actual: 150,
    forecasts: {
      "moving-average": 142,
      "seasonal-naive": 135,
      "exponential-smoothing": 146,
    },
  },
  {
    period: "2025-06",
    actual: 147,
    forecasts: {
      "moving-average": 145,
      "seasonal-naive": 140,
      "exponential-smoothing": 149,
    },
  },
  {
    period: "2025-07",
    actual: 160,
    forecasts: {
      "moving-average": 150,
      "seasonal-naive": 145,
      "exponential-smoothing": 157,
    },
  },
  {
    period: "2025-08",
    actual: 172,
    forecasts: {
      "moving-average": 158,
      "seasonal-naive": 150,
      "exponential-smoothing": 168,
    },
  },
  {
    period: "2025-09",
    actual: 168,
    forecasts: {
      "moving-average": 165,
      "seasonal-naive": 155,
      "exponential-smoothing": 171,
    },
  },
  {
    period: "2025-10",
    actual: 185,
    forecasts: {
      "moving-average": 170,
      "seasonal-naive": 160,
      "exponential-smoothing": 180,
    },
  },
];

export function calculateForecastMetrics(actuals, forecasts) {
  const validPairs = [];

  const pairCount = Math.min(actuals.length, forecasts.length);

  for (let index = 0; index < pairCount; index += 1) {
    const actual = actuals[index];
    const forecast = forecasts[index];

    if (!Number.isFinite(actual) || !Number.isFinite(forecast)) {
      continue;
    }

    validPairs.push({
      actual,
      forecast,
      error: forecast - actual,
    });
  }

  const count = validPairs.length;

  if (count === 0) {
    return {
      count: 0,
      mae: null,
      rmse: null,
      mape: null,
      smape: null,
      bias: null,
    };
  }

  let absoluteErrorSum = 0;
  let squaredErrorSum = 0;
  let biasSum = 0;

  let percentageErrorSum = 0;
  let percentageErrorCount = 0;

  let symmetricPercentageErrorSum = 0;

  validPairs.forEach(({ actual, forecast, error }) => {
    const absoluteError = Math.abs(error);

    absoluteErrorSum += absoluteError;
    squaredErrorSum += error ** 2;
    biasSum += error;

    if (actual !== 0) {
      percentageErrorSum += absoluteError / Math.abs(actual);
      percentageErrorCount += 1;
    }

    const symmetricDenominator = Math.abs(actual) + Math.abs(forecast);

    if (symmetricDenominator === 0) {
      symmetricPercentageErrorSum += 0;
    } else {
      symmetricPercentageErrorSum += (2 * absoluteError) / symmetricDenominator;
    }
  });

  return {
    count,
    mae: absoluteErrorSum / count,
    rmse: Math.sqrt(squaredErrorSum / count),
    mape:
      percentageErrorCount === 0
        ? null
        : (percentageErrorSum / percentageErrorCount) * 100,
    smape: (symmetricPercentageErrorSum / count) * 100,
    bias: biasSum / count,
  };
}

const styles = {
  page: {
    minHeight: "100vh",
    padding: "32px 20px",
    background: "#f4f6fa",
    color: "#172033",
    fontFamily: "Inter, system-ui, sans-serif",
  },
  container: {
    maxWidth: 1100,
    margin: "0 auto",
  },
  header: {
    marginBottom: 24,
  },
  eyebrow: {
    color: "#64748b",
    fontSize: 11,
    fontWeight: 800,
    letterSpacing: 1.5,
    textTransform: "uppercase",
  },
  title: {
    fontSize: 28,
    margin: "8px 0",
  },
  subtitle: {
    color: "#64748b",
    fontSize: 14,
    lineHeight: 1.6,
    margin: 0,
  },
  summaryGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
    gap: 14,
    marginBottom: 20,
  },
  card: {
    background: "#fff",
    border: "1px solid #e2e8f0",
    borderRadius: 12,
    padding: 18,
    boxShadow: "0 3px 12px rgba(15, 23, 42, 0.04)",
  },
  summaryLabel: {
    display: "block",
    fontSize: 12,
    color: "#64748b",
    marginBottom: 9,
  },
  summaryValue: {
    fontSize: 23,
    fontWeight: 800,
  },
  sectionTitle: {
    fontSize: 16,
    margin: "0 0 16px",
  },
  tableWrapper: {
    overflowX: "auto",
  },
  table: {
    width: "100%",
    borderCollapse: "collapse",
    textAlign: "left",
    fontSize: 13,
    minWidth: 680,
  },
  th: {
    padding: "12px 10px",
    color: "#64748b",
    background: "#f8fafc",
    borderBottom: "1px solid #e2e8f0",
    fontSize: 11,
    textTransform: "uppercase",
    letterSpacing: 0.4,
    whiteSpace: "nowrap",
  },
  td: {
    padding: "13px 10px",
    borderBottom: "1px solid #edf0f4",
    whiteSpace: "nowrap",
  },
  field: {
    display: "flex",
    flexDirection: "column",
    gap: 8,
    maxWidth: 340,
    marginBottom: 18,
  },
  label: {
    color: "#475569",
    fontSize: 13,
    fontWeight: 700,
  },
  select: {
    width: "100%",
    padding: "10px 12px",
    border: "1px solid #cbd5e1",
    borderRadius: 8,
    background: "#fff",
    color: "#172033",
    fontSize: 14,
  },
  bestBadge: {
    display: "inline-block",
    background: "#dcfce7",
    color: "#15803d",
    borderRadius: 20,
    padding: "4px 8px",
    fontSize: 10,
    fontWeight: 800,
    marginLeft: 8,
  },
  positive: {
    color: "#b91c1c",
  },
  negative: {
    color: "#15803d",
  },
  muted: {
    color: "#64748b",
  },
};

function formatMetric(value) {
  return value === null ? "—" : value.toFixed(2);
}

function SummaryCard({ label, value, testId }) {
  return (
    <div style={styles.card}>
      <span style={styles.summaryLabel}>{label}</span>
      <strong style={styles.summaryValue} data-testid={testId}>
        {value}
      </strong>
    </div>
  );
}

export function App() {
  const [selectedMethod, setSelectedMethod] = useState(FORECAST_METHODS[0].id);

  const actuals = useMemo(
    () => BACKTEST_PERIODS.map((item) => item.actual),
    [],
  );

  const methodResults = useMemo(
    () =>
      FORECAST_METHODS.map((method) => {
        const forecasts = BACKTEST_PERIODS.map(
          (item) => item.forecasts[method.id],
        );

        return {
          ...method,
          metrics: calculateForecastMetrics(actuals, forecasts),
        };
      }),
    [actuals],
  );

  const bestMethod = methodResults.reduce((best, current) => {
    if (current.metrics.mae === null) return best;
    if (best === null || current.metrics.mae < best.metrics.mae) {
      return current;
    }
    return best;
  }, null);

  const selectedMethodResult = methodResults.find(
    (method) => method.id === selectedMethod,
  );

  const selectedPeriods = BACKTEST_PERIODS.map((item) => {
    const forecast = item.forecasts[selectedMethod];

    return {
      period: item.period,
      actual: item.actual,
      forecast,
      error: forecast - item.actual,
    };
  });

  return (
    <main style={styles.page}>
      <div style={styles.container} data-testid="forecast-backtesting-console">
        <header style={styles.header}>
          <div style={styles.eyebrow}>Forecasting / Model evaluation</div>
          <h1 style={styles.title}>Forecast Backtesting Console</h1>
          <p style={styles.subtitle}>
            Compare historical forecast performance using consistent evaluation
            periods and error metrics.
          </p>
        </header>

        <section style={styles.summaryGrid} aria-label="Backtesting summary">
          <SummaryCard
            label="Evaluation observations"
            value={BACKTEST_PERIODS.length}
            testId="evaluation-count"
          />

          <SummaryCard
            label="Forecasting methods"
            value={FORECAST_METHODS.length}
            testId="method-count"
          />

          <SummaryCard
            label="Best method by MAE"
            value={bestMethod?.name ?? "Unavailable"}
            testId="best-method"
          />
        </section>

        <section style={{ ...styles.card, marginBottom: 20 }}>
          <h2 style={styles.sectionTitle}>Forecast method comparison</h2>

          <div style={styles.tableWrapper}>
            <table style={styles.table} data-testid="method-comparison">
              <thead>
                <tr>
                  <th style={styles.th}>Forecast method</th>
                  <th style={styles.th}>MAE ↓</th>
                  <th style={styles.th}>RMSE</th>
                  <th style={styles.th}>MAPE</th>
                  <th style={styles.th}>sMAPE</th>
                  <th style={styles.th}>Bias</th>
                </tr>
              </thead>

              <tbody>
                {methodResults.map((method) => {
                  const isBest = method.id === bestMethod?.id;

                  return (
                    <tr
                      key={method.id}
                      data-testid={`method-row-${method.id}`}
                      style={{
                        background: isBest ? "#f0fdf4" : "#fff",
                      }}
                    >
                      <td style={{ ...styles.td, fontWeight: 700 }}>
                        {method.name}
                        {isBest && <span style={styles.bestBadge}>BEST</span>}
                      </td>

                      <td style={styles.td}>
                        {formatMetric(method.metrics.mae)}
                      </td>
                      <td style={styles.td}>
                        {formatMetric(method.metrics.rmse)}
                      </td>
                      <td style={styles.td}>
                        {formatMetric(method.metrics.mape)}
                        {method.metrics.mape !== null ? "%" : ""}
                      </td>
                      <td style={styles.td}>
                        {formatMetric(method.metrics.smape)}%
                      </td>
                      <td
                        style={{
                          ...styles.td,
                          color:
                            method.metrics.bias > 0
                              ? "#b91c1c"
                              : method.metrics.bias < 0
                                ? "#15803d"
                                : "#64748b",
                        }}
                      >
                        {formatMetric(method.metrics.bias)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <p style={{ ...styles.subtitle, fontSize: 12, marginTop: 14 }}>
            Lower MAE, RMSE, MAPE, and sMAPE indicate smaller forecast errors.
            Positive bias indicates overforecasting.
          </p>
        </section>

        <section style={styles.card}>
          <h2 style={styles.sectionTitle}>Backtest period inspection</h2>

          <div style={styles.field}>
            <label htmlFor="method-selector" style={styles.label}>
              Forecast method
            </label>

            <select
              id="method-selector"
              data-testid="method-selector"
              aria-label="Forecast method"
              value={selectedMethod}
              onChange={(event) => setSelectedMethod(event.target.value)}
              style={styles.select}
            >
              {FORECAST_METHODS.map((method) => (
                <option key={method.id} value={method.id}>
                  {method.name}
                </option>
              ))}
            </select>
          </div>

          <p style={{ ...styles.subtitle, marginBottom: 14 }}>
            Inspecting: <strong>{selectedMethodResult?.name}</strong>
          </p>

          <div style={styles.tableWrapper}>
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.th}>Period</th>
                  <th style={styles.th}>Actual</th>
                  <th style={styles.th}>Forecast</th>
                  <th style={styles.th}>Error</th>
                </tr>
              </thead>

              <tbody data-testid="backtest-observations">
                {selectedPeriods.map((item) => (
                  <tr key={item.period}>
                    <td style={styles.td}>{item.period}</td>
                    <td style={styles.td}>{item.actual.toFixed(2)}</td>
                    <td
                      style={styles.td}
                      data-testid={`forecast-value-${item.period}`}
                    >
                      {item.forecast.toFixed(2)}
                    </td>
                    <td
                      style={{
                        ...styles.td,
                        color:
                          item.error > 0
                            ? "#b91c1c"
                            : item.error < 0
                              ? "#15803d"
                              : "#64748b",
                      }}
                    >
                      {item.error > 0 ? "+" : ""}
                      {item.error.toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </main>
  );
}
