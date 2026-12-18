# Accessible Live Region Announcements

## Goal

Implement accessible announcements for asynchronous status changes using appropriate live-region semantics.

## Starter

`react-js` — Vite + React.

Implement the functionality in `src/App.jsx`.

## Packages

No additional packages required.

## How we check

- The application builds successfully.
- A status region exists before saving begins.
- The saving progress message is announced through the status region.
- The completion message is announced through the same status region.

```bash
pnpm case:dry-run frontend-accessible-live-region-react
```
