# Environment Configuration Drift Detector

## Goal

Compare two `.env` configurations, identify missing or divergent keys, and mask sensitive values in comparison results.

## Starter

`react-js` — Vite + React — implement in `src/App.jsx`.

## Packages

_None beyond the starter._

```bash
pnpm case:dry-run frontend-environment-drift-detector-react
```

## How we check

- Recipes in `task.yaml` under `checks`:
- Hidden automated tests in `tests/` (injected only at check time)
- `solution/` is dry-run only (never shown to the agent)
