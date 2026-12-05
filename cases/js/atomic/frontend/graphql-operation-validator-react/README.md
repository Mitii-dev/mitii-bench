# GraphQL Operation Validator

## Goal

Validate GraphQL queries and mutations against SDL schemas and report syntax errors, unknown fields, invalid arguments, and type incompatibilities.

## Starter

`react-js` — Vite + React — implement in `src/App.jsx`.

## Packages

- `graphql` — GraphQL schema construction, parsing, and validation.

## How we check

- Build validation using `task.yaml`.
- Hidden behavioral tests in `tests/ui.test.jsx`.
- Required UI markers and editor interactions.
- `solution/` is dry-run only (never shown to the agent).

```bash
pnpm case:dry-run frontend-graphql-operation-validator-react
```
