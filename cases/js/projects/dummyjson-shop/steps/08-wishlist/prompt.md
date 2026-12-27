# Step 8: wishlist

DummyJSON has no wishlist API, so keep it in the browser.

- Add a `wishlist-toggle` button to every product card and to `product-detail`. Use `aria-pressed` for the saved state.
- Store the list in `localStorage["shop:wishlist:<userId>"]` for logged-in users, or `localStorage["shop:wishlist:guest"]` for guests. It's an array of `{ id, title, price, thumbnail }` in the order saved. Users never see each other's lists.
- Show the count in the header as `wishlist-count`, linking to `#/wishlist`.
- The `#/wishlist` page (`wishlist-page`) lists `wishlist-item`s with `wishlist-item-title`, `wishlist-item-price`, `wishlist-remove` and `wishlist-move-to-cart`. Show `wishlist-empty` when there are none.
- Move to cart adds the product to the cart, then removes it from the wishlist only if the cart update worked. Guests are sent to login and keep the item.
- On login, merge the guest list into the user's list (no duplicates) and clear the guest list.
