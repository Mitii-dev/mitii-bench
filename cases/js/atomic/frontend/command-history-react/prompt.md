# Command Pattern History Manager

Build a task editor that supports reversible commands, undo/redo, command grouping, and a bounded history.

Implement the application in `src/App.jsx`.

## Task operations

The editor must support:

- Adding a task.
- Deleting a task.
- Marking a task complete or incomplete.

Each operation must be reversible.

Requirements:

- Adding a task must be undoable and redoable.
- Deleting a task must be undoable and restore the task at its original position.
- Toggling completion must be undoable and redoable.
- Reject empty or whitespace-only task names.
- Preserve task order across undo and redo operations.

## Undo and redo

Provide Undo and Redo controls.

- Undo reverses the most recently committed command.
- Redo reapplies the most recently undone command.
- A new command after undo must clear the redo history.
- Undo must be unavailable when no undo history exists.
- Redo must be unavailable when no redo history exists.
- Undo and redo must preserve the correctness of the task list.

## Command grouping

Provide explicit controls to start and end a command group.

- Starting a group begins collecting subsequent task operations.
- Operations performed while the group is open must update the task list immediately.
- Ending a non-empty group commits all collected operations as one history entry.
- Undoing the group must reverse all its operations in reverse order.
- Redoing the group must reapply all its operations in their original order.
- Ending an empty group must not create a history entry.
- Nested groups are not supported.
- Undo and redo controls must be unavailable while a group is open.
- A new command inside a group must invalidate existing redo history.

## History limit

- Keep at most 5 committed entries in the undo history.
- When a sixth entry is committed, discard the oldest entry.
- A command group counts as one history entry, regardless of its number of operations.
- Redo history must also be cleared when a new command is committed.
- Display the current undo and redo entry counts.
- Display the configured history limit.

## Required UI

Show:

- A labeled task input and Add Task button.
- A task list with completion controls and delete actions.
- Undo and Redo buttons.
- Start group and End group buttons.
- Undo count, redo count, and history limit.
- A visible message describing the latest action or validation error.

## Required test IDs

Use these exact `data-testid` values:

- `task-input`
- `add-task`
- `task-list`
- `task-count`
- `undo-button`
- `redo-button`
- `undo-count`
- `redo-count`
- `history-limit`
- `start-group`
- `end-group`
- `group-status`
- `history-status`

For each task:

- Use `task-item-{id}` on its list item.
- Use `complete-task-{id}` on its completion checkbox.
- Use `delete-task-{id}` on its delete button.

## Accessibility

- Associate the task input with a visible label.
- Use semantic buttons and checkboxes.
- Provide accessible names for task-specific actions.
- Expose status and validation feedback through an `aria-live` region.
- Do not communicate completion state using color alone.

## Constraints

- Implement the command history behavior in `src/App.jsx`.
- Use React state management; do not use external state-management libraries.
- Model operations as reversible commands.
- Do not implement undo/redo by storing only a previous rendered DOM snapshot.
- Keep the history limit fixed at 5.
