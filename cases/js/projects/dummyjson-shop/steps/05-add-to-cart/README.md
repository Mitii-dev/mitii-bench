# DummyJSON Shop 5/15: add to cart

The agent adds `add-to-cart` buttons on the grid and the detail page, plus quantity and remove controls
on the cart page. If a change fails, the cart rolls back and the error is shown.

## Why `merge: false` with the full list

DummyJSON never saves writes, and `PUT /carts/:id {merge: true}` merges into the *original* server cart.
Removed lines and earlier additions would come back. Sending the full list with `merge: false`
returns exactly the cart the UI expects. The mock in `tests/support/dummyjson.js` copies the live
merge behavior, so a `merge: true` implementation fails the remove test.

## How we check

- `build: true`
- `tests/05-add-to-cart.test.jsx` (hidden, 13 tests):
  - a full-list PUT for a new product and for an existing one, from the grid and the detail page
  - `POST /carts/add` when the user has no cart, then a PUT to the new cart id
  - totals and count come from the response: a mocked response with impossible totals must be shown as-is
  - increase and decrease, with decrease disabled at 1
  - remove a line, remove every line to reach the empty state
  - rollback with `cart-action-error` on the grid and on the cart page
  - changes kept after a reload without refetching
  - logged-out shoppers go to login
