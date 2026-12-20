# Product Comparison App

## Summary

Tests product catalog discovery, search and category filtering, dynamic dashboard state, product comparison, selection limits, removal, clearing, and specification difference highlighting.

## Starter

`next-js` — Next.js App Router — implement in `app/page.jsx`.

## Packages

None beyond the starter.

## How we check

- Project build.
- Initial dashboard and catalog state.
- Product cards displaying name, brand, category, price, and rating.
- Search by product name or brand, including case-insensitive partial matching.
- Clear search and restore catalog.
- Filter products by category and combine filters.
- Display no-results state.
- Add products to comparison and update dashboard.
- Prevent duplicate selections.
- Enforce maximum of three selected products.
- Display comparison table for at least two selected products.
- Compare brand, category, price, rating, processor, RAM, storage, display, and battery.
- Highlight differing specification values.
- Remove individual products and update comparison.
- Clear all selected products.

## Local verify

```bash
pnpm case:validate
pnpm case:dry-run frontend-product-comparison-selection-next
```
