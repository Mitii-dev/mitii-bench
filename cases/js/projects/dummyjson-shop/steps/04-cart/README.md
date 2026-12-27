# DummyJSON Shop 4/15: cart

The agent loads the logged-in user's cart at app level and adds:

- a `cart-count` badge in the header
- the `#/cart` page with its lines, the discounted total, and empty, loading and error states

DummyJSON never saves writes, so the cart is mirrored to `localStorage["shop:cart"]`, and a stored
cart for the same user is used instead of refetching.

## How we check

- `build: true`
- `tests/04-cart.test.jsx` (hidden, 11 tests):
  - `GET /carts/user/1` with the bearer token through axios
  - lines, quantities and `cart-total` match the response
  - the count shows in the header on every page and right after login
  - the cart is mirrored to storage
  - a stored cart for the same user is used without a request, while one for another user is ignored
  - loading, empty, and error with retry
  - logout clears the cart
  - no cart request while logged out
