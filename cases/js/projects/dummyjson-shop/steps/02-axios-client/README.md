# DummyJSON Shop 2/15: shared axios client

The agent installs `axios` and creates `src/api/client.js`, an axios instance whose interceptors handle auth:

- a request interceptor sends `Authorization: Bearer <token>`, read from `shop:auth` on every request
- a response interceptor logs the user out on any 401

Session restore moves onto this client, while login stays on `fetch`.

## How we check

- `build: true`
- `package_deps`: `axios` >= 1.0.0 is declared and installed in the workspace
- `contains`: `src/api/client.js` mentions `axios`
- `tests/02-axios-client.test.jsx` (hidden, 10 tests):
  - default export with `baseURL`
  - token added per request and read at request time
  - no header when logged out
  - requests go through XHR rather than `fetch`
  - 401 clears storage and logs the UI out, while a 500 does not
  - `/auth/me` goes through axios, and login still uses `fetch`

## Dry-run

`solutionScript` copies `solution/` (via `BENCH_CASE_DIR`) and runs `npm install axios@^1`. This
needs the npm registry. The project copies the starter's `node_modules`, so the install never touches
the shared starter.
