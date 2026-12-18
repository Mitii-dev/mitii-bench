# Accessible Skip Navigation

## Goal

Implement an accessible skip link that becomes visible on keyboard
focus and transfers focus to the main content when activated.

## Starter

`next-js` — Next.js App Router — implement in `app/page.jsx`.

## Packages

_None beyond the starter._

## How we check

- The Next.js application builds successfully.
- Keyboard navigation focuses the skip link.
- The focused skip link becomes visible.
- Activating it transfers focus to the main landmark.

```bash
pnpm case:dry-run frontend-accessible-skip-navigation-next
```
