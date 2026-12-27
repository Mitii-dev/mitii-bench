# DummyJSON Shop 1/15: login with fetch

First step of the [`dummyjson-shop`](../../README.md) project. `seed/` holds the shop shell that every
later step builds on: header test ids, a hash router, placeholder pages, `API_BASE_URL`,
`formatPrice` and `PRODUCT.md`.

The agent adds login with `fetch` (`POST /auth/login`), session storage in `localStorage["shop:auth"]`,
session restore with `GET /auth/me`, logout and a protected `#/cart` route.

## How we check

- `build: true`
- `tests/01-login.test.jsx` (hidden, 13 tests):
  - login request shape (JSON body, sent through `fetch`), tokens stored, first name in `user-menu`, redirect to `#/products`
  - submit disabled while pending
  - API error messages for 400 and 500, network failure, error cleared on retry
  - restore via `/auth/me` with the bearer token, no redirect while restoring, 401 clears the session
  - protected route redirect, public products page, logout, session kept after reload

## Shared test support

`tests/support/` and `tests/fixtures/` live only in this step. The runner copies the tests of steps
1..N before checking step N, so every step gets them.

- `support/dummyjson.js`: an MSW mock of dummyjson.com, including its quirk of never saving writes
- `support/app.js`: a fresh app render per test, like a page load

Re-record the fixtures with `node cases/js/projects/dummyjson-shop/scripts/record-fixtures.mjs`.
