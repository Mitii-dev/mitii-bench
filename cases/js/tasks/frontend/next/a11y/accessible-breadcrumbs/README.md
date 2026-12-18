# Accessible Breadcrumb Navigation

## Goal

Improve breadcrumb accessibility by identifying the current page using the appropriate aria-current value.

## Starter

`next-js` — Next.js App Router — implement in `app/page.jsx`.

## Packages

_None beyond the starter._

```bash
pnpm case:dry-run frontend-accessible-breadcrumbs-next
```

## How we check

- Build `check` in `task.yaml`.
- Hidden automated tests verify that exactly one breadcrumb item identifies the current page using `aria-current="page"`.
- `solution/` is dry-run only (never shown to the agent).
