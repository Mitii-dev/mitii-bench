# Diagram Export and Print Engine

Build a diagram export and print interface in `src/App.jsx` using React.

## Requirements

### Diagram

- Render a large diagram containing multiple labeled nodes and connecting lines.
- Keep node labels readable and connectors correctly attached to their nodes.
- Use SVG for the diagram representation.

### SVG Export

- Provide an **Export SVG** action.
- Export the complete diagram as a standalone `.svg` file.
- Preserve all nodes, labels, connectors, and their positions.
- The exported SVG must include the SVG namespace and valid dimensions.
- Exporting must not modify the displayed diagram.

### Print Layout

- Provide paper size options: A4 and Letter.
- Provide orientation options: Portrait and Landscape.
- Calculate the printable area using the selected paper size and orientation.
- Divide diagrams larger than the printable area into multiple pages.
- Render each page as an SVG viewport over the original diagram.
- Preserve labels and connector segments, including connectors crossing page boundaries.
- Display the total page count and a preview of the generated pages.
- Provide a **Print** action that invokes the browser print dialog.

### Print behavior

- Print pages must use the selected paper size and orientation.
- Each generated page must print separately.
- Hide editing controls and other screen-only interface elements when printing.
- Avoid clipping content within each printable page.

## Constraints

- Implement the application in `src/App.jsx`.
- Use React and browser APIs; do not add external dependencies.
- Keep styling in the React component.
- The diagram must remain unchanged when changing print settings or exporting.
