# Microfrontend Shell

## Goal

Build a host application that independently mounts frontend modules, validates shared events, coordinates navigation, handles loading failures, and cleans up module lifecycles.

## Starter

`react-js` — Vite + React — implement in `src/App.jsx`.

## Packages

_None beyond the starter._

## How we check

- Recipes in `task.yaml` under `checks:`
- Hidden automated tests in `tests/` (injected only at check time)
- `solution/` is dry-run only (never shown to the agent)

```bash
pnpm case:dry-run frontend-microfrontend-shell-react
```
