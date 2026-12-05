# Offline Collaborative Editing

Build a collaborative document editor in `src/App.jsx` that supports local
editing while offline, queued synchronization after reconnection, remote
updates, and explicit resolution of concurrent edits.

The application must simulate a server and network state locally. No real
backend is required.

## Document model

Use a document with these fields:

- `title`
- `body`

Maintain separate representations of:

- The last synchronized base document.
- The current local working document.
- The latest remote/server document.
- Pending local edits.
- Unresolved conflicts.

## Offline editing

- Provide a connection control that switches between `online` and `offline`.
- When offline, local edits must update the working document immediately.
- Queue each changed field as a pending local edit.
- Repeated edits to the same field must retain the latest value rather than
  create duplicate pending operations for that field.
- Show the number of pending edits.
- Pending edits must not be applied to the remote document while offline.

## Remote updates

- Provide a control to simulate a remote update.
- The remote update must change the server document independently of local
  pending edits.
- Show the latest remote document state.
- Remote updates must not silently overwrite local pending edits.

## Reconnection and merge

- Provide a synchronization control that is available when online.
- Synchronization must perform a three-way comparison using the base,
  local pending edits, and latest remote document.
- If only the local side changed a field, apply the local value remotely.
- If only the remote side changed a field, retain the remote value locally.
- If both sides changed a field to the same value, accept that value without
  creating a conflict.
- If both sides changed a field to different values, create an unresolved
  conflict for that field.
- Do not discard unresolved conflicts during synchronization.
- After synchronization, update the base document to the latest remote
  document and clear successfully synchronized pending edits.
- Do not allow synchronization while offline.

## Conflict resolution

- Display every unresolved conflict with its field name and both values.
- Provide separate actions to keep the local value or accept the remote value.
- Resolving a conflict must update the working and remote documents.
- Remove a conflict only after the user chooses one of its two resolutions.
- Keep other unresolved conflicts intact when resolving one conflict.
- Show the number of unresolved conflicts.

## Interface requirements

Include:

- Connection status.
- Editable title and body fields.
- Pending edit count.
- Remote document preview.
- A remote update simulation control.
- A synchronization control.
- An unresolved conflicts section.
- Local and remote resolution actions for each conflict.

## Required test IDs

Use these exact IDs:

- `offline-editor`
- `connection-status`
- `connection-toggle`
- `document-title`
- `document-body`
- `pending-edit-count`
- `remote-document`
- `remote-update`
- `sync-button`
- `conflict-list`
- `conflict-{field}`
- `keep-local-{field}`
- `accept-remote-{field}`
- `unresolved-conflict-count`

## Accessibility

- Use labeled inputs for the title and body.
- Use semantic buttons for all actions.
- Make connection state and synchronization results readable as text.
- Give each conflict a heading that identifies its field.
- Disable synchronization while offline or when there are no pending edits
  and no remote changes to reconcile.

## Constraints

- Implement the application in `src/App.jsx`.
- Use React state and hooks.
- Keep styling inline in `src/App.jsx`.
- Do not add external state-management or networking dependencies.
- The behavior must be deterministic and testable.
