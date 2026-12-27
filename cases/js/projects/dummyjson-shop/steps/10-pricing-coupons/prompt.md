# Step 10: order summary and coupons

Add an order summary and coupons to the cart page. Do all money math in integer cents.

Create `src/checkout/pricing.js` exporting `priceCart(lines, couponCode)`. `lines` are cart lines as the API returns them. It returns `{ subtotal, productDiscount, couponDiscount, shipping, tax, total, coupon, couponError }`, with every amount in integer cents:

- `subtotal`: each line's `price` × `quantity`.
- items = the sum of the lines' `discountedTotal`. `productDiscount` = `subtotal` − items.
- Coupons (trim and ignore case):
  - `WELCOME10`: 10% off items, rounded to the nearest cent.
  - `SAVE20`: $20 off when items are $100.00 or more.
  - `FREESHIP`: free shipping.
  - `coupon` is the applied code in upper case, or `null`. A code that is unknown or doesn't qualify gives `coupon: null`, no discount, and a `couponError` message.
- `shipping`: $4.99, free when items are $50.00 or more, with `FREESHIP`, or when the cart is empty.
- `tax`: 8% of (items − `couponDiscount`), rounded to the nearest cent. Shipping isn't taxed.
- `total` = items − `couponDiscount` + `shipping` + `tax`.

On the cart page:

- Show `summary-subtotal`, `summary-discount` (as `-$3.94`), `summary-coupon` (only when the coupon discount is above 0), `summary-shipping` (`Free` or `$4.99`), `summary-tax` and `summary-total`.
- Add `coupon-input` and `coupon-apply`. Store only valid codes, in `localStorage["shop:coupon"]` (plain upper-case string). Show the applied code in `coupon-applied` with a `coupon-remove` button. Show problems in `coupon-error`.
- If a stored coupon stops qualifying (e.g. `SAVE20` after lowering a quantity), keep it stored but don't apply it, and show `coupon-error`. It applies again once the cart qualifies.
