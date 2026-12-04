# Formula Dependency Explainer

Build an interactive spreadsheet formula dependency explorer in `src/App.jsx`.

## Goal

Visualize how spreadsheet formulas depend on other cells and how changes to an input cell can affect downstream formulas. Represent the relationships as an interactive directed graph.

## Initial data

Use this spreadsheet dataset:

| Cell | Label      | Value / Formula |
| ---- | ---------- | --------------- |
| A2   | Quantity   | 12              |
| B2   | Unit Price | 25              |
| C2   | Revenue    | `=A2*B2`        |
| D2   | Tax Rate   | 0.08            |
| E2   | Tax        | `=C2*D2`        |
| F2   | Total      | `=C2+E2`        |

## Required functionality

1. Display all six cells as nodes in a directed dependency graph.
2. Parse cell references from formulas and generate dependency edges.
3. Draw directed edges from each input cell to the formula cell that references it.
4. Selecting a cell must display its label, value or formula, direct dependencies, and direct dependents.
5. Provide controls to:
   - Show all dependencies.
   - Show upstream dependencies of the selected cell.
   - Show downstream dependents of the selected cell.
6. Highlight the selected cell and the relevant connected nodes and edges for the selected view.
7. Include a search input that filters cells by cell reference or label. Selecting a search result must select that cell in the graph.
8. Display a clear empty state when the search has no matches.
9. Handle cells with no formula references as input nodes.
10. Keep the graph and dependency details synchronized whenever the selected cell or graph view changes.

## Graph behavior

- An edge must point from a referenced cell to the formula cell.
- Upstream traversal must include direct and transitive formula inputs.
- Downstream traversal must include direct and transitive formula dependents.
- A cell must not appear more than once in a traversal result.
- Selecting a cell with no dependencies or dependents must show an appropriate empty state for that section.
- The graph must remain usable when no cell is selected.

## Accessibility

- Use semantic buttons for cell selection and graph view controls.
- Give the search input an accessible label.
- Give the graph an accessible name.
- Expose the selected cell and active graph view to assistive technology.

## Implementation constraints

- Implement the application in `src/App.jsx`.
- Use React and JavaScript.
- Do not add external graph or visualization packages.
- Use SVG or another browser-native approach to render the directed graph.
- Keep styling in the main component. Do not create a separate CSS file.
