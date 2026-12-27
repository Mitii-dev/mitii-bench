# DummyJSON Shop 8/15: wishlist

DummyJSON has no wishlist endpoint, so the agent keeps a wishlist per user (or for guests) in
`localStorage`. It adds toggles on cards and the detail page, a header count, a `#/wishlist` page with
remove and move-to-cart, and merges the guest list into the user's list on login.

## How we check

- `build: true`
- `tests/08-wishlist.test.jsx` (hidden, 11 tests):
  - guests save and unsave from the grid (`aria-pressed`, header count, `shop:wishlist:guest`)
  - the detail page toggle and the grid share one list
  - logged-in users' lists are stored under `shop:wishlist:<userId>` and kept after a reload
  - a second user doesn't see the first user's list
  - the wishlist page lists title and price, remove works, empty state, header link goes to `#/wishlist`
  - move to cart sends the cart PUT and removes the item only on success; a failure keeps it and shows the error
  - guests' move to cart goes to login and sends no cart request
  - on login the guest list is merged without duplicates and cleared; logging out shows the empty guest list
  - saving and removing make no API requests
