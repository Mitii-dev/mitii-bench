# Flaky Test Investigation Dashboard

## Goal

Analyze repeated test runs, detect intermittent failures, and group failures by normalized error signatures.

## Starter

`react-js` — Vite + React — implement in `src/App.jsx`.

## Packages

_None beyond the starter._

```bash
pnpm case:dry-run frontend-test-flake-react
```

## How we check

- Recipes in `task.yaml` under `checks`:
- Hidden automated tests in `tests/` (injected only at check time)
- `solution/` is dry-run only (never shown to the agent)
