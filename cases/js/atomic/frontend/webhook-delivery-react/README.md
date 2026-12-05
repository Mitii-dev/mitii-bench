# Webhook Delivery Inspector

## Goal

Build an interactive webhook delivery inspector supporting event inspection,
delivery attempt history, retry, payload replay, and signature verification.

## Starter

`react-js` — Vite + React — implement in `src/App.jsx`.

## Packages

_None beyond the starter._

```bash
pnpm case:dry-run frontend-webhook-delivery-react
```

## How we check

- Recipes in `task.yaml` under `checks`:
- Hidden automated tests in `tests/` (injected only at check time)
- `solution/` is dry-run only (never shown to the agent)
