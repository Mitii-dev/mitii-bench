# Active Navigation Links

## Goal

Highlight the current navigation link and update its active state when navigating between routes.

## Starter

`next-js` — Next.js App Router — shared navigation in `app/components/Navigation.jsx`.

## Packages

_None beyond the starter._

## Ecosystem

`js`

## How we check

- Build the Next.js application.
- Navigate between Home and Dashboard.
- Verify the correct page is displayed.
- Verify direct route loading.
- Verify the active navigation link using automated tests.

## Local verify

```bash
pnpm case:validate
pnpm case:dry-run frontend-active-navigation-links-next
```
