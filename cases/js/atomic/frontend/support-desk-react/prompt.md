# Support Desk

Build a complete support-ticket management application in React. The application must support ticket creation, assignment, priority management, status transitions, comments, attachments, filtering, activity history, notifications, and role-based actions.

## Requirements

### 1. Ticket management

- Display a list of support tickets.
- Each ticket must show its ID, subject, requester, assignee, priority, status, and last-updated information.
- Allow users to create tickets with a subject, description, priority, and optional attachments.
- Validate required fields and prevent empty tickets.
- Selecting a ticket must display its complete details.

### 2. Assignment and priority

- Allow Agents and Admins to assign tickets to available support agents.
- Allow Agents and Admins to change ticket priority.
- Support Low, Medium, High, and Urgent priorities.
- Record assignment and priority changes in the activity timeline.

### 3. Status transitions

Support these statuses:

- New
- Open
- Pending
- Resolved
- Closed

- Agents and Admins can change a ticket to any supported status.
- Customers cannot change ticket status.
- Record every status change in the activity timeline.

### 4. Comments and attachments

- Display comments in chronological order.
- Allow users to add comments to the selected ticket.
- Prevent empty comments.
- Allow multiple file attachments on tickets and comments.
- Display attachment filenames, types, and sizes.
- Keep attachments associated with their ticket or comment.
- Store attachment metadata, not file binary contents.

### 5. Filtering and search

- Filter tickets by status.
- Filter tickets by priority.
- Search tickets by ID, subject, requester, or assignee.
- Allow filters to be combined.
- Provide a way to clear filters.
- Show an empty state when no tickets match.

### 6. Activity timeline

- Display ticket creation, assignment, priority changes, status changes, and comments.
- Identify the actor and action for each activity.
- Display activities with the newest activity first.
- Update the timeline immediately after an action.

### 7. Notifications

- Display notifications for ticket activity.
- Show the unread notification count.
- Allow users to mark notifications as read.
- Update the unread count immediately.

### 8. Role-based actions

Provide three selectable demo roles:

- Customer
- Agent
- Admin

Permissions:

| Action                 | Customer | Agent | Admin |
| ---------------------- | -------- | ----- | ----- |
| Create ticket          | Yes      | Yes   | Yes   |
| View tickets           | Yes      | Yes   | Yes   |
| Add comments           | Yes      | Yes   | Yes   |
| Add attachments        | Yes      | Yes   | Yes   |
| Assign tickets         | No       | Yes   | Yes   |
| Change priority        | No       | Yes   | Yes   |
| Change status          | No       | Yes   | Yes   |
| View activity timeline | Yes      | Yes   | Yes   |

- Hide or disable unauthorized actions.
- Enforce permissions in event handlers, not only through visual presentation.
- Changing the selected role must update available actions.

### 9. Persistence

- Persist tickets, comments, attachment metadata, activities, and notifications in localStorage.
- Restore persisted state after a page refresh.
- Handle missing or malformed stored data without crashing.
- Keep the application usable if localStorage is unavailable.

## Required data-testid values

Use these exact values:

- `support-desk`
- `role-selector`
- `ticket-list`
- `ticket-item`
- `ticket-search`
- `status-filter`
- `priority-filter`
- `clear-filters`
- `new-ticket-toggle`
- `ticket-form`
- `ticket-title`
- `ticket-description`
- `ticket-priority`
- `ticket-attachment-input`
- `ticket-attachment-list`
- `create-ticket`
- `active-ticket`
- `ticket-assignee`
- `ticket-priority-control`
- `ticket-status`
- `comment-list`
- `comment-input`
- `comment-attachment-input`
- `comment-attachment-list`
- `send-comment`
- `attachment-list`
- `activity-timeline`
- `notification-center`
- `notification-count`
- `notification-item`
- `mark-notifications-read`

## Implementation

- Use the `react-js` starter.
- Implement the application in `src/App.jsx`.
- Keep styling in the main component; do not create a separate CSS file.
- Use accessible labels and semantic HTML.
- Keep the application usable on desktop and mobile.
