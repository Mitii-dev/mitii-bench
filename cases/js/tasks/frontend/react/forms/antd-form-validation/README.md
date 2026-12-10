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

## How we check

- Build, antd dependency, prompt testids, empty-submit form presence, and hidden `tests/ui.test.jsx`.
- Dry-run applies `solution/` then runs the same `checks:`.

## Local verify

```bash
pnpm case:validate
pnpm case:dry-run frontend-antd-form-validation
```
