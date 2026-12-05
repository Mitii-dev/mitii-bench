# Optimistic Mutation Recovery

## Goal

Implement optimistic UI mutations with server reconciliation, error rollback, conflict recovery, and concurrency protection.

## Starter

`react-js` — Vite + React — implement in `src/App.jsx`.

## Packages

_None beyond the starter._

## How we check

- Recipes in `task.yaml` under `checks:`
- Hidden automated tests in `tests/` (injected only at check time)
- `solution/` is dry-run only (never shown to the agent)

```bash
pnpm case:dry-run frontend-optimistic-rollback-react
```
