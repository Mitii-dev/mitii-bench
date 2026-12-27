# Step 11: checkout

Add a checkout at `#/checkout` (`checkout-page`), for logged-in users only. The cart page gets a `checkout-link`.

- List the cart lines as `checkout-item`s and show the step 10 summary. With an empty cart, show `checkout-empty` and no form.
- Address fields: `address-name`, `address-line1`, `address-city`, `address-state`, `address-zip` (5 digits) and `address-phone` (10 digits, ignoring formatting). Show `error-<field>` for each invalid field when the order is placed.
- Delivery radios `delivery-standard` (step 10 shipping rule) and `delivery-express` (always $14.99). Pass the choice to `priceCart` as a third argument `{ delivery }`.
- Payment is simulated. Never collect card details. A `payment-scenario` select has values `success`, `declined` and `insufficient-funds`. A failure shows `payment-error` (mentioning "declined" or "insufficient funds") and changes nothing, so the user can retry.
- `place-order`: validate, run the payment, then empty the cart with `PUT /carts/:id` and `products: []`. Only then save the order. If emptying fails, show `checkout-error` and save nothing. Disable the button while placing, and never create two orders.
- Append the order to `localStorage["shop:orders:<userId>"]` as `{ id: "ORD-…", userId, createdAt, status: "placed", items, address, delivery, coupon, pricing }`. `items` are the cart lines and `pricing` is the `priceCart` result. Clear the stored coupon.
- Then go to `#/order-confirmation/<orderId>` (`order-confirmation`), showing `confirmation-order-id` and the order total.
