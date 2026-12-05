# Diagram Version Comparison

Build an interactive diagram comparison tool that compares two revisions
of a directed graph and highlights changes between them.

Implement the application in `src/App.jsx` using React and standard
browser APIs. Do not use external graph or diagram comparison libraries.

## Diagram data

Include two diagram revisions with:

- Nodes identified by stable unique IDs.
- Node labels and x/y positions.
- Node dimensions.
- Directed edges identified by stable unique IDs.
- Source and target node IDs for every edge.

The revisions must contain examples of:

- Added nodes and edges.
- Removed nodes and edges.
- Nodes whose positions changed.
- Nodes whose labels or dimensions changed.
- Edges whose source or target changed.

## Change detection

Compare entities by their stable IDs.

Classify node changes as:

- Added: exists only in the newer revision.
- Removed: exists only in the older revision.
- Moved: exists in both revisions but has a different position.
- Modified: exists in both revisions but has a different label or dimensions.
- Unchanged: no relevant properties changed.

Classify edge changes as:

- Added: exists only in the newer revision.
- Removed: exists only in the older revision.
- Modified: exists in both revisions but its source or target changed.
- Unchanged: no relevant properties changed.

Do not classify an unchanged entity as changed.
A node with both position and content changes may expose both change types.

## Comparison visualization

- Render the older and newer revisions side by side.
- Render nodes and directed connectors in both diagrams.
- Use distinct visual styles for added, removed, moved, and modified elements.
- Show a legend explaining the change styles.
- Keep removed entities visible in the older revision.
- Keep added entities visible in the newer revision.
- Highlight moved and modified entities in both revisions.
- Preserve node and edge identities between revisions.

## Change summary

Display separate counts for:

- Added nodes
- Removed nodes
- Moved nodes
- Modified nodes
- Added edges
- Removed edges
- Modified edges

Counts must be derived from the comparison results, not hardcoded.

## Filtering and inspection

- Provide filters for All changes, Added, Removed, Moved, and Modified.
- Applying a filter must update both diagram views and the change list.
- Selecting a changed entity must display its ID, type, change category,
  and relevant before/after values.
- Provide a way to restore the All changes view.
- Show an empty state when the selected filter has no results.

## Accessibility

- Give both diagrams accessible names.
- Use semantic buttons for filters and selectable change entries.
- Expose selected filter state with `aria-pressed`.
- Announce comparison and selection updates through a status region.
- Do not rely on color alone to communicate change categories.

## Constraints

- Use React and standard browser APIs only.
- Keep implementation and styling in `src/App.jsx`.
- Do not use external diagram or comparison libraries.
- Calculate changes from the two revision datasets.
- Do not hardcode the comparison results or summary counts.
