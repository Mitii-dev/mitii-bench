# Step 4: cart

Show the logged-in user's cart, using the axios client.

- After login or session restore, load the cart once at app level. If `localStorage["shop:cart"]` holds a cart whose `userId` matches the user, use it without a request (DummyJSON never saves writes). Otherwise call `GET /carts/user/<userId>`, take the first cart (or none), and save it to `shop:cart`.
- Header: while logged in, show `cart-count` (the cart's `totalQuantity`, `0` without a cart) next to `nav-cart`. Don't request a cart when logged out.
- `#/cart` page: one `cart-line` per product, each with `cart-line-title` and `cart-line-qty`. Show `cart-total` as the cart's `discountedTotal` using `formatPrice`.
- States: `cart-loading` while loading, `cart-empty` without a cart or products, and `cart-error` with a `cart-retry` button on failure.
- Logout removes `shop:cart`.
