# Collaborative Kanban WIP Limits

## Goal

Enforce per-column work-in-progress limits and safely handle competing card moves without exceeding column capacity or moving a card twice.

## Starter

`react-js` — Vite + React — implement in `src/App.jsx`.

## Packages

_None beyond the starter._

## How we check

- Recipes in `task.yaml` under `checks:`
- Hidden automated tests in `tests/` (injected only at check time)
- `solution/` is dry-run only (never shown to the agent)

```bash
pnpm case:dry-run frontend-collaborative-kanban-wip-react
```
