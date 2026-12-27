# Step 13: product reviews

Add a `reviews` section to the product detail page. DummyJSON can't save reviews, so keep them in the browser. Leave the comments from step 6 as they are.

- Show `review-average` (one decimal) and `review-count` over the product's API `reviews` plus the local reviews.
- Store local reviews in `localStorage["shop:reviews:<productId>"]` as `{ id, productId, userId, author, rating, body, verified, createdAt, updatedAt? }`. `author` is the user's first and last name.
- List them as `local-review`s with `local-review-author`, `local-review-rating` (`4/5`), `local-review-body`, and a `local-review-verified` badge when `verified`.
- Logged-in users get a `review-form` with `review-rating` (a select, values 1 to 5), `review-body` and `review-submit`. A rating and at least 10 characters are required, otherwise show `review-error`. Guests see a `review-login` link to `#/login`.
- One review per user per product. Once posted, the form is replaced by their review with `review-edit` (edits it in place, setting `updatedAt`) and `review-delete`. Other users' reviews have neither.
- `verified` is true when the user has a delivered order containing the product.
- A `review-filter` select (`all`, `5` … `1`) filters the local reviews. Show `review-filter-empty` when nothing matches.
