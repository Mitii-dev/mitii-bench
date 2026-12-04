# Typed Component Event Bus

Build a Workspace Event Monitor in `src/App.jsx`. Independent React components must communicate through a shared event bus rather than direct parent-child callbacks.

## Event contracts

Support these exact event names and payload shapes:

| Event                  | Payload                                              |
| ---------------------- | ---------------------------------------------------- |
| `notification:created` | `{ id: number, message: string, createdAt: string }` |
| `theme:changed`        | `{ theme: "light" \| "dark" }`                       |
| `task:completed`       | `{ taskId: number, title: string }`                  |

Payload validation requirements:

- Event names must be recognized.
- Payloads must match the corresponding event contract.
- IDs must be positive integers.
- Required text fields must be non-empty strings.
- Theme must be either `light` or `dark`.
- Invalid event names or payloads must throw a `TypeError`.
- Do not deliver invalid events to subscribers.

Use JavaScript with JSDoc type definitions to document the event-to-payload mapping.

## Event bus API

Implement and export `createEventBus()` from `src/App.jsx`.

The returned bus must provide:

- `on(eventName, listener, options?)`: subscribe to an event.
- `once(eventName, listener, options?)`: subscribe for one delivery only.
- `emit(eventName, payload)`: validate and publish an event.
- `off(eventName, listener)`: remove a listener.
- `getHistory(eventName?)`: return recorded events, optionally filtered by event name.
- `clearHistory()`: clear recorded events.

Subscription requirements:

- `on` and `once` return an unsubscribe function.
- Calling an unsubscribe function multiple times must be safe.
- A `once` listener must be removed before it is invoked.
- Removing a listener must prevent future deliveries.
- A listener subscribed more than once must not receive duplicate deliveries from the same subscription set.

## Event replay

The bus must retain the latest 10 emitted events in chronological order.

- `getHistory()` returns the retained events, oldest first.
- `getHistory(eventName)` returns only retained events of that type.
- `on` and `once` accept an optional `{ replay: true }` option.
- When replay is enabled, immediately deliver the most recent retained event matching that event name, if one exists.
- Replay must not deliver older events of the same type.
- A one-time listener with replay enabled must be consumed by the replayed event and must not receive a later event.

## Workspace Event Monitor UI

Build independent event-producing and event-consuming components that share the same event bus.

### Event producers

1. Notification Composer:
   - Accept a notification message.
   - Emit `notification:created` with an increasing positive ID and an ISO timestamp.
   - Reject empty or whitespace-only messages.

2. Theme Controller:
   - Toggle between light and dark.
   - Emit `theme:changed` with the new theme.

3. Task Controller:
   - Emit `task:completed` for task ID `42` and title `Prepare release`.

### Persistent subscriber

Include a subscriber that can be connected and disconnected.

- Subscribe to all three event types while connected.
- Display received events in a visible log.
- Provide a replay option that is applied when connecting.
- Disconnecting must remove all subscriptions.
- Events emitted while disconnected must not appear in its log.

### One-time subscriber

Include a one-time listener with a selectable event type.

- Allow the user to arm a listener for one selected event type.
- Provide a replay option.
- Display the event received by the listener.
- After one delivery, show that the listener has fired and cannot receive another event until armed again.

### Event history

Display the retained event history in chronological order, including event sequence, event name, and payload details.

## Required test IDs

- `notification-input`
- `emit-notification`
- `emit-theme`
- `emit-task-completed`
- `replay-on-connect`
- `connect-listener`
- `disconnect-listener`
- `listener-status`
- `listener-event-log`
- `once-event-type`
- `replay-once`
- `arm-once-listener`
- `once-status`
- `once-event`
- `event-history`
- `bus-status`

Use `event-history-item-{sequence}` for individual history entries.

## Accessibility and constraints

- Use semantic form controls, buttons, and labels.
- Announce listener and emission feedback using live regions.
- Keep styling in `src/App.jsx`.
- Do not use external event-emitter or state-management packages.
- Clean up all component subscriptions on unmount.
- Implement the application and exported event bus in `src/App.jsx`.
