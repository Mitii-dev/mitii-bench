# Selective Context Subscription

Build a React dashboard that demonstrates fine-grained context subscriptions using the `use-context-selector` package.

Implement the application in `src/App.jsx`.

## Dashboard requirements

Create a shared dashboard context with three independent pieces of state:

- Profile: a user's display name.
- Theme: either `light` or `dark`.
- Notifications: a numeric notification count.

Display each piece of state in its own consumer component.

Each consumer must subscribe only to the context values it needs. Updating one piece of state must not cause consumers subscribed exclusively to unrelated values to rerender.

## Interactions

1. Profile:
   - Provide a labeled text input for the user's display name.
   - Updating the input must update the displayed profile name.

2. Theme:
   - Provide a button to toggle between light and dark.
   - Display the current theme.

3. Notifications:
   - Provide a button to increment the notification count.
   - Display the current count.

## Render tracking

Display a render counter inside each consumer:

- Profile consumer
- Theme consumer
- Notifications consumer

Increment a consumer's counter whenever that consumer renders.

The counters must make selective subscription behavior observable. Updating the profile must not increment the theme or notifications counters. The same isolation requirement applies when updating theme or notifications.

## Required test IDs

Use these exact `data-testid` values:

- `profile-consumer`
- `theme-consumer`
- `notifications-consumer`
- `profile-name`
- `theme-value`
- `notification-count`
- `profile-render-count`
- `theme-render-count`
- `notifications-render-count`
- `theme-toggle`
- `notification-increment`

## Constraints

- Use `createContext` and `useContextSelector` from `use-context-selector`.
- Do not use React's regular `useContext` to consume the dashboard context.
- Do not subscribe every consumer to the entire context object.
- Keep the three consumer components independently subscribed.
- Do not use `React.memo` as a substitute for selective context subscriptions.
- Do not use external state-management libraries.
- Keep the implementation in `src/App.jsx`.
- Use accessible labels and semantic buttons.

The implementation must demonstrate actual render isolation, not merely display counters that remain unchanged.
