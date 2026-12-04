# Resumable Background Upload Manager

## Goal

Upload large files in chunks, resume interrupted transfers without duplicating confirmed chunks, and track progress independently for each file.

## Starter

`react-js` — Vite + React — implement in `src/App.jsx`.

## Packages

_None beyond the starter._

## How to run

```bash
pnpm case:dry-run frontend-browser-background-upload-react
```

## How we check

- Recipes in `task.yaml` under `checks`:
- Hidden automated tests in `tests/` (injected only at check time)
- `solution/` is dry-run only (never shown to the agent)
