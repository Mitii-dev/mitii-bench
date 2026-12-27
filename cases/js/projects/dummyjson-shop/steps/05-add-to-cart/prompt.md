# Step 5: add to cart

Let shoppers change their cart, using the axios client.

- Put an `add-to-cart` button on every `product-card` and in `product-detail`. Logged-out shoppers go to `#/login` with no request.
- If the user has a cart, send the whole new list with `PUT /carts/<cartId>` and `{ merge: false, products: [{ id, quantity }, …] }`. Adding an existing product increases its quantity by 1. DummyJSON doesn't save writes, so `merge: true` would bring back the old lines.
- Without a cart, create one with `POST /carts/add` and `{ userId, products: [{ id, quantity: 1 }] }`, then update it with `PUT` as above.
- On `#/cart`, each `cart-line` gets `qty-increase`, `qty-decrease` (disabled at 1) and `remove-line`, all using the same `PUT`.
- The response cart is the source of truth: lines, `cart-total` and `cart-count` come from it, and it replaces `shop:cart`.
- If a change fails, keep or restore the previous cart (UI and `shop:cart`) and show the API message in `cart-action-error`, visible on any page.
