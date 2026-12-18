# Accessible Tooltip

## Goal

Build an accessible tooltip that supports pointer and keyboard
activation, appropriate dismissal, and ARIA description association.

## Starter

`react-js` — Vite + React.

Implement the component in `src/App.jsx`.

## Packages

No additional packages are required.

## How we check

- Build verification.
- Hidden automated tests for:
  - Initial tooltip visibility and ARIA association.
  - Pointer hover activation and dismissal.
  - Keyboard focus activation and blur dismissal.
  - Escape dismissal.
  - Pointer movement between trigger and tooltip.

## Local verify

```bash
pnpm case:validate
pnpm case:dry-run frontend-accessible-tooltip-react
```
