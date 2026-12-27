# DummyJSON Shop 13/15: reviews

The agent adds a reviews section kept in `localStorage["shop:reviews:<productId>"]`. Each user gets
one review per product, which they can edit or delete. A review is marked verified when the user has a
delivered order (from steps 11 and 12) containing the product. The section also has an average over
API and local ratings, and a star filter.

## How we check

- `build: true`
- `tests/13-reviews.test.jsx` (hidden, 11 tests):
  - guests get a login link; average and count come from the API reviews, then include new local ones
  - posting a review: author name, `2/5`, stored fields, form replaced by the user's review
  - a rating and 10+ characters are required
  - one review per user, also after a reload; edit in place (prefilled, `updatedAt`); delete brings the form back
  - other users' reviews have no edit or delete
  - verified only with a delivered order containing the product (not a shipped one)
  - the star filter, including the empty state
  - reviews are per product and make no API requests
