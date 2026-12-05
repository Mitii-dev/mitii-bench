# Bundle Size Budget Dashboard

## Goal

Compare build artifact sizes against configured budgets and identify the largest contributing modules.

## Starter

`react-js` — Vite + React — implement in `src/App.jsx`.

## Packages

_None beyond the starter._

```bash
pnpm case:dry-run frontend-bundle-size-budget-react
```

## How we check

- Recipes in `task.yaml` under `checks`:
- Hidden automated tests in `tests/` (injected only at check time)
- `solution/` is dry-run only (never shown to the agent)
