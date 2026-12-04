# Persisted State Version Migration

Build a Workspace Task Board in `src/App.jsx` that persists application state, migrates older stored schemas, recovers from corrupted data, and supports resetting the workspace.

## Persistence contract

Use `localStorage` with this exact key:

`mitii-workspace-state`

The current schema version is **3**.

The current persisted format must be:

{
"version": 3,
"data": {
"tasks": [
{
"id": 1,
"title": "Prepare release",
"completed": false
}
],
"settings": {
"theme": "light"
},
"nextId": 2
}
}

Persist the current state whenever tasks or settings change. The application must load persisted state on initial render.

## Supported legacy schemas

### Version 1

A v1 record has this format:

{
"version": 1,
"tasks": [
{
"id": 1,
"title": "Prepare release",
"done": false
}
],
"theme": "dark"
}

Migrate it to v2, then v3.

### Version 2

A v2 record has this format:

{
"version": 2,
"data": {
"items": [
{
"id": 1,
"label": "Prepare release",
"completed": false
}
],
"preferences": {
"theme": "dark"
}
}
}

Migrate it to v3.

### Migration requirements

- Migrations must preserve task IDs, titles, completion states, and theme.
- Migration must be sequential: v1 → v2 → v3.
- The resulting v3 record must be written back to the same storage key.
- Calculate `nextId` as one greater than the highest valid task ID. Use 1 when there are no tasks.
- Only `light` and `dark` are valid themes. Use `light` when a stored theme is invalid.
- Ignore malformed individual task entries. A valid task requires a positive integer ID, a non-empty string title, and a boolean completion state.
- Do not silently treat an unsupported schema version as a valid current schema.

## Corrupted or unsupported data

If the stored JSON is invalid, its structure is invalid, or its version is unsupported:

- Recover to the default workspace.
- Do not crash or leave the application unusable.
- Display a visible recovery message.
- Replace the invalid stored value with a valid v3 default state.

The default workspace has no tasks, uses the light theme, and starts task IDs at 1.

## Workspace interactions

The interface must support:

- Adding a task using a non-empty title.
- Marking a task complete or incomplete.
- Switching between light and dark themes.
- Resetting the workspace to its default state.

Adding a task assigns the next available ID and increments the next ID.

Task titles must be trimmed. Empty or whitespace-only titles must not create tasks.

Reset must clear all tasks, restore the light theme, reset the next ID to 1, and persist the default v3 state.

## Required UI

Include:

- A task title input and Add Task button.
- A list of tasks with completion controls.
- A theme selector or toggle.
- A Reset Workspace button.
- A visible persistence or migration status message.

Use these exact test IDs:

- `task-title-input`
- `add-task`
- `task-list`
- `task-item-{id}`
- `task-complete-{id}`
- `theme-toggle`
- `reset-state`
- `persistence-status`

The task list must have a useful empty state.

## Accessibility and implementation constraints

- Use semantic form controls and buttons.
- Associate labels with inputs.
- Expose status and recovery messages through an appropriate live region.
- Keep styling in `src/App.jsx`; do not add a separate CSS file.
- Do not use external persistence libraries.
- Implement the application in `src/App.jsx`.
