Implement catch-all routing in the Next.js application using the App Router.

- **Home Page** (`data-testid="home-page"`): Displays navigation links:
  - Getting Started: navigates to `/docs/getting-started`.
  - Nested Routes: navigates to `/docs/guides/routing/nested-routes`.
  - API Components: navigates to `/docs/api/components`.
- **Documentation Page** (`data-testid="documentation-page"`): Displays documentation content for the requested URL.
- **Route Segments** (`data-testid="route-segments"`): Displays each extracted URL segment as a list item (`data-testid="route-segment"`).

Behavior requirements:

- The documentation route must match URLs containing multiple path segments.
- All matched URL segments must be extracted and displayed in their original order.
- Navigating between documentation links must update the displayed segments.
- Directly loading any of the specified documentation URLs must render the correct documentation content.

Implement the UI using the Next.js App Router.
