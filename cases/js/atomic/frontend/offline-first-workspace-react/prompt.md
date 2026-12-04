# Offline-First Workspace

Build an offline-capable workspace in `src/App.jsx` using React.

The application must remain usable when the browser loses its network
connection. Persist drafts locally, queue remote changes, and recover
safely when connectivity returns.

## 1. Workspace navigation

- Provide at least three views: Home, Documents, and Settings.
- Navigation must work without a network connection.
- Use client-side navigation and support browser back/forward navigation.
- Display the current view and an explicit offline indicator.
- Keep the application shell available when offline.

Required test IDs:

- `offline-first-workspace`
- `workspace-navigation`
- `workspace-view`
- `connection-status`

Navigation buttons must have accessible names.

## 2. Local drafts

- Provide a document editor with a title and content field.
- Save changes locally without requiring a network connection.
- Restore the latest saved draft after a reload.
- Show when a draft has unsaved local changes and when it is saved.
- Provide a way to create a new draft.
- Do not discard local content when synchronization fails.

Required test IDs:

- `draft-editor`
- `draft-title`
- `draft-content`
- `draft-save-status`
- `create-draft-button`

## 3. Synchronization queue

- Queue local changes for remote synchronization.
- Display pending, syncing, synced, and failed states.
- Automatically attempt synchronization when connectivity returns.
- Provide a manual retry action.
- Prevent duplicate concurrent synchronization attempts.
- Retain failed changes in the queue for another attempt.
- Register a background sync request when the browser supports it.
- Continue to work when Background Sync is unsupported.

Required test IDs:

- `sync-status`
- `pending-sync-count`
- `retry-sync-button`

For this standalone benchmark, simulate the remote service in the UI.
A successful synchronization must move queued changes to the synced state.
A failed synchronization must preserve the queued changes.

## 4. Conflict resolution

- Detect when a local draft conflicts with a newer remote version.
- Show the local and remote versions.
- Allow the user to keep the local version or accept the remote version.
- Do not silently overwrite either version.
- Update the local draft and synchronization queue according to the user's choice.

Required test IDs:

- `conflict-resolution`
- `local-conflict-version`
- `remote-conflict-version`
- `keep-local-button`
- `use-remote-button`

Provide a deterministic way in the UI to simulate a conflict.

## 5. Storage quota handling

- Persist workspace data locally.
- Handle storage write failures, including quota-exceeded errors.
- Show a visible storage warning when persistence fails.
- Preserve the current editor content in application state if storage fails.
- Provide a way to retry saving after the storage problem is resolved.

Required test IDs:

- `storage-status`
- `storage-warning`
- `retry-storage-button`

Do not claim a draft was saved when persistence failed.

## 6. Service-worker lifecycle

- Register `/sw.js` when service workers are supported.
- Handle registration errors without breaking the workspace.
- Detect an available waiting service-worker update.
- Display an update prompt with an action to activate the new version.
- Send the appropriate activation message to the waiting worker.
- Reload only after the new service worker takes control.
- Do not show an update prompt when no update is waiting.

Required test IDs:

- `service-worker-update`
- `apply-update-button`

The workspace must remain usable when service workers are unsupported.

## 7. Recovery and accessibility

- Listen for online and offline events and update connection state.
- Attempt synchronization after reconnecting.
- Preserve local drafts during network and storage failures.
- Clean up event listeners, timers, and service-worker listeners on unmount.
- Use semantic controls, accessible labels, and visible status messages.
- Avoid unhandled promise rejections.

## Implementation constraints

- Implement the application in `src/App.jsx`.
- Use React and browser APIs; do not add external dependencies.
- Keep styling inside the component.
- Export `App` as both a named and default export.
- All required test IDs must be present.
