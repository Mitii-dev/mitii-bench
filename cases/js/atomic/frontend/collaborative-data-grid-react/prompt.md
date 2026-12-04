# Collaborative Data Grid Editing

Build a collaborative data grid in `src/App.jsx` that demonstrates two users editing shared cell data and handles concurrent edits with explicit conflict states.

## Grid

Render a data grid with these columns:

- Name
- Role
- Status

Include at least three initial rows. Each cell must be independently editable.

## Collaboration behavior

- Provide a way to switch between two collaborators: Alice and Bob.
- Edits made by one collaborator must be reflected in the shared grid state visible to the other collaborator.
- Each cell must maintain a version that changes when its value is updated.
- An edit must carry the version of the cell on which it was based.
- If an edit is based on the current cell version, apply it and increment the version.
- If an edit is based on an outdated version, do not silently overwrite the current value. Display a conflict state containing both the current value and the attempted value.
- A conflict must identify the cell and the collaborator responsible for the attempted edit.
- Provide separate actions to keep the local attempted value or accept the remote/current value.
- Resolving a conflict must clear that conflict and leave the cell with the selected value.
- A stale edit must not overwrite a newer edit without an explicit conflict resolution.

## UI requirements

- Show the active collaborator.
- Show a visible synchronization status.
- Show each cell's conflict state inline.
- Provide a deterministic way to simulate an edit from the other collaborator so concurrent edits can be tested without a backend.
- Display clear feedback when an edit is applied or a conflict is detected.

## Required test IDs

- `data-grid`
- `grid-cell-{rowId}-{columnId}`
- `cell-conflict-{rowId}-{columnId}`
- `resolve-local-{rowId}-{columnId}`
- `resolve-remote-{rowId}-{columnId}`
- `sync-status`
- `active-collaborator`
- `collaborator-select`
- `simulate-remote-{rowId}-{columnId}`
- `edit-feedback`

## Constraints

- Implement the UI and state management in `src/App.jsx`.
- Use React state or a reducer to manage shared cell data and conflicts.
- Do not require a backend, external service, or additional package.
- Keep the collaboration simulation deterministic and testable.
