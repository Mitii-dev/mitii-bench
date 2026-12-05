# HTTP Cache Policy Simulator

Build a focused HTTP cache simulator that interprets Cache-Control
directives, calculates response freshness, and models conditional
revalidation against an origin resource.

## Requirements

1. Provide editable inputs for:
   - Cache-Control response header
   - Age header value in seconds
   - Elapsed time since the response was stored, in seconds
   - Cached ETag validator
   - Current origin ETag
   - Cached Last-Modified validator
   - Current origin Last-Modified value

2. Parse and model these Cache-Control directives:
   - `max-age=N`
   - `no-cache`
   - `no-store`
   - `must-revalidate`
   - `public`
   - `private`

3. Calculate current response age as:
   `Age + elapsed time`.

4. Determine cache state:
   - `no-store`: response must not be stored or reused from cache.
   - `no-cache`: response may be stored but must be validated before reuse.
   - `max-age`: response is fresh while current age is less than max-age.
   - A response at or beyond max-age is stale.
   - If no freshness lifetime is available, report freshness as unknown
     and require revalidation before reuse.
   - `must-revalidate` must be identified when a response is stale.

5. Model conditional revalidation:
   - Use ETag validation when a cached ETag exists.
   - ETag validation takes precedence over Last-Modified validation.
   - Apply weak comparison for ETags during GET-style validation.
   - Otherwise, use Last-Modified when both dates are valid.
   - Return `304 Not Modified` when the selected validator matches.
   - Return `200 OK` when the validator does not match or no usable
     validator exists.
   - Explain which validator was used and why the outcome occurred.

6. Do not allow revalidation from a response marked `no-store`.

7. Display the calculated current age, freshness state, parsed
   directives, selected validator, and revalidation outcome.

## Behavior

- Initialize with a sample cache policy and validators.
- Recalculate freshness whenever policy or age inputs change.
- Revalidation must use the current input values.
- A matching ETag must produce `304 Not Modified`.
- A changed ETag must produce `200 OK`, even when Last-Modified values
  would otherwise match.
- When no ETag is supplied, a valid Last-Modified comparison may
  produce `304 Not Modified`.
- Invalid or missing Last-Modified dates must not produce a false
  `304 Not Modified`.
- A `no-store` response must disable revalidation.
- Handle empty, malformed, and negative numeric inputs without crashing.

## Interface

Use these exact test IDs:

- `http-cache-policy-simulator`
- `cache-control-input`
- `age-input`
- `elapsed-input`
- `etag-input`
- `origin-etag-input`
- `last-modified-input`
- `origin-last-modified-input`
- `current-age`
- `freshness-status`
- `cache-directives`
- `revalidate-cache`
- `revalidation-result`

Use accessible labels and semantic buttons.

## Implementation

Implement the application in `src/App.jsx` using the `react-js` starter.
Use deterministic local data. Do not require a backend, external HTTP
requests, or additional packages.
