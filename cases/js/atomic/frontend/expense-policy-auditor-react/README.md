# Expense Policy Audit Engine

## Goal

Build a configurable expense auditing interface that evaluates submissions against category limits, restricted categories, receipt requirements, and merchant-specific exceptions.

## Starter

`react-js` — Vite + React — implement in `src/App.jsx`.

## Packages

_None beyond the starter._

## How we check

- Declarative checks in `task.yaml`
- Hidden automated tests in `tests/ui.test.jsx` (injected only at check time)
- `solution/` is dry-run only (never shown to the agent)

```bash
pnpm case:dry-run frontend-expense-policy-auditor-react
```
