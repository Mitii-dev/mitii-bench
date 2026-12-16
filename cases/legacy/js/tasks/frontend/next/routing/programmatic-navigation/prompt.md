Implement programmatic navigation in the Next.js application using the App Router.

- **Home Page** (`data-testid="home-page"`): Displays a button (`data-testid="open-dashboard"`) that navigates to the Dashboard page.
- **Dashboard Page** (`data-testid="dashboard-page"`): Displays an action button (`data-testid="complete-action"`) that navigates to the Confirmation page after the action is completed.
- **Confirmation Page** (`data-testid="confirmation-page"`): Displays confirmation content and a Back button (`data-testid="go-back"`) to return to the previous page.

Behavior requirements:

- Clicking the Dashboard button must navigate from Home to Dashboard.
- Completing the action must navigate from Dashboard to Confirmation.
- Clicking the Back button must return to the previous page.
- Navigation must update the displayed page without a full page reload.

Use the Next.js App Router. Implement the pages in the appropriate `app/` route files.
