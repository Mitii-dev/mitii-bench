# DummyJSON Shop 7/15: sorting and URL state

The agent adds a sort select that maps to DummyJSON's `sortBy`/`order` params. Search, category,
sort and page move into the hash query (`#/products?category=groceries&sort=price-asc&page=2`), so
lists can be shared, reloaded, and navigated with Back and Forward.

## How we check

- `build: true`
- `tests/07-sort-url-state.test.jsx` (hidden, 13 tests):
  - each sort option sends the right `sortBy`/`order` and is written to the URL
  - the list shows the API's sorted order, and `relevance` removes the sort
  - category + sort + page, and search + sort, restored from a directly opened URL (inputs and request)
  - search, category and page changes written to the URL; changing the sort resets to page 1
  - Back and Forward step through list states
  - coming back from a product page shows the same filtered page
