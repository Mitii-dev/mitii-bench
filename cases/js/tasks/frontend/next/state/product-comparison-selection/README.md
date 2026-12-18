# Product Comparison Selection

## Goal

Allow users to select and manage products in a comparison list with duplicate prevention and a maximum selection limit.

## Starter

`next-js` — Next.js App Router — implement in `app/page.jsx`.

## Packages

_None beyond the starter._

## How we check

- Project build.
- Initial empty comparison list.
- Adding products to the comparison list.
- Preventing duplicate selections.
- Enforcing the maximum of three selected products.
- Removing a selected product.
- Selecting another product after removing an existing selection.
- Keeping the selection count synchronized.

## Local verify

```bash
pnpm case:validate
pnpm case:dry-run frontend-product-comparison-selection-next
```
