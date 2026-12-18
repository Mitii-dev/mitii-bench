Implement notification read-state management.

- **Notification List** (`data-testid="notification-list"`): Displays three notifications, initially all unread.
- **Notification Item** (`data-testid="notification-item-{id}"`): Represents an individual notification, with a unique ID for each item.
- **Read/Unread Button** (`data-testid="toggle-read-{id}"`): Toggles the corresponding notification between read and unread. Its label indicates the available action: "Mark as read" or "Mark as unread".
- **Unread Count** (`data-testid="unread-count"`): Displays the current number of unread notifications and updates whenever a notification's read state changes.
- **Mark All as Read Button** (`data-testid="mark-all-read"`): Marks all notifications as read and updates the unread count to zero.

For `next-js`, use the existing Next.js App Router starter. Implement the page in `app/page.jsx` as a Client Component.
