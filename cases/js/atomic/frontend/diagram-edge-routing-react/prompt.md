# Diagram Edge Routing Engine

Build an interactive diagram editor that routes directed connectors between
rectangular nodes while avoiding node collisions.

Implement the application in `src/App.jsx` using React and standard browser
APIs. Do not use external graph-routing or visualization libraries.

## Diagram data

Use a directed graph with at least eight nodes and ten edges.

Each node has:

- A unique ID
- A display label
- An x/y position
- A rectangular width and height

Each edge has:

- A unique ID
- A source node ID
- A target node ID

## Orthogonal routing

- Route connectors using horizontal and vertical segments only.
- Connect each edge to a node boundary rather than its center.
- Support top, right, bottom, and left connection handles on both ends.
- Keep a visible gap between connector paths and unrelated nodes.
- Avoid routing through source and target node interiors.
- Route around intermediate node obstacles.
- Recalculate routes when handle selections or routing controls change.
- Keep connector endpoints attached to their nodes.

## Handle controls

- Allow a connector to be selected.
- Display the selected connector's source and target nodes.
- Provide controls labeled `Source handle` and `Target handle`.
- Each control supports Top, Right, Bottom, and Left.
- Changing either handle must update the selected connector's route.
- Provide an automatic handle selection mode for connectors.

## Collision avoidance

- Treat every non-endpoint node as a routing obstacle.
- Inflate obstacle bounds by a configurable clearance.
- Do not allow route segments to pass through inflated obstacle bounds.
- If no valid route can be found, show an explicit routing failure state
  instead of drawing a path through an obstacle.

## Routing controls and visualization

- Render nodes and connectors in an SVG diagram.
- Render connectors as orthogonal paths with arrowheads.
- Make connection handles visible on nodes.
- Highlight the selected connector.
- Provide a `Route all connectors` action.
- Display the number of successfully routed connectors and routing failures.
- Keep the diagram readable when routes are recalculated.

## Interaction and accessibility

- Make connector selection keyboard accessible.
- Use semantic labels for both handle controls.
- Provide accessible names for diagram nodes and connectors.
- Announce routing status changes through an appropriate live region.

## Constraints

- Use React and standard browser APIs only.
- Keep implementation and styling in `src/App.jsx`.
- Do not use external graph-routing or visualization libraries.
- Routing must be calculated from node geometry and edge data.
- Do not hardcode a separate SVG path for each edge.
