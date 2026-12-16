Implement active navigation links in the Next.js application using the App Router.

- **Navigation Bar** (`data-testid="main-nav"`): Displays Home (`data-testid="home-link"`) and Dashboard (`data-testid="dashboard-link"`) navigation links.
- **Home Page** (`data-testid="home-page"`): Displays the Home page content.
- **Dashboard Page** (`data-testid="dashboard-page"`): Displays the Dashboard page content.

Behavior requirements:

- The link corresponding to the current route must be visually highlighted.
- The active link must update when navigating between Home and Dashboard.
- Only the link matching the current route must have `aria-current="page"`.
- Directly loading either route must correctly identify its active navigation link.

Use the Next.js App Router. Implement the shared navigation in `app/components/Navigation.jsx` and include it in the root layout.
