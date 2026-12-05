# Spreadsheet Formula Auditor

## Goal

Inspect spreadsheet formulas, trace dependencies, detect broken references and circular dependencies, and explain calculation errors.

## Starter

`react-js` — Vite + React — implement in `src/App.jsx`.

## Packages

_None beyond the starter._

## How we check

- Recipes in `task.yaml` under `checks:`
- Hidden automated tests in `tests/` (injected only at check time)
- `solution/` is dry-run only (never shown to the agent)

```bash
pnpm case:dry-run frontend-spreadsheet-formula-auditor-react
```
