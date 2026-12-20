# Advanced Notification Settings Dashboard

Build a functional Notification Settings Dashboard using React and JavaScript.

## Required Features & Test IDs

- **Dashboard** (`data-testid="notification-dashboard"`):
  - Total Channels (`total-channels`)
  - Enabled Channels (`enabled-count`)
  - Enabled Percentage (`enabled-percentage`)
  - Delivery Frequency Summary (`delivery-frequency-summary`)
  - Save Status (`save-status`)
  - All values update dynamically.

- **Notification Preferences** (`data-testid="preference-list"`):
  - Display Product Updates, Security Alerts, Billing & Payments, Weekly Reports, Tips & Recommendations, and System Maintenance.
  - Each preference has Email, Push, and SMS toggles.
  - Preference Card (`preference-{preference-title}`)
  - Preference Title (`preference-title-{preference-title}`)
  - Preference Category (`preference-category-{preference-title}`)
  - Email Toggle (`{preference-title}-email`)
  - Push Toggle (`{preference-title}-push`)
  - SMS Toggle (`{preference-title}-sms`)

- **Search & Filter**:
  - Search by title or description using case-insensitive partial matching.
  - Filter by All, Enabled, or Disabled.
  - Search and filters must work together.
  - Search Input (`preference-search`)
  - Preference Filter (`preference-filter`)
  - Empty Results (`empty-state`)
  - Clear Filters Button (`clear-filters`)

- **Global Controls**:
  - Enable or disable all notification channels.
  - Disable bulk buttons when their action is already applied.
  - Enable All (`enable-all`)
  - Disable All (`disable-all`)

- **Delivery Settings**:
  - Support Instant, Daily Digest, and Weekly Digest.
  - Configure quiet hours with start and end times.
  - Disable time inputs when quiet hours are off.
  - Delivery Frequency (`delivery-frequency`)
  - Quiet Hours Toggle (`quiet-hours-toggle`)
  - Quiet Hours Start (`quiet-hours-start`)
  - Quiet Hours End (`quiet-hours-end`)

- **Save & Reset**:
  - Detect unsaved changes across all settings.
  - Save changes and update saved state.
  - Discard changes and restore the last saved state.
  - Disable actions when no changes exist.
  - Save Button (`save-changes`)
  - Discard Button (`reset-changes`)

- **Toast Notifications**:
  - Display save and discard feedback.
  - Allow dismissing notifications.
  - Toast (`toast`)
  - Dismiss Button (`dismiss-toast`)

- **Navigation & Summary**:
  - Sidebar navigation for Overview, Notifications, and Delivery Settings.
  - Navigation IDs (`nav-overview`, `nav-notifications`, `nav-delivery`)
  - Channel Summary (`channel-summary-{channel}`)

## Implementation Requirements

- React functional components and hooks.
- Keep implementation in `src/App.jsx`.
- Export the main component as a named export.
- Use immutable state updates and dynamically calculated values.
- Add `data-testid` to all interactive controls and important dynamic elements required for testing.
- Minimal CSS with a clean, responsive layout.
- No API, backend, localStorage, or sessionStorage.
- Prioritize functionality, predictable behavior, and testability.

## Test ID Naming Convention

Generate preference IDs dynamically:

- Convert text to lowercase.
- Replace spaces, dots(.) and special characters with hyphens.
- Remove leading and trailing hyphens.

Examples:

- `Product Updates` → `product-updates`
- `Billing & Payments` → `billing-payments`
