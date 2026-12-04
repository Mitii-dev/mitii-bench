# Service Worker Update Coordinator

## Goal

Coordinate service-worker updates, activate waiting versions, and protect unsaved user work during application updates.

## Starter

`react-js` — Vite + React — implement in `src/App.jsx` and `public/service-worker.js`.

## Packages

_None beyond the starter._

```bash
pnpm case:dry-run service-worker-update-coordinator-react
```

## How we check

- Recipes in `task.yaml` under `checks:`
- Hidden automated tests in `tests/` (injected only at check time)
- `solution/` is dry-run only (never shown to the agent)
