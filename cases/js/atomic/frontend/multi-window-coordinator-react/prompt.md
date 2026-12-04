# Multi-Window State Coordinator

Build a React interface that coordinates shared application state across multiple browser windows or tabs running on the same origin.

Implement the feature in `src/App.jsx` and export a named `App` component.

## Shared state

Provide a shared selection containing these items:

- Overview
- Projects
- Activity
- Settings

Display the currently selected item and provide controls to change it.

When a selection changes in one window, every other open window must receive and display the same selection without requiring a refresh.

Persist the latest selection in `localStorage` so a newly opened window can restore it.

Use the storage key `multi-window-coordinator-selection`.

## Window coordination

Coordinate windows using the browser's `BroadcastChannel` API with the channel name:

`multi-window-coordinator`

Each window must have a unique ID and publish periodic presence heartbeats.

Display the known windows and identify the current coordinator.

Elect the coordinator deterministically: the active window with the earliest start time wins; use its window ID as a tie-breaker.

## Unexpected window closure

A window may disappear without sending a graceful shutdown message.

Treat a window as inactive when its last heartbeat is older than 3.5 seconds. Remove inactive windows from the active peer list and elect a new coordinator when necessary.

The remaining windows must continue synchronizing selections after a coordinator disappears.

A graceful window shutdown should also notify peers and remove its presence.

## Fallback and lifecycle behavior

- Listen for `storage` events to support cross-window selection synchronization when `BroadcastChannel` is unavailable.
- Persist each window's heartbeat under a window-specific local storage key.
- Remove the current window's heartbeat when it shuts down.
- Ignore messages originating from the current window.
- Ignore stale selection updates so an older update cannot overwrite a newer selection.
- Close the channel, clear intervals, and remove event listeners when the component unmounts.
- Do not create duplicate heartbeat intervals or event listeners.

## Interface requirements

Display:

- The current window ID.
- The current shared selection.
- The coordinator window ID and whether this window is the coordinator.
- The list of active windows and their coordinator status.
- A status message describing synchronization or recovery.

Provide a button to change each shared selection.

Required test IDs:

- `window-coordinator`
- `window-id`
- `shared-selection`
- `coordinator-status`
- `active-windows`
- `window-peer`
- `sync-status`
- `select-overview`
- `select-projects`
- `select-activity`
- `select-settings`

## Constraints

- Use React and browser APIs only; no third-party packages.
- Keep all styling in `src/App.jsx`.
- The application must work when multiple copies are opened in separate tabs or windows on the same origin.
- Handle unavailable browser APIs without crashing.
