Implement an accessible hierarchical treeview using the Next.js App Router.

The tree should display this structure:

- Engineering
  - Frontend
    - React
    - Vue
  - Backend
    - Node.js
- Design
  - Research
  - Visual Design

Initially, Engineering, Frontend, and Backend should be expanded. Design should be collapsed.

Support keyboard navigation:

- ArrowDown: Move to the next visible item.
- ArrowUp: Move to the previous visible item.
- ArrowRight: Expand a collapsed parent, or move into the first child when already expanded.
- ArrowLeft: Collapse an expanded parent, or move to its parent when collapsed or on a leaf.
- Home: Move to the first visible item.
- End: Move to the last visible item.

Make the tree accessible:

- Use tree, treeitem, and group roles.
- Give the tree the accessible name "Project files".
- Expose expanded state on parent items using aria-expanded.
- Keep only one visible tree item in the Tab sequence.
- Collapsed descendants should not be visible or keyboard-accessible.
- Keep focus on the appropriate visible tree item during navigation.

Follow the existing Next.js starter conventions.
