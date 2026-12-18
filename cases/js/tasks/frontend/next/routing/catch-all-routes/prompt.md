Implement catch-all routing in the Next.js application using the App Router.

- **Home Page** (`data-testid="home-page"`): Displays navigation links:
  - Getting Started: navigates to `/docs/getting-started`.
  - Nested Routes: navigates to `/docs/guides/routing/nested-routes`.
  - API Components: navigates to `/docs/api/components`.
- **Documentation Page** (`data-testid="documentation-page"`): Displays documentation content for the requested URL.
- **Route Segments** (`data-testid="route-segments"`): Displays each URL segment captured after the fixed `/docs/` prefix as a list item (`data-testid="route-segment"`), in its original order. Exclude the `docs` prefix itself. For example, `/docs/guides/routing/nested-routes` renders `guides`, `routing`, and `nested-routes`.

Behavior requirements:

- The documentation route must match URLs containing multiple path segments after `/docs/`.
- Extract and display all wildcard segments after `/docs/`, excluding the fixed `docs` prefix, in their original order.
- Navigating between documentation links must update the displayed segments.
- Directly loading any of the specified documentation URLs must render the correct documentation content.

Implement the UI using the Next.js App Router.
