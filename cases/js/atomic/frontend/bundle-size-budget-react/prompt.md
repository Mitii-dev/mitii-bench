# Bundle Size Budget Dashboard

Build a React dashboard that compares build artifacts against configured size budgets and identifies the largest contributing modules.

## Input format

Provide an editable JSON textarea with this structure:

{
"budgets": {
"totalBytes": 250000,
"gzipBytes": 80000
},
"artifacts": [
{
"name": "main.js",
"sizeBytes": 220000,
"gzipBytes": 65000,
"modules": [
{ "name": "react", "sizeBytes": 45000 },
{ "name": "application.js", "sizeBytes": 90000 }
]
}
]
}

The report contains:

- `budgets.totalBytes`: maximum permitted uncompressed size per artifact.
- `budgets.gzipBytes`: maximum permitted compressed size per artifact.
- `artifacts`: one or more build artifacts.
- Each artifact has a name, uncompressed size, gzip size, and module breakdown.
- Each module has a name and uncompressed size.

## Required behavior

1. Preload a valid sample report.
2. Provide an Audit Build action that parses and validates the JSON.
3. Reject malformed JSON, missing or invalid budgets, an empty artifacts array, invalid artifact values, and invalid module entries. Show a useful error and preserve the previous successful audit.
4. Compare each artifact's uncompressed and gzip sizes against their respective budgets.
5. Mark an artifact as Over budget if either size exceeds its budget; otherwise mark it Within budget. Equality with a budget is Within budget.
6. Show artifact name, uncompressed size, gzip size, and budget status.
7. Show summary counts for total artifacts and artifacts over budget.
8. Rank all modules across the submitted artifacts by uncompressed size, largest first. Display each module's artifact, size, and percentage of its artifact's uncompressed size.
9. Display at most five largest modules, with deterministic ordering for equal sizes.
10. Recalculate results whenever a valid report is submitted.
11. Format byte sizes in readable units while retaining enough precision to distinguish values.
12. Display an empty state if there are no module entries.

## Required test IDs

- `bundle-size-dashboard`
- `build-report`
- `audit-build`
- `audit-error`
- `artifact-summary`
- `artifact-count`
- `over-budget-count`
- `artifact-results`
- `artifact-row`
- `artifact-name`
- `artifact-size`
- `artifact-gzip-size`
- `artifact-status`
- `largest-modules`
- `module-row`
- `module-name`
- `module-artifact`
- `module-size`
- `module-share`
- `no-modules`

## Constraints

- Implement the interface in `src/App.jsx`.
- Use local React state only.
- Do not add dependencies, backend services, or external APIs.
- Keep the implementation focused on build size comparison and module contribution analysis.
