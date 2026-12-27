# DummyJSON Shop 9/15: compare

The agent adds compare toggles (max 4, stored in `localStorage["shop:compare"]`) and a `#/compare`
page that fetches each product and builds a side-by-side table from real DummyJSON fields (price,
rating, brand, stock, warranty, shipping, returns), highlighting the best price and rating.

## How we check

- `build: true`
- `tests/09-compare.test.jsx` (hidden, 10 tests):
  - toggles on cards and the detail page share one ordered list, with a header count
  - a 5th product is refused with `compare-error`; after removing one, adding works and the error clears
  - each product is loaded with `GET /products/:id`; columns follow the stored order
  - price, rating, stock and the spec fields come from the API, with `—` for a missing brand
  - `data-best` on the lowest price and the highest rating
  - removing a column updates storage; under 2 products shows `compare-empty`; clear empties everything
  - the list survives a reload; ids that return 404 are dropped
