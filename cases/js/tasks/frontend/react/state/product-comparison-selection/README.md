# Product Comparison App

## Goal

Build a functional product comparison application that supports catalog discovery, product search, category filtering, dynamic dashboard updates, product selection, comparison tables, specification difference highlighting, duplicate prevention, selection limits, product removal, and clearing the comparison list.

## Starter

`react-js` — Vite + React — implement in `src/App.jsx`.

## Packages

_None beyond the starter._

## How we check

- Project build.
- Initial dashboard and catalog state.
- Product cards displaying name, brand, category, price, and rating.
- Searching products by name or brand.
- Case-insensitive partial search.
- Clearing search and restoring the catalog.
- Filtering products by category.
- Combining search and category filtering.
- Displaying a no-results state.
- Adding products to the comparison list.
- Updating selected product count and available comparison slots.
- Preventing duplicate selections.
- Disabling the add-to-compare button for selected products.
- Enforcing the maximum of three selected products.
- Displaying the comparison limit message.
- Showing a comparison table when at least two products are selected.
- Comparing brand, category, price, rating, processor, RAM, storage, display, and battery.
- Highlighting specification values that differ.
- Removing individual selected products.
- Updating the comparison table after removal.
- Clearing all selected products.
- Displaying empty and cleared comparison states.

## Local verify

```bash
pnpm case:validate
pnpm case:dry-run frontend-product-comparison-selection-react
```
