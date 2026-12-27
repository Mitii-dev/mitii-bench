# Step 7: sorting and URL state

Add sorting to the products page and keep the list state in the URL.

- Add a `sort-select` with these option values: `relevance` (default, no sorting), `price-asc`, `price-desc`, `rating-desc`, `discount-desc`, `title-asc`. Send them as DummyJSON's `sortBy` and `order` params (`price`, `rating`, `discountPercentage`, `title`). Sorting works for all products, search and category.
- Keep the list state in the hash query: `#/products?q=…&category=…&sort=…&page=…` (`page` is 1-based). Leave out default values.
- Opening such a URL directly restores the search box, category, sort, page and the request.
- Every search, category, sort or page change adds a browser history entry, so Back and Forward move between list states. Coming back from a product page shows the same list.
- Changing search, category or sort goes back to page 1.
