# Print and Export

## Goal

Build a reporting interface with print-specific layouts, configurable page breaks, CSV and JSON downloads, export progress, cancellation, and unsupported-format handling.

## Starter

`react-js` — Vite + React — implement in `src/App.jsx`.

## Packages

_None beyond the starter._

## How we check

- Recipes in `task.yaml` under `checks:`
- Hidden automated tests in `tests/` (injected only at check time)
- `solution/` is dry-run only (never shown to the agent)

```bash
pnpm case:dry-run frontend-print-export-react
```
