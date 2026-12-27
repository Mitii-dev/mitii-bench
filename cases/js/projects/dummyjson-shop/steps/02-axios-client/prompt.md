# Step 2: shared axios client

Install `axios` (a regular dependency) and create `src/api/client.js`. Its default export is an axios instance using `API_BASE_URL` as `baseURL`.

- A request interceptor reads `localStorage["shop:auth"]` on every request and sends `Authorization: Bearer <accessToken>` when a token exists.
- A response interceptor handles a 401 from any request by logging the user out: clear `shop:auth` and make the UI logged out (`login-link` shown, protected pages redirect). Then reject as usual. Other errors don't log out.
- Move the session restore (`GET /auth/me`) onto this client. Login itself stays on `fetch`.
- Every later API call in the app goes through this client.
