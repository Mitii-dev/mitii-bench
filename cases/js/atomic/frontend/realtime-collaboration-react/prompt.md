# Realtime Collaboration Workspace

Build a collaborative document workspace in `src/App.jsx` using the
provided React starter.

The application must simulate multiple collaborators through separate
browser tabs in the same browser profile. Use browser-native
`BroadcastChannel` and persistent browser storage. Do not require a
backend server or external collaboration service.

## Required functionality

### 1. Shared document editing

- Provide an editable document area.
- Changes made in one tab must appear in other open tabs.
- Display a document title and the current document content.
- Persist the latest document state across page reloads.
- Avoid overwriting newer remote changes with stale local state.

### 2. Live presence

- Display the active collaborators in a presence list.
- Assign each browser tab a distinct session identity.
- Show a collaborator's display name and active status.
- Remove inactive collaborators after a reasonable timeout.
- Clean up presence information when a tab closes.

### 3. Typing indicators

- Broadcast typing activity while a collaborator edits.
- Display which collaborators are currently typing.
- Stop the typing indicator after editing stops.
- Do not display the current tab as another collaborator.

### 4. Document locking

- Provide a lock/unlock control.
- Display who currently holds the document lock.
- Prevent other collaborators from editing while the document is
  locked by someone else.
- Allow the lock owner to unlock the document.
- Handle a lock owner becoming inactive or closing their tab.

### 5. Threaded comments

- Allow collaborators to add comments to the document.
- Allow replies to existing comments.
- Allow comment threads to be resolved and reopened.
- Synchronize comment changes across tabs.
- Display the author and timestamp for each comment.

### 6. Read receipts

- Track which collaborators have viewed the latest document revision.
- Display read status for the current document.
- Update receipts when a collaborator opens or views an updated document.
- Synchronize read receipts across tabs.

### 7. Version history

- Save document versions when content changes.
- Display a version history with author and timestamp.
- Allow users to inspect an earlier version.
- Allow users to restore an earlier version as a new revision.
- Do not delete the existing history when restoring a version.

### 8. Optimistic updates

- Reflect local edits immediately without waiting for remote confirmation.
- Synchronize committed changes with other tabs.
- Handle incoming updates without unnecessary duplicate revisions.
- Show a useful synchronization status.

### 9. Offline editing and conflict resolution

- Detect browser online/offline state.
- Allow local document edits while offline.
- Keep offline edits queued locally.
- Synchronize queued edits when connectivity returns.
- Detect when the shared document changed while this tab was offline.
- Present a conflict-resolution interface when both local and remote
  content changed.
- Let the user choose whether to keep the local version or accept the
  remote version.
- Preserve the selected result as a new document revision.

## Interface requirements

Create a clear workspace interface containing:

- Document title and synchronization status.
- Collaborator presence list.
- Typing indicators.
- Editable document.
- Lock/unlock control.
- Comment threads and reply controls.
- Read receipts.
- Version history.
- Offline and conflict-resolution feedback.

The interface must remain usable at desktop and mobile widths.

## Technical requirements

- Implement the application in `src/App.jsx`.
- Use React functional components and hooks.
- Use `BroadcastChannel` for cross-tab communication.
- Use `localStorage` for persistent shared state and a storage-event
  fallback where appropriate.
- Use stable identifiers for collaborators, comments, replies, and
  versions.
- Clean up event listeners, channels, and timers when components
  unmount.
- Handle malformed or missing persisted data without crashing.
- Do not add a backend or require external services.
- Keep styling in the main component; do not add `App.css` or
  `index.css`.

## Required test IDs

Use these exact test IDs:

- `collaboration-workspace`
- `document-title`
- `document-editor`
- `sync-status`
- `presence-list`
- `typing-indicators`
- `document-lock`
- `comment-thread`
- `comment-input`
- `add-comment`
- `read-receipts`
- `version-history`
- `offline-indicator`
- `conflict-dialog`
- `resolve-local`
- `resolve-remote`

All listed features must be functional. A static mockup is not sufficient.
