# Cash Flow Scenario Planner

Build a Cash Flow Scenario Planner in `src/App.jsx`.

The planner must model recurring cash inflows and outflows, apply
monthly growth assumptions, and compare best-case, base-case, and
worst-case cash flow projections.

## Data contract

Use the following input shape:

- `openingCashCents`: non-negative integer cents.
- `months`: integer forecast duration from 1 through 24.
- `startMonth`: ISO calendar month in `YYYY-MM` format.
- `inflows`: array of cash flow records.
- `outflows`: array of cash flow records.
- `assumptions`: scenario adjustment configuration.

Each cash flow record:

`{ id, name, amountCents, monthlyGrowthPct }`

Each scenario assumption:

`{ inflowAdjustmentPct, outflowAdjustmentPct }`

The assumptions object has these keys:

- `best`
- `base`
- `worst`

Scenario adjustments are percentages applied to each month's
calculated inflows and outflows. Positive inflow adjustments increase
cash received. Positive outflow adjustments increase cash spent.
Negative adjustments decrease the corresponding amount.

## Projection rules

For each flow and forecast month, calculate:

`amount = round(amountCents * (1 + monthlyGrowthPct / 100) ^ monthIndex)`

Apply the scenario adjustment:

`adjustedAmount = round(amount * (1 + scenarioAdjustmentPct / 100))`

The first forecast month uses monthIndex zero.

Sum adjusted inflows and outflows independently for each month.
Calculate:

- Net cash flow = total inflows - total outflows.
- Closing cash = opening cash + net cash flow.
- The next month's opening cash equals the previous month's closing cash.

Use integer cents for all calculations. Round each individual flow
after applying its growth and scenario adjustment, then sum the rounded
flow amounts.

Produce independent projections for all three scenarios.

## Required exports

Export:

- `App`
- `projectCashFlow(config)`

The calculation function must be pure and must not mutate its inputs.

Return an object with:

- `startMonth`
- `months`
- `scenarios`

Each scenario result must include:

- `key`
- `monthly`
- `summary`

Each monthly record must include:

- `month`
- `openingCashCents`
- `inflowCents`
- `outflowCents`
- `netCashFlowCents`
- `closingCashCents`

Each scenario summary must include:

- `totalInflowCents`
- `totalOutflowCents`
- `netCashFlowCents`
- `endingCashCents`
- `lowestCashCents`
- `monthsBelowZero`

`scenarios` must contain `best`, `base`, and `worst`.

## Validation

Reject invalid inputs with descriptive errors:

- Configuration must be an object.
- Opening cash must be a non-negative safe integer in cents.
- Forecast duration must be an integer from 1 through 24.
- Start month must be a valid `YYYY-MM` calendar month.
- Inflows and outflows must be arrays.
- Flow IDs and names must be non-empty strings.
- Flow IDs must be unique within their respective arrays.
- Flow amounts must be non-negative safe integers in cents.
- Monthly growth percentages must be finite numbers greater than -100.
- All three scenario assumption objects must exist.
- Scenario adjustment percentages must be finite numbers greater than -100.

## Required UI

1. Provide editable opening cash and forecast duration.
2. Display editable inflow and outflow records with amount and monthly
   growth assumptions.
3. Display editable best-case, base-case, and worst-case adjustment
   percentages.
4. Recalculate projections when an input changes.
5. Compare ending cash, total inflows, total outflows, and lowest cash
   across all scenarios.
6. Display a month-by-month cash flow projection for each scenario.
7. Clearly identify months with negative closing cash.
8. Provide a reset action that restores all initial inputs.
9. Format currency to two decimal places while retaining integer cents
   internally.

## UI contract

Use these exact `data-testid` values:

- `cash-flow-scenario-planner`
- `opening-cash`
- `forecast-months`
- `start-month`
- `assumptions-panel`
- `best-inflow-adjustment`
- `best-outflow-adjustment`
- `base-inflow-adjustment`
- `base-outflow-adjustment`
- `worst-inflow-adjustment`
- `worst-outflow-adjustment`
- `inflow-amount-<flow-id>`
- `inflow-growth-<flow-id>`
- `outflow-amount-<flow-id>`
- `outflow-growth-<flow-id>`
- `reset-planner`
- `scenario-comparison`
- `scenario-card-best`
- `scenario-card-base`
- `scenario-card-worst`
- `ending-cash-best`
- `ending-cash-base`
- `ending-cash-worst`
- `cash-flow-projection`
- `scenario-select`
- `projection-table`
- `projection-row-<scenario>-<month-index>`
- `negative-cash-warning`

The scenario selector must contain `best`, `base`, and `worst`.

Implement the UI in `src/App.jsx` using React and inline styles.
Do not add a separate CSS file.
