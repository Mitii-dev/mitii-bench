# Ant Design (antd): Form Validation

## Goal

Build an Ant Design `<Form>` with built-in validation rules.

## Starter

`react-js` — Vite + React — implement in `src/App.jsx`.
## Packages

- `antd`

## Contract

- Form (`data-testid="antd-form"`) with Username (required) and Age (number, 18–99).
- Submit (`data-testid="antd-submit"`).
- Invalid submit must show field errors via antd Form `rules`.
- Success status (`data-testid="antd-form-status"`) appears after a valid submit.

## How we check

- Build and the `antd` dependency.
- Prompt `data-testid` markers in `src/App.jsx`.
- Declarative `ui:` scenarios:
  - first paint: form, fields, and submit are present; success status is absent
  - empty submit and missing username show a field error and no success status
  - age 17 and age 100 are rejected
  - age 18 and age 99 are accepted and show success status
- Dry-run applies `solution/` then runs the same `checks:`.

## Local verify

```bash
pnpm case:validate
pnpm case:dry-run frontend-antd-form-validation
```
