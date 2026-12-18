Implement nested dashboard routes using the Next.js App Router.

- **Dashboard Layout** (`data-testid="dashboard-layout"`): Provides a shared layout for all dashboard pages.
- **Dashboard Navigation**:
  - Overview link (`data-testid="link-overview"`) navigates to `/dashboard/overview`.
  - Activity link (`data-testid="link-activity"`) navigates to `/dashboard/activity`.
- **Overview Page** (`data-testid="dashboard-overview"`): Displays the dashboard overview content.
- **Activity Page** (`data-testid="dashboard-activity"`): Displays the dashboard activity content.

Behavior requirements:

- Visiting `/dashboard/overview` must render the dashboard layout and overview page.
- Visiting `/dashboard/activity` must render the same dashboard layout and activity page.
- Dashboard navigation must switch between child pages without a full page reload.
- The shared dashboard layout and its navigation must remain visible when navigating between child pages.
- Only the matching child page should be displayed at a time.

Use the Next.js App Router nested layout and page conventions. Render child pages through the shared dashboard layout.

Implement the routes using the `app/` directory.
