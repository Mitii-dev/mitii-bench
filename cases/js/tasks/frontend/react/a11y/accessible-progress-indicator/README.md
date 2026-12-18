# Accessible Progress Indicator

## Goal

Add an accessible visual progress indicator that exposes the progressbar role and keeps its aria-valuenow value synchronized with changes to the current progress.

## Starter

`react-js` — Vite + React — implement in `src/App.jsx`.

## Packages

_None beyond the starter._

```bash
pnpm case:dry-run frontend-accessible-progress-indicator-react
```

## How we check

- Build `check` in `task.yaml`.
- Hidden automated tests verify the progressbar role and that aria-valuenow reflects changes to the existing progress control.
- solution/ is dry-run only (never shown to the agent).
