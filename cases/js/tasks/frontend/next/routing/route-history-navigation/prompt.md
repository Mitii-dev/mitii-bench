Implement route history navigation in the Next.js application using the App Router.

Create three pages:

- **Home Page** (`/`): Displays Home page content and navigation links to Dashboard and Settings.
- **Dashboard Page** (`/dashboard`): Displays Dashboard page content and navigation links to Home and Settings.
- **Settings Page** (`/settings`): Displays Settings page content and navigation links to Home and Dashboard.
- **History Controls**: Provide Back (`data-testid="history-back"`) and Forward (`data-testid="history-forward"`) buttons that navigate through browser history.

Behavior requirements:

- Users must be able to navigate between all three pages using navigation links.
- Browser Back navigation must return to the previously visited route.
- Browser Forward navigation must move to the next route in the history.
- The displayed page must always match the current URL.
- Back and Forward navigation must update the displayed page without a full page reload.
- Clicking Back must return to the previously visited route.
- Clicking Forward must navigate to the next route in browser history.
- The displayed page must always match the current URL.

Use the Next.js App Router and implement the routes in the appropriate `app/` files.
