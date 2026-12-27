# Step 1: log in with fetch

Read `PRODUCT.md` first. Add login to the shop using `fetch` (no new packages).

- The `#/login` page has inputs `login-username` and `login-password` and a submit button `login-submit`.
- Submitting sends `POST {API_BASE_URL}/auth/login` with the JSON body `{ username, password }`.
- Disable `login-submit` while the request is pending. On failure, show the API's `message` (for example "Invalid credentials") in `login-error`. On a network failure, show a readable error there.
- On success, save `{ accessToken, refreshToken }` as JSON in `localStorage["shop:auth"]` and go to `#/products`. `user-menu` then shows the user's first name and a `logout-button`. `login-link` only shows when logged out.
- On page load, if `shop:auth` exists, restore the user with `GET /auth/me` (`Authorization: Bearer <accessToken>`). A 401 clears `shop:auth` and leaves the user logged out.
- `#/cart` requires login: redirect logged-out users to `#/login`, but don't redirect while the session is still being restored. The products pages stay public.
- Logout clears `shop:auth` and goes to `#/login`.
