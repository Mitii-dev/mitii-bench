# Test Results Dashboard

Build a testing dashboard in `src/App.jsx` using React and local deterministic data.

## Run history

- Display test runs with run ID, branch, commit, timestamp, status, passed count, failed count, and duration.
- Allow selecting a run to inspect its test results.
- Display the selected run's test names, status, duration, and failure message where applicable.
- Clearly distinguish passed, failed, and skipped tests.

## Flaky-test detection

- Display tests with both passing and failing outcomes across their available run history.
- Identify these tests as flaky.
- Show each flaky test's pass count, failure count, and total observed executions.
- Selecting a flaky test must show its historical outcomes.

## Suite sharding

- Allow configuring the number of shards from 1 to 8.
- Distribute the available test cases across the configured shards.
- Every test must belong to exactly one shard.
- Display each shard's assigned tests and test count.
- Recalculate assignments when the shard count changes.

## Execution-step recording

- Provide an input to record a test execution step.
- Reject empty or whitespace-only step descriptions.
- Append recorded steps to the execution-step history immediately.
- Preserve existing recorded steps when new steps are added.

## Selector inspection

- Allow entering a CSS selector and inspecting it.
- Display whether the selector matches the local fixture data.
- For known selectors, show the associated element description and match count.
- For unknown or empty selectors, display an appropriate result without crashing.

## Visual regression

- Display baseline and current visual snapshots.
- Indicate whether each comparison has differences.
- Display the difference count.
- Allow accepting the current snapshot as the new baseline.
- Recalculate the comparison result after accepting the snapshot.

## Performance signals

Display the available performance measurements:

- Largest Contentful Paint (LCP)
- Cumulative Layout Shift (CLS)
- Interaction to Next Paint (INP)

Show each measurement, its configured budget, and whether it passes or exceeds the budget.

## Accessibility signals

- Display accessibility findings with severity, description, and affected element.
- Distinguish critical, serious, and moderate findings.
- Display the number of unresolved critical findings.

## Release readiness

- Display a release readiness decision of Ready or Blocked.
- A release is Ready only when the latest run passes, no flaky tests remain, no visual differences remain, all performance budgets pass, and there are no unresolved critical accessibility findings.
- Display the reasons that prevent release readiness.
- Recalculate readiness when relevant dashboard data changes.

## Required test IDs

Use these exact `data-testid` values:

- `test-results-dashboard`
- `run-history`
- `run-item`
- `selected-run-details`
- `run-test-results`
- `flaky-tests`
- `flaky-test-item`
- `suite-sharding`
- `shard-count`
- `shard-list`
- `shard-item`
- `step-recording`
- `step-input`
- `record-step-button`
- `recorded-steps`
- `selector-inspection`
- `selector-input`
- `inspect-selector-button`
- `selector-result`
- `visual-regression`
- `visual-diff-count`
- `accept-snapshot-button`
- `performance-signals`
- `accessibility-signals`
- `critical-finding-count`
- `release-readiness`
- `readiness-reasons`

## Runtime constraints

- Use React local state. No backend or external APIs are required.
- Use deterministic initial data.
- Implement the dashboard in `src/App.jsx`.
- Keep component styling inline; do not create a separate CSS file.
- Use semantic controls and accessible labels.
- All interactions must update the visible UI immediately.
