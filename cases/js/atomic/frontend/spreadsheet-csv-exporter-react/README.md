# Spreadsheet Export Pipeline

## Goal

Build a React exporter that filters spreadsheet data and downloads formatted CSV and type-preserving XLSX files, including large datasets.

## Starter

`react-js` — Vite + React — implement in `src/App.jsx`.

## Packages

- `xlsx`

```bash
pnpm case:dry-run frontend-spreadsheet-csv-exporter-react
```

## How we check

- Recipes in `task.yaml` under checks:
- Hidden automated tests in `tests/` (injected only at check time)
- `solution/` is dry-run only (never shown to the agent)
