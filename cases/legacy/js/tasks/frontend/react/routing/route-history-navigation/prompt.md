Implement route history navigation in the React application.

Create three pages:

- **Home Page** (`/`): Displays Home page content and navigation links to Dashboard and Settings.
- **Dashboard Page** (`/dashboard`): Displays Dashboard page content and navigation links to Home and Settings.
- **Settings Page** (`/settings`): Displays Settings page content and navigation links to Home and Dashboard.

Behavior requirements:

- Users must be able to navigate between all three pages using navigation links.
- Browser Back navigation must return to the previously visited route.
- Browser Forward navigation must move to the next route in the history.
- The displayed page must always match the current URL.
- Navigating backward or forward must update the displayed page without a full page reload.

Implement the UI in `src/App.jsx`.
