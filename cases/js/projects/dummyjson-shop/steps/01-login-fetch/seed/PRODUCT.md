# DummyJSON Shop

A React storefront on top of the free [DummyJSON](https://dummyjson.com) API.
Shoppers sign in with a demo account, browse and search products, keep a cart and comment on products.
Later the shop grows into a full store: wishlist, compare, checkout, orders, reviews, admin tools and an account page.
The app grows one feature at a time, and every change must keep the earlier features working.

## Conventions

- `src/App.jsx` exports `App`, which renders the whole app including any providers. `src/main.jsx` only mounts it.
- The API base URL lives in `src/api/config.js`. Don't hard-code it anywhere else.
- Routes are hash based (`src/router.js`): `#/login`, `#/products`, `#/products/:id`, `#/cart`.
- Format money with `formatPrice` from `src/format.js`.
- Keep existing `data-testid` attributes. New UI uses the ids named in each task.
- Browser storage keys start with `shop:`.
- DummyJSON answers writes but never saves them. When a feature needs data to persist, keep it in the browser.
- Demo accounts: `emilys` / `emilyspass` (admin) and `averyp` / `averyppass` (customer).

## Safety

- Never store passwords. Only the tokens from the login response go into storage.
- Never ask for or store real payment details.
- The users API returns sensitive fields (password, bank card, SSN and more). Never show or store them.
