# Accessible Tooltip

## Goal

Build an accessible tooltip supporting pointer hover, keyboard focus,
Escape dismissal, and ARIA description association.

## Starter

`next-js` — Next.js App Router.

Implement the page in `app/page.jsx`.

## Packages

No additional packages are required.

## How we check

- Next.js production build.
- Initial tooltip visibility and ARIA association.
- Pointer hover activation and dismissal.
- Pointer movement between trigger and tooltip.
- Keyboard focus activation and blur dismissal.
- Escape dismissal without focus loss.
- ARIA association after dismissal.

## Local verify

```bash
pnpm case:validate
pnpm case:dry-run frontend-accessible-tooltip-next
```
