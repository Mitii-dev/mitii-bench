# Drag-and-Drop Workspace

Build a complete interactive drag-and-drop workspace in React that allows
users to organize tasks across multiple lists and manage a nested workspace
tree.

The workspace must support mouse-based drag-and-drop interactions and
accessible keyboard alternatives.

## Requirements

### 1. Workspace Lists

- Display three lists: To Do, In Progress, and Done.
- Each list must contain multiple task cards.
- Allow users to drag cards to reorder them within their current list.
- Allow users to move cards between different lists.
- Update the underlying state immediately after a successful move.
- Maintain the correct item ordering after every operation.
- Prevent duplicate items across lists.

### 2. Nested Workspace Tree

- Display a separate hierarchical tree of workspace folders and items.
- Allow nodes to be dragged into another folder.
- Allow nodes to be reordered among siblings.
- Support multiple nesting levels.
- Prevent moving a node into itself or any of its descendants.
- Prevent invalid parent-child relationships.
- Preserve the hierarchy when moving nodes.

### 3. Automatic Scrolling

- Automatically scroll the relevant workspace container when dragging
  near its top or bottom edges.
- Stop automatic scrolling when dragging ends or is cancelled.
- Avoid scrolling unrelated containers.

### 4. Keyboard Accessibility

- Make draggable items keyboard accessible.
- Provide keyboard alternatives for moving and reordering items.
- Support moving items between workspace lists.
- Support moving tree nodes into valid parent folders.
- Provide visible focus indicators.
- Announce successful moves and validation errors through an
  accessible live region.

### 5. Validation

- Reject invalid drag operations.
- Prevent duplicate task placement.
- Prevent circular tree relationships.
- Prevent moving a folder into its descendants.
- Provide visible feedback when a move is rejected.
- Preserve the previous state after an invalid operation.

### 6. Persistence

- Persist workspace lists, ordering, and tree hierarchy in localStorage.
- Restore the saved workspace when the application is reopened.
- Handle missing or malformed persisted data safely.
- Provide a reset action that restores the initial workspace.

## Interface Requirements

- Add `data-testid="drag-drop-workspace"` to the main workspace.
- Add `data-testid="workspace-list"` to the workspace lists container.
- Add `data-testid="workspace-tree"` to the nested tree container.
- Add stable test IDs to individual task cards and tree nodes.
- Give each list and tree node an accessible name.
- Include a visible reset control.
- Display success and validation feedback.

## Behavior

- Dragging a card onto another list moves it to that list.
- Dragging a card within its list changes its position.
- Dragging a tree node into a valid folder changes its parent.
- Invalid tree moves must not change the hierarchy.
- Keyboard controls must provide equivalent alternatives for
  supported sorting and movement operations.
- Changes must survive page reloads.
- Reset must clear persisted changes and restore initial data.

## Implementation

Implement the entire application in `src/App.jsx`.

Use React state and browser APIs as appropriate. Do not require an
external drag-and-drop library.

Keep the implementation self-contained and use inline styles where
styling is necessary.
