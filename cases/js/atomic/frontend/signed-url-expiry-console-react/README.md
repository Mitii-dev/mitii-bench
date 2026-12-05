# Signed URL Lifecycle Console

## Goal

Generate mock signed-link records, inspect their lifecycle and expiry, revoke links, and validate access windows.

## Starter

`react-js` — Vite + React — implement in `src/App.jsx`.

## Packages

_None beyond the starter._

```bash
pnpm case:dry-run frontend-signed-url-expiry-console-react
```

## How we check
- Checks defined in task.yaml under `checks`:
- Hidden automated tests in tests/ (injected only at check time)
- solution/ is dry-run only (never shown to the agent)