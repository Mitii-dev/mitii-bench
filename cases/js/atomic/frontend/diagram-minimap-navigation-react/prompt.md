# Diagram Minimap Navigation

Build an interactive large-canvas diagram with a minimap that displays
the entire diagram and the currently visible viewport.

Implement the application in `src/App.jsx` using React and standard
browser APIs.

## Diagram canvas

- Create a diagram larger than the main visible canvas.
- Include multiple nodes and connectors distributed across the diagram.
- Render the main diagram using SVG.
- Display only the portion of the diagram covered by the current viewport.
- Keep the viewport inside the diagram boundaries.

## Minimap

- Render a minimap showing the complete diagram.
- Represent diagram nodes and connectors in the minimap.
- Display a rectangle representing the main canvas viewport.
- Keep the viewport rectangle synchronized with the main canvas.
- Keep the minimap proportional to the full diagram dimensions.

## Minimap navigation

- Allow users to drag the viewport rectangle within the minimap.
- Update the main canvas position while dragging.
- Allow users to click a location on the minimap to center the viewport
  around that location.
- Prevent the viewport from moving outside the diagram boundaries.
- Support keyboard arrow-key navigation when the viewport rectangle
  is focused.

## Zoom controls

Provide controls labeled:

- Zoom in
- Zoom out
- Reset view

Requirements:

- Zoom in increases the visible detail.
- Zoom out shows more of the diagram.
- Keep the viewport center stable when zooming.
- Enforce a minimum and maximum zoom level.
- Update the minimap viewport rectangle after every zoom change.
- Reset view restores the initial zoom and viewport position.

## Accessibility

- Give the main canvas and minimap accessible names.
- Give the viewport rectangle an accessible name and keyboard focus.
- Use semantic buttons for zoom controls.
- Expose the current zoom level.
- Announce viewport and zoom changes through a status region.

## Constraints

- Use React and standard browser APIs only.
- Keep implementation and styling in `src/App.jsx`.
- Do not use external diagram, minimap, or zoom libraries.
- Calculate viewport dimensions and positions from canvas dimensions
  and zoom state; do not hardcode the minimap viewport rectangle.
