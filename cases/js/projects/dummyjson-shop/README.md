# DummyJSON Shop

A 15-step project in which the agent grows one React storefront against the free
[DummyJSON](https://dummyjson.com) API. Each step is a short prompt, and after every step all earlier
steps' checks run again. See [`docs/PROJECTS.md`](../../../../docs/PROJECTS.md) for how projects run.

Steps 1–6 cover the core shop. Steps 7–15 add the rest of a real store that DummyJSON can back. When
the API has no endpoint (wishlist, orders, reviews) or never saves writes (products, users, carts),
the app keeps the data in the browser.

| Step | Feature | Data | Hidden tests |
| --- | --- | --- | --- |
| 1 | Login, session restore, logout, protected `#/cart` | `fetch` | 13 |
| 2 | Shared axios client: bearer token and 401-logout interceptors | `axios` (installed by the agent) | 10 |
| 3 | Product grid, pagination, search, categories, detail page | axios client | 14 |
| 4 | User cart page and header count, mirrored to `shop:cart` | axios client | 11 |
| 5 | Add to cart, quantities, remove, rollback on failure | axios client | 13 |
| 6 | Product comments (reviews and posted comments) kept per product | axios client | 9 |
| 7 | Sorting (`sortBy`/`order`); search, category, sort and page in the URL; Back/Forward | axios client | 13 |
| 8 | Wishlist per user or guest, header count, move to cart, guest merge on login | `localStorage` | 11 |
| 9 | Compare up to 4 products in a table of real fields | `GET /products/:id` | 10 |
| 10 | Pure `priceCart()` in integer cents, order summary, coupons | pure function + `localStorage` | 12 |
| 11 | Checkout: address validation, delivery, simulated payment (no card data), one order | `PUT /carts/:id` + `localStorage` | 13 |
| 12 | Order history, status timeline, cancel, demo status advance, buy again | `localStorage` + cart PUT | 11 |
| 13 | Reviews: one per user, edit/delete, verified purchase, star filter | `localStorage` | 11 |
| 14 | Admin product CRUD (`role` from `/auth/me`) with a local catalog overlay shoppers see | `POST`/`PUT`/`DELETE /products` | 12 |
| 15 | Account from `/users/:id` with sensitive fields kept out, profile edit, address book | `GET`/`PUT /users/:id` | 11 |

## Seed

Step 1's `seed/` sets up the shell that the prompts refer to:

- a header with test ids `brand`, `nav-products`, `nav-cart`, `user-menu` and `page-content`
- `src/router.js`, a hash router with `useRoute()` and `navigate()`
- placeholder pages
- `src/api/config.js` (`API_BASE_URL`) and `src/format.js` (`formatPrice`)
- `PRODUCT.md`, which holds the product vision and the shared conventions

## Grading

- Each step has `build: true` and runs its own hidden Vitest file. Step 2 also checks that `axios` is
  installed and used in `src/api/client.js`.
- The hidden tests mock dummyjson.com with MSW (`steps/01-login-fetch/tests/support/dummyjson.js`), using
  fixtures recorded from the live API. The mock copies DummyJSON's real behavior:
  - writes are never saved; `POST /products/add` always answers id 195
  - `PUT /carts/:id {merge: true}` merges into the original cart
  - the users API returns passwords, card numbers and other sensitive fields
  - error messages and status codes match the live API
- There are two demo accounts: `emilys` (id 1, role `admin`, has a cart) and `averyp` (id 16, role
  `user`, no cart). They are used for per-user isolation and admin checks.
- Request shape is checked inside the handlers: query strings, JSON bodies and `Authorization`
  headers. A `fetch` spy tells login (which must use `fetch`) apart from everything else (which must
  use axios).
- Every test renders a freshly imported app, like a page load, so module-level state doesn't leak
  between tests.
- The spec's safety rules are tested:
  - checkout has no card fields
  - the password, SSN, card number, IBAN, wallet, IP and MAC from the users API never reach the DOM, `localStorage` or `sessionStorage`
  - profile updates send only the edited fields

## Verify

```bash
pnpm project:dry-run dummyjson-shop                              # all 15 steps plus regressions
pnpm project:dry-run dummyjson-shop --step-from=11 --step-to=11  # one step from a checkpoint
pnpm bench --project=dummyjson-shop                              # Mitii builds the whole shop
```

Re-record the fixtures (needs network):

```bash
node cases/js/projects/dummyjson-shop/scripts/record-fixtures.mjs
```

The tests were checked in four ways:

- each step's tests fail on the previous step's solution
- deliberately broken versions of the solution are all caught: 23 for steps 1–6 and 23 for steps 7–15. Examples include tax charged before the coupon, an order saved when emptying the cart failed, a role read from the login response, and the raw users response cached in storage
- the suite was rerun repeatedly, including under parallel load, with no flaky results
- the starter's `node_modules` is unchanged after full runs
