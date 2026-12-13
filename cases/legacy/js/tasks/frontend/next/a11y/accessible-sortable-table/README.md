# Accessible Sortable Table

Tests accessible table sorting, verifying that sort controls update row order and expose the correct `aria-sort` state.

## Requirements

- Semantic HTML table.
- Sortable Name column.
- Ascending and descending sorting.
- Correct `aria-sort` values.
- Sort direction synchronized with row order.

## Checks

- Next.js build check.
- Behavioral test for initial state, ascending sorting, descending sorting, and repeated toggling.

## Local verify

```bash
pnpm case:validate
pnpm case:dry-run frontend-accessible-sortable-table-next
```
