Build an accessible hierarchical treeview for navigating project files.

Implement the UI in `src/App.jsx` using the existing React setup.

## Tree structure

Display the following hierarchy:

- Engineering
  - Frontend
    - React
    - Vue
  - Backend
    - Node.js
- Design
  - Research
  - Visual Design

Initially:

- Engineering is expanded.
- Frontend is expanded.
- Backend is expanded.
- Design is collapsed.

## Keyboard interaction

Implement the following keyboard behavior:

- **ArrowDown:** Move focus to the next visible tree item.
- **ArrowUp:** Move focus to the previous visible tree item.
- At the first or last visible item, ArrowUp or ArrowDown must not move focus outside the tree.
- **ArrowRight:**
  - On a collapsed parent, expand it and keep focus on that parent.
  - On an expanded parent, move focus to its first child.
  - On a leaf item, do nothing.
- **ArrowLeft:**
  - On an expanded parent, collapse it and keep focus on that parent.
  - On a collapsed item or leaf item, move focus to its parent when one exists.
  - If no parent exists, keep focus on the current item.
- **Home:** Move focus to the first visible tree item.
- **End:** Move focus to the last visible tree item.

## Accessibility requirements

- Use the appropriate `tree`, `treeitem`, and `group` accessibility roles.
- Give the tree the accessible name `Project files`.
- Each tree item must expose its label as its accessible name.
- Parent items must expose their expanded or collapsed state through `aria-expanded`.
- Leaf items must not expose `aria-expanded`.
- Only one visible tree item should participate in the Tab sequence at a time.
- Collapsed descendants must not be visible or keyboard-accessible.
- Keyboard navigation must keep focus on the appropriate visible tree item.
