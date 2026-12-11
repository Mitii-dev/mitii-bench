# Form Reset and Cancel

## Goal

Reset form fields, validation errors, and touched state correctly.

## Starter

`react-js` — Vite + React — implement in `src/App.jsx`.

## Packages

_None beyond the starter._

## Contract

- Form with Name and Email fields.
- Both fields are required, and Email must be valid.
- Submit validates the form and displays field errors.
- Reset clears the field values, validation errors, and touched state.

## How we check

- Build check.
- Required form and button markers in `src/App.jsx`.
- Declarative `ui:` scenarios:
  - initial form state
  - empty form submission
  - invalid email submission
  - successful form submission
  - reset clears values and validation state

## Local verify

```bash
pnpm case:validate
pnpm case:dry-run frontend-form-reset-and-cancel-react
```
