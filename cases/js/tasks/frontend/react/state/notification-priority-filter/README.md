# Notification Priority Filter

## Goal

Implement notification priority management with priority changes, filtering, and accurate priority counts.

## Ecosystem

`js`

## Starter

`react-js`

## How we check

- Six notifications start with two notifications in each priority.
- Changing a notification's priority updates its displayed priority.
- Priority counts update correctly after priority changes.
- High, Medium, and Low filters display only matching notifications.
- Changing priority while a filter is active updates the filtered results.
- The All filter displays every notification.
- Priority counts remain accurate regardless of the active filter.

## Local verify

```bash
pnpm case:validate
pnpm case:dry-run frontend-notification-priority-filter-react
```
