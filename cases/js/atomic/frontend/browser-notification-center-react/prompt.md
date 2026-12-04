# Browser Notification Scheduler

Build a React-based Browser Notification Center that allows users to
request browser notification permissions, schedule local notifications,
and manage scheduled notifications.

## Requirements

1. Detect whether the browser supports the Notification API.
2. Display the current notification permission state:
   - Default: Permission has not been requested.
   - Granted: Notifications are permitted.
   - Denied: Notifications are blocked.
   - Unsupported: The Notification API is unavailable.
3. Provide a button to request notification permission.
4. Provide a form containing:
   - Notification title.
   - Notification message.
   - Delay in seconds.
5. Allow users to schedule notifications with a delay between 1 and
   60 seconds.
6. Deliver notifications using the browser Notification API when
   their scheduled time expires.
7. Display scheduled notifications in a notification list.
8. Allow users to cancel pending notifications.
9. Update notification status when a notification is delivered or
   cancelled.
10. Prevent scheduling when permission is denied or unavailable.
11. Validate required fields and reject invalid delay values.
12. Display useful feedback for unsupported environments and
    permission errors.

## Behavior

- Request permission only after an explicit user interaction.
- Do not automatically request notification permission on page load.
- Notifications must only be scheduled when permission is granted.
- Each scheduled notification must have an independent timer.
- Cancelling a pending notification must clear its timer.
- A cancelled notification must never be delivered.
- Completed notifications must not be delivered again.
- Clean up pending timers when the component unmounts.
- Handle Notification API errors without crashing the application.

## Interface

Provide:

- A main notification center with
  `data-testid="notification-center"`.
- A permission status with
  `data-testid="permission-status"`.
- A permission request button with
  `data-testid="request-permission"`.
- A notification title input with
  `data-testid="notification-title"`.
- A notification message input with
  `data-testid="notification-message"`.
- A delay input with
  `data-testid="notification-delay"`.
- A scheduling button with
  `data-testid="schedule-notification"`.
- A notification list with
  `data-testid="notification-list"`.
- Individual notification entries with
  `data-testid="notification-item"`.
- Cancel buttons with
  `data-testid="cancel-notification"`.

Display each notification's title, message, and status.

Use accessible labels and semantic HTML elements.

## Implementation

Implement the application in `src/App.jsx` using React and
the browser's native Notification API.

Do not use external notification libraries.
