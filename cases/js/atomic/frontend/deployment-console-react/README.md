# Deployment Console

## Goal

Build a deployment management console with environment selection, rollout orchestration, health checks, release approvals, live updates, guarded rollback, and deployment history.

## Starter

`react-js` — Vite + React — implement in `src/App.jsx`.

## Packages

_None beyond the starter._

## How we check

- Recipes in `task.yaml` under `checks:`
- Hidden automated tests in `tests/` (injected only at check time)
- `solution/` is dry-run only (never shown to the agent)

```bash
pnpm case:dry-run frontend-deployment-console-react
```
