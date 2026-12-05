# IndexedDB Schema Upgrade Tool

## Goal

Manage IndexedDB schema versions, sequential object-store migrations, transaction rollback, and blocked database connections.

## Starter

`react-js` — Vite + React — implement in `src/App.jsx`.

## Packages

- `fake-indexeddb` — IndexedDB implementation for automated tests.

```bash
pnpm case:dry-run indexeddb-schema-upgrader-react
```
## How we check
- Recipes in task.yaml under checks:
- Hidden automated tests in tests/ (injected only at check time)
- solution/ is dry-run only (never shown to the agent)