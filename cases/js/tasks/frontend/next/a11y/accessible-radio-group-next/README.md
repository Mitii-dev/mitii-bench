# Accessible Radio Group

## Goal

Build an accessible radio group with correct semantics, single selection, and arrow-key navigation.

## Starter

`next-js` — Next.js App Router.

Implement the component in `app/page.jsx` as a client component.

## Packages

_None beyond the starter._

## How we check

- Next.js production build.
- Radiogroup and radio accessibility semantics.
- Accessible group and option names.
- Initial selection and single-selection behavior.
- Selection updates through pointer interaction.
- ArrowUp and ArrowDown keyboard navigation.
- Focus and selection synchronization.
- Keyboard navigation wrapping.

## Local verification

```bash
pnpm case:validate
pnpm case:dry-run frontend-accessible-radio-group-next
```
