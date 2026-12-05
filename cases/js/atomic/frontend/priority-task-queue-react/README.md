# Priority Task Queue UI

## Goal

Build a priority-aware asynchronous task queue with cancellation, pause/resume, and configurable concurrency.

## Starter

`react-js` — Vite + React — implement in `src/App.jsx`.

## Packages

_None beyond the starter._

## How we check

- Recipes in `task.yaml` under `checks:`
- Hidden automated tests in `tests/` (injected only at check time)
- `solution/` is dry-run only (never shown to the agent)

```bash
pnpm case:dry-run frontend-priority-task-queue-react
```
