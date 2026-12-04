# Browser Device Capability Inspector

## Goal

Inspect browser API support and permission states, then provide fallback recommendations for unsupported or denied capabilities.

## Starter

`react-js` — Vite + React — implement in `src/App.jsx`.

## Packages

_None beyond the starter._

## How to run

```bash
pnpm case:dry-run frontend-browser-device-capability-audit-react
```

## How we check

- Recipes in `task.yaml` under `checks`:
- Hidden automated tests in `tests/` (injected only at check time)
- `solution/` is dry-run only (never shown to the agent)
