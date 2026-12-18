# Accessible Treeview

## Goal

Build an accessible hierarchical treeview with keyboard navigation.

## Starter

`next-js` — Next.js App Router — implement in `app/page.jsx` as a client component (`"use client"`).

## Packages

_None beyond the starter._

```bash
pnpm case:dry-run frontend-accessible-treeview-next
```

## How we check

- Declarative UI checks in `task.yaml` under `checks:`
- `build: true` verifies the Next.js application builds.
- `ui:` checks tree accessibility, keyboard navigation, expanded states, and focus behavior.
- `solution/` is dry-run only (never shown to the agent).
