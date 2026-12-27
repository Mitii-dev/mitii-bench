# DummyJSON Shop 14/15: admin products

The agent adds an admin-only product manager. It checks `role` from `/auth/me`, which the login response
doesn't include. Create, edit and delete go through DummyJSON's `POST /products/add`, `PUT` and
`DELETE` endpoints. Because the API never saves anything (and always returns id 195 for new products),
changes are kept in a local overlay (`shop:catalog`) that the shopper pages read too.

## How we check

- `build: true`
- `tests/14-admin-products.test.jsx` (hidden, 12 tests):
  - guests go to login; a `user`-role account sees `admin-denied` and no admin link
  - the role is known right after a form login (non-admin denied, admin gets the link and the page)
  - every product loaded with `limit=0`; form validation sends nothing when invalid
  - create sends the right body (numbers as numbers) and stores `local-1`, `local-2` despite the API's fixed id
  - created products appear first for shoppers (all and matching category), open without the API, and can't be added to the cart
  - edit sends `PUT /products/1`, stores the update, and shoppers see the new price
  - delete sends `DELETE /products/2`, hides it from shoppers, and its page shows `product-not-found`
  - local products are edited and deleted with no API calls; an API error leaves the catalog unchanged
  - changes survive a reload
