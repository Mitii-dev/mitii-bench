# Spreadsheet Import Mapper

## Goal

Map CSV and XLSX source columns to a target schema, preview transformed records, and identify invalid rows before importing.

## Starter

`react-js` — Vite + React — implement in `src/App.jsx`.

## Packages

- `xlsx` — CSV and Excel workbook parsing.

## How we check

- Recipes in `task.yaml` under `checks:`
- Hidden automated tests in `tests/` (injected only at check time)
- `solution/` is dry-run only (never shown to the agent)

```bash
pnpm case:dry-run frontend-spreadsheet-import-mapping-react
```
