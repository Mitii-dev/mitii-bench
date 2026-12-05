# Accessible Virtualized Tree

Build a React component that displays a large hierarchical tree with
virtualized rendering, keyboard navigation, expansion, and selection.

Implement the application in `src/App.jsx`.

Export:

- `createTreeData()`
- `flattenVisibleTree(nodes, expandedIds)`
- `App`

## Tree data

Create a deterministic hierarchical dataset containing at least 500
nodes across multiple nesting levels.

Each node must have:

- `id`: unique non-empty string
- `label`: non-empty string
- `children`: array of child nodes; empty for leaf nodes

The initial tree must contain expandable parent nodes and selectable
leaf nodes.

## Virtualization

- Render only the rows required for the current viewport, with a small
  overscan allowance.
- Keep the scrollable viewport at a fixed height.
- Maintain the correct scroll position as the user navigates.
- Scrolling must update the visible rows.
- Expanding and collapsing nodes must update the visible hierarchy.
- The rendered row count must remain substantially smaller than the
  total number of visible tree nodes.
- Each row must preserve its correct indentation and hierarchy level.

## Expansion

- Parent nodes can be expanded and collapsed.
- Expanding a node reveals its children.
- Collapsing a node hides all descendants from the visible tree.
- Expanding or collapsing a node must not select it.
- Provide controls to expand all and collapse all nodes.

## Keyboard navigation

The tree must support these keyboard interactions:

- `ArrowDown`: move focus to the next visible node.
- `ArrowUp`: move focus to the previous visible node.
- `ArrowRight`: expand a collapsed parent; if already expanded, move to
  its first child.
- `ArrowLeft`: collapse an expanded parent; otherwise move to its parent.
- `Home`: move focus to the first visible node.
- `End`: move focus to the last visible node.
- `Enter` or `Space`: select the focused node.

Keyboard navigation must:

- Never move beyond the first or last visible node.
- Skip descendants hidden by collapsed ancestors.
- Keep the focused node visible in the viewport.
- Maintain a single tab stop within the tree.

## Selection

- Clicking a node selects it.
- Keyboard selection must work as described above.
- Selection must remain distinct from expansion.
- Display the selected node's label and ID.
- When a selected node becomes hidden because an ancestor is collapsed,
  preserve the selection but move focus to the collapsing ancestor if
  necessary.

## Accessibility

Use:

- `role="tree"` on the tree container.
- `role="treeitem"` on each rendered node.
- `aria-level` for hierarchy depth.
- `aria-expanded` on parent nodes.
- `aria-selected` on each node.
- `aria-label` for the tree.
- Roving `tabIndex` so only the focused row has `tabIndex="0"`.

Use semantic buttons for expansion and global tree controls. Ensure
keyboard behavior does not depend on mouse interaction.

## Required test IDs

- `virtual-tree`
- `tree-viewport`
- `tree-row-{nodeId}`
- `tree-toggle-{nodeId}`
- `expand-all`
- `collapse-all`
- `selected-node`
- `tree-summary`

## Constraints

- Use React and existing starter dependencies only.
- Keep styling in `src/App.jsx`; do not create a separate CSS file.
- Do not render the entire flattened tree and hide rows with CSS.
- Clean up event listeners and effects when components unmount.
- Ensure node IDs are stable and unique.
