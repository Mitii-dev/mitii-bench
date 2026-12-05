# Selective Context Subscription

## Goal

Implement fine-grained React context subscriptions and demonstrate that consumers do not rerender when unrelated context values change.

## Starter

`react-js` — Vite + React — implement in `src/App.jsx`.

## Packages

`use-context-selector`

## How we check

- Recipes in `task.yaml` under `checks:`
- Hidden automated tests in `tests/` (injected only at check time)
- `solution/` is dry-run only (never shown to the agent)

```bash
pnpm case:dry-run frontend-context-selector-react
```

### README formatting (complete file)

**Path:** `cases/js/atomic/frontend/context-selector-react/README.md`

````markdown
# Selective Context Subscription

## Goal

Implement fine-grained React context subscriptions and demonstrate that consumers do not rerender when unrelated context values change.

## Starter

`react-js` — Vite + React — implement in `src/App.jsx`.

## Packages

`use-context-selector`

## How we check

- Recipes in `task.yaml` under `checks:`
- Hidden automated tests in `tests/` (injected only at check time)
- `solution/` is dry-run only (never shown to the agent)

```bash
pnpm case:dry-run frontend-context-selector-react
```
````
