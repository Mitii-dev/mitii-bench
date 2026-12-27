# Step 14: admin products

Add product management at `#/admin/products` (`admin-page`).

- Only for users whose `role` is `admin`. The role comes from `GET /auth/me`; the login response doesn't include it. Logged-in non-admins see `admin-denied`, guests go to login. Show a `nav-admin` header link to admins only.
- List every product with one `GET /products?limit=0` as `admin-product-row`s with `admin-product-title`, `admin-product-price`, `admin-edit` and `admin-delete`.
- An `admin-form` with `admin-title`, `admin-price`, `admin-stock`, `admin-category` (a select of the API categories, by slug), `admin-description` and `admin-save`. Title is required, price must be above 0, and stock must be a whole number of 0 or more. Show `admin-error-<field>` and send nothing when invalid. `admin-edit` fills the form to edit that product.
- DummyJSON answers writes but never saves them, so keep a local overlay in `localStorage["shop:catalog"]`: `{ created: [...], updated: { "<id>": { ...fields } }, deleted: [ids] }`.
  - Create: `POST /products/add` with `{ title, price, stock, category, description }` (numbers as numbers). The API always returns id 195, so store the product in `created` with your own id: `local-1`, `local-2`, …
  - Edit an API product: `PUT /products/:id`, then save the fields in `updated`. Delete one: `DELETE /products/:id`, then add the id to `deleted`.
  - Local products are edited and deleted only in the overlay, with no API calls.
  - On an API error, show `admin-error` and change nothing.
- Shoppers see the overlay: updates on cards and the detail page, deleted products hidden (`product-not-found` on their page), and created products first on page 1 of the unsorted all-products or matching-category list. `#/products/local-1` works without the API. Created products can't be added to the cart (disabled `add-to-cart`).
