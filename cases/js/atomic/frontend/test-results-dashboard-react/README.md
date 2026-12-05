# Test Results Dashboard

## Goal

Build a testing dashboard for execution history, flaky-test analysis, parallel suite sharding, selector inspection, visual regression, quality signals, and release readiness.

## Starter

`react-js` — Vite + React — implement in `src/App.jsx`.

## Packages

_None beyond the starter._

## How we check

- Recipes in `task.yaml` under `checks:`
- Hidden automated tests in `tests/` (injected only at check time)
- `solution/` is dry-run only (never shown to the agent)

```bash
pnpm case:dry-run frontend-test-results-dashboard-react
```
