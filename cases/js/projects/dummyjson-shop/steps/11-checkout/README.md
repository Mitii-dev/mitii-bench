# DummyJSON Shop 11/15: checkout

The agent builds a protected `#/checkout` page with address validation, standard or express delivery,
and a simulated payment (success, declined or insufficient funds) that never asks for card details.
A successful order empties the cart with `PUT /carts/:id` (`products: []`), then saves exactly one
order in `localStorage["shop:orders:<userId>"]` and shows a confirmation page.

## How we check

- `build: true`
- `tests/11-checkout.test.jsx` (hidden, 13 tests):
  - guests go to login; the cart's checkout link opens the page with the items and summary; empty-cart state
  - every address field is required; ZIP and phone formats are checked; no request or order when invalid
  - no card-number, CVV or expiry fields
  - express delivery is $14.99 and updates the total
  - a successful order: confirmation URL and id, stored order fields (items, address, pricing in cents, coupon), empty-list PUT, cart count 0
  - a coupon is used and then cleared
  - declined and insufficient-funds payments show the reason, change nothing and can be retried
  - double clicks make one order; a failed cart PUT saves no order and shows `checkout-error`
