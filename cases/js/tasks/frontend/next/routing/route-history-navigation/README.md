# Route History Navigation

## Goal

Implement navigation across multiple pages and support browser Back and Forward navigation while keeping the displayed page synchronized with the URL.

## Starter

`next-js` — Next.js App Router — implement routes in the `app/` directory.

## Packages

_None beyond the starter._

## How we check

- Build the Next.js application.
- Navigate between Home, Dashboard, and Settings.
- Verify browser Back navigation restores previous routes.
- Verify browser Forward navigation restores the next routes.
- Verify the displayed page matches the browser history.

## Local verify

```bash
pnpm case:validate
pnpm case:dry-run frontend-route-history-navigation-next
```
