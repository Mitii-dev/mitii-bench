# DummyJSON Shop 10/15: pricing and coupons

The agent writes a pure `priceCart(lines, couponCode)` in `src/checkout/pricing.js` that works in
integer cents (subtotal, product discounts from the API's `discountedTotal`, coupon, shipping, 8% tax,
total). It then adds an order summary and a coupon form to the cart page. The coupons are `WELCOME10`
(10% off), `SAVE20` ($20 off from $100) and `FREESHIP`.

## How we check

- `build: true`
- `tests/10-pricing-coupons.test.jsx` (hidden, 12 tests):
  - `priceCart` unit tests with exact cents for the starting cart, a small cart (shipping), an empty cart and each coupon
  - all amounts are integers; `SAVE20` under $100 and unknown codes give `couponError` and no discount
  - the cart page summary matches (`-$3.94` discount, `Free` shipping, `$5.76` tax, `$77.76` total)
  - applying a coupon updates the summary, stores the code and survives a reload; unknown codes aren't stored
  - removing a coupon; `SAVE20` stops applying under $100 and comes back above it
  - `FREESHIP` on a small cart; coupons make no API requests
