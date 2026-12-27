# DummyJSON Shop 12/15: orders

DummyJSON has no orders API, so orders live in `localStorage["shop:orders:<userId>"]` (written by
step 11). The agent adds an order list, an order detail page with a status timeline, a demo control
to advance the status, cancelling before shipping, and buy again (one cart update).

## How we check

- `build: true`
- `tests/12-orders.test.jsx` (hidden, 11 tests):
  - guests go to login; empty state; newest first with status and total
  - detail: items, address, total and timeline states (`done` / `current` / `todo`)
  - advancing goes through every status to `delivered`, saves it and records `history`; controls hide at the end
  - cancel while `confirmed`; no cancel once `shipped`
  - buy again sends one merged cart PUT and opens the cart; a failure stays on the order
  - another user sees no orders and gets `order-not-found`
  - an order placed through checkout appears in the list
