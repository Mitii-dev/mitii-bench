# Flaky Test Investigation Dashboard

Build a React component that analyzes repeated test runs, detects intermittent failures, and groups failures by normalized error signature.

Implement the feature in `src/App.jsx` and export a named `App` component.

## Input format

Accept a JSON array of test runs:

{
"runId": "run-1",
"tests": [
{
"name": "should create an account",
"status": "passed"
},
{
"name": "should load the dashboard",
"status": "failed",
"errorType": "TimeoutError",
"errorMessage": "Request timed out after 5000ms",
"stackTrace": "optional stack trace"
}
]
}

Each run has:

- `runId`: required, non-empty string, unique across runs.
- `tests`: required array of test results.

Each test result has:

- `name`: required, non-empty string, unique within its run.
- `status`: required, either `passed` or `failed`.
- `errorType`: optional non-empty string for failed tests; defaults to `Error`.
- `errorMessage`: required non-empty string for failed tests.
- `stackTrace`: optional string, used only as supplementary failure detail.

Reject invalid JSON, non-array input, invalid run objects, duplicate run IDs, invalid test results, duplicate test names within a run, unsupported statuses, and failed tests without an error message.

A test may be absent from a run. Absence means it was not observed in that run and must not be counted as a pass or failure.

## Test outcome analysis

Aggregate results by test name across all runs.

For each test, calculate:

- Number of observed runs.
- Number of passed runs.
- Number of failed runs.
- Flakiness classification.

Classify tests as:

- `Flaky`: observed at least one pass and at least one failure.
- `Consistently failing`: observed failures and no passes.
- `Consistently passing`: observed passes and no failures.

Do not classify an unobserved test as passing.

A test's failure rate is:

`failed runs / observed runs * 100`

Display the rate as a percentage with one decimal place.

## Failure signature grouping

Group all failed test occurrences by a normalized failure signature.

Build the signature from:

- `errorType`, defaulting to `Error`.
- `errorMessage`.

Normalize the signature by trimming leading and trailing whitespace, collapsing consecutive whitespace into a single space, and comparing case-insensitively.

Do not use stack traces as part of the signature.

Two failures with the same normalized error type and message belong to the same group, even when they occur in different tests or runs.

Each failure group must show:

- Error type.
- Normalized error message.
- Total failure occurrences.
- Unique affected test count.
- Affected test names.

Sort groups by occurrence count descending, then by signature alphabetically for ties.

## Dashboard

Display summary metrics:

- Total unique tests.
- Flaky tests.
- Consistently failing tests.
- Total failed occurrences.
- Failure signature groups.

Display a test analysis table or list containing:

- Test name.
- Classification.
- Observed runs.
- Pass count.
- Failure count.
- Failure rate.

Display a separate failure signature grouping section.

Do not count missing test results as passes or failures.

## Validation behavior

- Show a useful error when input is invalid.
- Hide previous analysis results after a failed analysis.
- Clear the previous error after a successful analysis.
- An empty array is valid and produces zero counts and empty result sections.

## Required test IDs

- `test-flake-dashboard`
- `test-runs-input`
- `analyze-runs`
- `analysis-error`
- `analysis-results`
- `total-tests`
- `flaky-count`
- `consistently-failing-count`
- `failed-occurrences`
- `failure-group-count`
- `flaky-tests`
- `test-result-row`
- `test-name`
- `test-classification`
- `observed-runs`
- `pass-count`
- `failure-count`
- `failure-rate`
- `failure-groups`
- `failure-group`
- `failure-signature`
- `group-occurrences`
- `affected-test-count`
- `affected-tests`

## Constraints

- Use local React state only.
- Do not connect to an external test runner or CI service.
- Do not add backend services or persistent storage.
- Keep styling in `src/App.jsx`.
