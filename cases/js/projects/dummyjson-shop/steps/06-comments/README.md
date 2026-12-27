# DummyJSON Shop 6/15: comments

The agent shows a product's `reviews` as comments and adds a comment form for logged-in users. The
form posts to `POST /comments/add`, using the product id as the post id. Added comments are kept in
`localStorage["shop:comments:<productId>"]`.

## How we check

- `build: true`
- `tests/06-comments.test.jsx` (hidden, 9 tests):
  - reviews rendered with author, rating and text
  - logged-out users see a login link instead of the form
  - request body `{ body, postId, userId }` sent through axios, returned comment appended, input cleared
  - comments saved per product, shown after a reload only on their product, new ones appended after stored ones
  - an empty comment sends no request
  - submit disabled while posting
  - an API error is shown and the draft kept
