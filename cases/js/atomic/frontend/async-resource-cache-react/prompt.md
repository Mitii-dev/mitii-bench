# Async Resource Cache

Build a React application that demonstrates a shared asynchronous resource cache.

Implement the application in `src/App.jsx` and export a named `App` component.

## Resources and consumers

Provide two selectable resources:

- Users
- Projects

Render two independent consumers of the currently selected resource. Both consumers must share the same cache entry and must not issue duplicate requests when they request the same resource concurrently.

Display the resource data in both consumers.

## Cache behavior

Implement a shared cache with these requirements:

- Cache successful responses for 3 seconds.
- Return cached data without a network request while the entry is fresh.
- Deduplicate concurrent requests for the same resource by sharing the in-flight request.
- Keep cached data visible when an expired resource is revalidated.
- When stale data is requested, display it immediately and revalidate in the background (stale-while-revalidate).
- Provide an explicit invalidation action. Invalidating a resource must mark its cached data stale and trigger a fresh request.
- Prevent an older request from overwriting data produced by a newer request after invalidation.

## Retries and errors

Simulate asynchronous requests locally; do not call an external API.

- Each request takes approximately 150 milliseconds.
- Retry failed requests up to 2 times after the initial attempt.
- Use increasing retry delays.
- After all attempts fail, show an error while preserving any previously cached data.
- Provide a manual retry action when the resource is in an error state.
- Provide a control to simulate failures for the next 3 request attempts.

## Cache visibility

Display:

- Current resource name.
- Loading, refreshing, success, or error status.
- Cached resource data.
- Request count for the selected resource.
- Cache age or freshness state.
- Whether both consumers share the same resource.

## Required interactions

- Select Users or Projects.
- Refresh the selected resource, bypassing the fresh-cache check.
- Invalidate the selected resource and revalidate it.
- Simulate three failed request attempts.
- Retry manually after an error.

## Required test IDs

- `resource-cache`
- `select-users`
- `select-projects`
- `consumer-primary`
- `consumer-secondary`
- `resource-data`
- `resource-status`
- `request-count`
- `cache-freshness`
- `refresh-resource`
- `invalidate-resource`
- `fail-next-request`
- `retry-resource`

## Constraints

- Use React and browser APIs only; no third-party packages.
- Keep all styling in `src/App.jsx`.
- Clean up subscriptions and timers when components unmount.
- Cache state must be shared by both consumers.
- All loading, retry, expiry, invalidation, and stale-data transitions must be observable in the UI.
