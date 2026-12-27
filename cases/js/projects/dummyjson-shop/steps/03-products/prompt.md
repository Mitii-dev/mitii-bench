# Step 3: products

Build the products pages using the axios client in `src/api/client.js`.

`#/products` (public):
- Load `GET /products?limit=12&skip=<page × 12>` and render `product-card`s inside `product-grid`. Each card has `product-title`, `product-price` (use `formatPrice`) and a `product-link` to `#/products/<id>`.
- Pagination: `page-prev` and `page-next` (disabled at the ends), plus a `page-indicator` reading like `Page 2 of 3`.
- Search: a form with `search-input` and `search-submit`. Search only on submit, with `GET /products/search?q=…&limit=12&skip=…`. An empty search shows all products again.
- Category filter: a `category-select` whose options come from `GET /products/categories` (option value = `slug`, plus an "All" option with value `""`). Picking a category loads `GET /products/category/<slug>?limit=12&skip=…`.
- Searching clears the category, and picking a category clears the search. Every new search or filter starts at page 1.
- States: `products-loading` while loading, `products-error` with a `products-retry` button on failure, and `products-empty` when nothing matches.

`#/products/:id`:
- Load `GET /products/<id>` and show `product-detail` with `product-detail-title`, `product-detail-price` and `product-detail-description`.
- Show `product-loading` while loading. On a 404, show the API message in `product-not-found`; show other errors in `product-error`.
