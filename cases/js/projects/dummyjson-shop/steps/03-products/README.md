# DummyJSON Shop 3/15: products

The agent adds a product grid on `#/products`, a detail page on `#/products/:id`, and these features
on the grid:

- 12 per page, with `limit` and `skip`
- search on submit
- a category filter
- loading, error with retry, and empty states

## How we check

- `build: true`
- `tests/03-products.test.jsx` (hidden, 14 tests):
  - first-page request (`limit=12`, `skip=0`, through axios), card content, `Page 1 of 3`
  - loading state
  - next and previous pages, last page disabled
  - search only on submit, a new search starts at page 1, an empty search resets
  - empty state
  - category pagination and reset
  - search clears the category
  - error with retry
  - detail page from a card and from the URL, switching ids
  - a 404 shows the API message, and other errors show the error state

The fixtures hold products 1–30 (beauty 5, fragrances 5, furniture 5, groceries 15), so the
pagination numbers are deterministic.
