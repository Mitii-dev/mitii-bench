# Nested Dashboard Routes

Tests nested dashboard navigation using the Next.js App Router.

## Expected behavior

- `/dashboard/overview` displays the Overview page.
- `/dashboard/activity` displays the Activity page.
- Both pages render inside the shared dashboard layout.
- Navigation between the pages keeps the shared layout visible.

## Ecosystem

`js`

## Starter

`react-js`

## How we check

- Next.js production build.
- Browser navigation from Overview to Activity.
- Browser navigation back to Overview.
- Shared layout remains visible during navigation.
- Inactive child content is no longer displayed.

## Local verify

```bash
pnpm case:validate
pnpm case:dry-run frontend-nested-dashboard-routes-next
```
