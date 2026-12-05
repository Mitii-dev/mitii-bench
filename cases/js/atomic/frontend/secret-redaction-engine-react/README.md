# Sensitive Data Redaction Tool

## Goal

Detect and redact configured secrets from logs and text while preserving safe context.

## Starter

`react-js` — Vite + React — implement in `src/App.jsx`.

## Packages

_None beyond the starter._

```bash
pnpm case:dry-run frontend-secret-redaction-engine-react
```
## How we check
- Checks defined in `task.yaml` under `checks`:
- Hidden automated tests in `tests/` (injected only at check time)
- `solution/` is dry-run only (never shown to the agent)