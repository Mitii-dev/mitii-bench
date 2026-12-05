# Budget Variance Investigation

Build a React application that compares actual financial results against
budgeted amounts, identifies the primary variance drivers, and allows
users to annotate material deviations.

Implement the application in `src/App.jsx`.

## Functional requirements

### 1. Budget variance analysis

Export a pure function:

`analyzeBudgetVariance(items, materialityPct = 10)`

Each item has:

- `id`: unique non-empty string
- `name`: non-empty string
- `department`: non-empty string
- `type`: either `revenue` or `expense`
- `budgetCents`: non-negative safe integer
- `actualCents`: non-negative safe integer

Calculate for each item:

- `varianceCents`: actual minus budget
- `variancePct`: percentage variance relative to budget
- `impactCents`: variance normalized for financial impact
- `favorable`: whether the variance is favorable
- `material`: whether the deviation meets the materiality threshold

Use these rules:

- Revenue variance is favorable when actual revenue exceeds budget.
- Expense variance is favorable when actual expenses are below budget.
- `impactCents` is `varianceCents` for revenue and the negative of
  `varianceCents` for expenses.
- A deviation is material when its absolute percentage variance is
  greater than or equal to `materialityPct`.
- When budget is zero and actual is non-zero, the deviation is material.
  Its `variancePct` must be `null`.
- When both budget and actual are zero, percentage variance is zero.

Return an object containing:

- `items`: analyzed line items
- `drivers`: all items sorted by descending absolute `impactCents`
- `materialDeviations`: only material items
- `departments`: department-level impact summaries
- `summary`: aggregate financial totals

The summary must contain:

- `revenueBudgetCents`
- `revenueActualCents`
- `expenseBudgetCents`
- `expenseActualCents`
- `netBudgetCents`
- `netActualCents`
- `netVarianceCents`
- `favorableCount`
- `unfavorableCount`
- `materialCount`

Calculate net budget as budgeted revenue minus budgeted expenses.
Calculate net actual as actual revenue minus actual expenses.
Calculate net variance as net actual minus net budget.

Department summaries must contain `department` and `impactCents`.
Sort departments by descending absolute impact.

### 2. Validation

Throw descriptive errors when:

- `items` is not an array.
- `materialityPct` is not a finite, non-negative number.
- An item is missing a required field.
- An item ID is duplicated.
- An item type is not `revenue` or `expense`.
- An amount is not a non-negative safe integer.

Do not mutate the supplied items.

### 3. Investigation interface

Build a dashboard with:

- A financial summary comparing budget, actual, and net variance.
- A line-item table showing budget, actual, variance, percentage variance,
  and favorable/unfavorable status.
- A variance drivers section ranking the largest deviations by absolute
  financial impact.
- A material deviations section highlighting items that meet the threshold.
- A configurable materiality percentage, defaulting to 10%.
- A search field for line-item names.
- Department and type filters.
- An annotation input for each line item and a way to save its note.
- A visible saved annotation associated with its line item.
- A reset action that restores the initial dashboard and clears annotations.

Changing the materiality threshold must update material deviation
classification and the dashboard immediately.

Filtering must not change the underlying financial calculations.
Annotations must remain associated with their line items when filters
change.

### 4. Required test IDs

Use these exact IDs:

- `budget-variance-investigator`
- `materiality-threshold`
- `line-item-search`
- `department-filter`
- `type-filter`
- `reset-investigation`
- `variance-summary`
- `revenue-budget`
- `revenue-actual`
- `expense-budget`
- `expense-actual`
- `net-budget`
- `net-actual`
- `net-variance`
- `line-item-table`
- `line-item-row-<item-id>`
- `variance-drivers`
- `driver-row-<item-id>`
- `material-deviations`
- `material-row-<item-id>`
- `annotation-input-<item-id>`
- `save-annotation-<item-id>`
- `saved-annotation-<item-id>`
- `empty-line-items`

### 5. Implementation constraints

- Export `App` as a named export and as the default export.
- Export `analyzeBudgetVariance` as a named export.
- Keep styling in `src/App.jsx`.
- Use integer cents for financial calculations.
- Format monetary values as currency for display.
- Provide a deterministic initial dataset so the dashboard is usable
  immediately.
