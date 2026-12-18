# Accessible Sortable Table

## Goal

Implement an accessible sortable table with correctly synchronized sorting controls and `aria-sort` states.

## Starter

`react-js` — Vite + React.

Implement the functionality in `src/App.jsx`.

## Packages

No additional packages required.

## How we check

- The application builds successfully.
- The table initially displays the specified unsorted rows.
- The Name column provides an accessible sorting button.
- The first click sorts rows in ascending order.
- The second click sorts rows in descending order.
- The column header exposes the correct `aria-sort` value for each state.

## Local verify

```bash
pnpm case:validate
pnpm case:dry-run frontend-accessible-sortable-table-react-react
```
