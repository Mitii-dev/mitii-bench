Implement a Notification Priority Filter.

- **Notification List** (`data-testid="notification-list"`): Displays six notifications with unique IDs (`notification-1` through `notification-6`).
- **Notification Item** (`data-testid="notification-{id}"`): Represents an individual notification and displays its current priority.
- **Priority Controls**: Each notification provides three buttons to assign its priority:
  - High (`data-testid="set-high-{id}"`)
  - Medium (`data-testid="set-medium-{id}"`)
  - Low (`data-testid="set-low-{id}`)
- **Priority Filters**: Provide buttons to filter notifications:
  - All (`data-testid="filter-all"`)
  - High (`data-testid="filter-high"`)
  - Medium (`data-testid="filter-medium"`)
  - Low (`data-testid="filter-low"`)
- **Priority Counts**:
  - High count (`data-testid="count-high"`)
  - Medium count (`data-testid="count-medium"`)
  - Low count (`data-testid="count-low"`)

Initial notifications:
- Notification 1: High
- Notification 2: High
- Notification 3: Medium
- Notification 4: Medium
- Notification 5: Low
- Notification 6: Low

Behavior requirements:
- Users must be able to change the priority of any notification.
- Changing a notification's priority must update its displayed priority.
- Priority counts must always reflect the number of notifications assigned to each priority.
- Selecting a priority filter must display only notifications matching that priority.
- Selecting All must display every notification.
- Changing a notification's priority must update the filtered results immediately.
- Priority counts must remain accurate regardless of the active filter.

Implement the page in `app/page.jsx ` as a Next.js Client Component.