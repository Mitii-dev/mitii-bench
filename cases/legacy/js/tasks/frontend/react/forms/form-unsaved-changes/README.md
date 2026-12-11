# Form Unsaved Changes Warning

Tests form unsaved-changes functionality, including warnings during in-app navigation, browser navigation, refreshing, and closing a tab, while ensuring unchanged or saved forms do not trigger warnings.

## Starter

`react-js` — Vite + React.

## Packages

_None beyond the starter._

## How we check

- Build check.
- Declarative UI checks for clean navigation, warning display, staying on the form, leaving without saving, and navigation after saving.
- Hidden tests for browser beforeunload behavior.

## Local verify

```bash
pnpm case:validate
pnpm case:dry-run frontend-form-unsaved-changes-react
```
