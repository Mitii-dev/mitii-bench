# Accessible Live Region Announcements

## Goal

Implement accessible announcements for asynchronous status changes using appropriate live-region semantics.

## Starter

`next-js` — Next.js App Router.

Implement the functionality in `app/page.jsx` as a Client Component.

## Packages

No additional packages required.

## How we check

- The application builds successfully.
- A status region exists before saving begins.
- The saving progress message is announced through the status region.
- The completion message is announced through the same status region.

## Local verify

```bash
pnpm case:validate
pnpm case:dry-run frontend-accessible-live-region-next-next
```
