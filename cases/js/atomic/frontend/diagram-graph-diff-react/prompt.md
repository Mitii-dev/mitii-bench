# Graph Structural Diff

Build a graph comparison tool that compares two versions of a diagram and
shows structural and property-level changes.

Implement the application in `src/App.jsx` using the existing React starter.
Do not add dependencies or create separate CSS files.

## Graph data

Provide three selectable graph versions: Version 1, Version 2, and Version 3.

Each graph contains nodes and edges.

Every node has:

- A stable `id`
- A `label`
- A `type`
- A `properties` object
- An `x` and `y` position

Every edge has:

- A stable `id`
- A `source` node ID
- A `target` node ID
- A `label`

The supplied versions must include examples of:

- Added nodes
- Removed nodes
- Modified node properties
- Added edges
- Removed edges
- Changed edge endpoints

## Comparison controls

- Provide separate selectors for the baseline and comparison versions.
- Default to Version 1 as the baseline and Version 2 as the comparison.
- Recalculate the comparison whenever either selector changes.
- Do not allow the same version to be selected as both baseline and comparison.
- Clearly display the selected versions.

## Structural comparison

Compare nodes by stable ID.

Classify each node as:

- Added: exists only in the comparison graph.
- Removed: exists only in the baseline graph.
- Modified: exists in both graphs but one or more properties differ.
- Unchanged: exists in both graphs with identical properties.

Compare edges by stable ID.

Classify each edge as:

- Added: exists only in the comparison graph.
- Removed: exists only in the baseline graph.
- Modified: exists in both graphs but its source, target, or label differs.
- Unchanged: exists in both graphs with identical source, target, and label.

For modified nodes, report the property names and their before/after values.
For modified edges, report the changed fields and their before/after values.

Node position changes alone must not count as property modifications.

## Change summary

Display separate counts for:

- Added nodes
- Removed nodes
- Modified nodes
- Added edges
- Removed edges
- Modified edges

Also provide a concise list of changes grouped by nodes and edges.

Each change entry must identify the affected node or edge and its change type.
Modified entries must identify the changed properties or edge fields.

When there are no changes, display a clear no-differences message.

## Visual overlay

Display a graph overlay containing the union of nodes and edges from both versions.

Use visually distinct statuses:

- Added: green
- Removed: red
- Modified: amber
- Unchanged: neutral

Removed nodes and edges must remain visible in the overlay so users can
understand what disappeared.

Modified nodes must show their changed status. Modified edges must show
their changed status even when their endpoints changed.

Display node labels and edge labels. Provide a legend explaining the status
colors.

## Interaction and accessibility

- Selecting different versions must update the summary and overlay.
- Provide accessible labels for both version selectors.
- Give the graph overlay and change summary accessible region names.
- Use semantic controls and readable change descriptions.
- Ensure the overlay remains understandable when nodes or edges are added,
  removed, or modified.

Keep the implementation focused on graph comparison, change reporting,
and visual diffing.
