# Automatic Diagram Layout

Build an interactive graph visualization application that automatically
arranges graph nodes using three different layout algorithms.

Implement the application in `src/App.jsx` using React.

## Graph data

Use a directed graph with nodes and edges.

Each node must have:

- A unique ID
- A display label

Each edge must have:

- A source node ID
- A target node ID

Use a sample graph containing at least eight nodes and ten edges.
The graph must contain multiple paths, shared dependencies, and
connections between different branches.

## Layout algorithms

Provide a layout selector with these three options:

1. **Layered**
   - Arrange nodes in ordered layers.
   - Respect directed edge relationships when assigning layers.
   - Reduce edge crossings by reordering nodes within layers.
   - Keep nodes in the same layer aligned.

2. **Force-directed**
   - Use simulated attractive forces between connected nodes.
   - Use repulsive forces between nodes.
   - Apply damping or cooling so the simulation converges.
   - Produce deterministic positions for the same graph and initial
     conditions.

3. **Hierarchical**
   - Arrange nodes according to their hierarchical depth.
   - Place parent nodes in earlier hierarchy levels than their descendants.
   - Distribute sibling nodes to avoid overlap.
   - Support nodes that are not reachable from the primary root.

## Graph visualization

- Render nodes and directed edges in an SVG graph.
- Display arrowheads on directed edges.
- Ensure nodes do not overlap.
- Keep graph content within the visualization area.
- Highlight the selected node.
- Allow users to select a node by clicking it.
- Display the selected node's label, ID, incoming connections, and
  outgoing connections.

## Layout controls

- Provide a selector labeled `Layout algorithm`.
- Provide a `Rearrange` button that recalculates the current layout.
- Provide a `Show edge crossings` metric displaying the number of
  intersecting edge pairs in the current layout.
- Update node positions and the crossing metric when the selected
  algorithm changes.
- Keep the selected node when switching layout algorithms.

## Edge-crossing calculation

Count intersections between pairs of graph edges.

- Ignore pairs that share a source or target node.
- Do not count intersections at shared endpoints.
- Count each intersecting pair only once.
- The displayed count must correspond to the currently rendered layout.

## Interaction and accessibility

- The layout selector must be keyboard accessible.
- Graph nodes must be keyboard accessible and have accessible names.
- The selected node must be visually distinguishable.
- The selected node details must update when another node is selected.
- Use semantic buttons and labels for controls.

## Constraints

- Use React and standard browser APIs only.
- Do not use external graph-layout or visualization libraries.
- Keep the implementation in `src/App.jsx`.
- Keep styling in the React component.
- Do not hardcode separate SVG coordinates for each algorithm.
  Node positions must be calculated from graph data.
