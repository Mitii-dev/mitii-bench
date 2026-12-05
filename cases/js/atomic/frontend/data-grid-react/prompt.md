# Data Grid

Build a spreadsheet-style data grid in React. The grid must support data
management, keyboard interaction, bulk operations, and large datasets.

## Core requirements

### 1. Grid and data

- Render a data grid with at least 100 deterministic sample records.
- Include columns for ID, name, department, region, score, and status.
- Use accessible grid, row, column-header, and grid-cell semantics.
- Provide stable row and cell identifiers.
- Keep the grid usable at different viewport widths.

### 2. Sorting and filtering

- Sort rows by clicking a column header.
- Support ascending and descending sort directions.
- Provide a text search that filters across row values.
- Provide a status filter.
- Sorting and filtering must work together.

### 3. Grouping

- Allow grouping by department, region, or no grouping.
- Render visible group headings and their corresponding rows.
- Grouping must respect active filters and sorting.

### 4. Column management

- Allow each column to be shown or hidden.
- Prevent the grid from hiding every column.
- Allow columns to be pinned to the left.
- Allow column widths to be resized.
- Keep pinned columns visible while scrolling horizontally.

### 5. Virtualization

- Render only the visible portion of the dataset, with a reasonable
  overscan range.
- Scrolling vertically must render the correct rows.
- Preserve the correct row positions while virtualized.
- Do not render all 100 or more data rows simultaneously.

### 6. Cell editing

- Double-click a cell to edit it.
- Commit an edit with Enter.
- Cancel an edit with Escape.
- Validate numeric score values to the range 0–100.
- Keep the edited value in the grid after a successful commit.
- Display validation feedback for invalid values.

### 7. Keyboard navigation

- Support arrow-key navigation between cells.
- Enter should begin editing the active cell.
- Escape should cancel the current edit.
- Ctrl/Cmd+Z should undo and Ctrl/Cmd+Y should redo.
- Keep the active cell visibly identifiable.

### 8. Clipboard operations

- Support copying selected row data as tab-separated values.
- Support pasting tab-separated values into editable cells.
- Preserve the grid's data integrity when clipboard input is invalid.
- Provide visible feedback when clipboard operations succeed or fail.

### 9. Bulk selection

- Allow individual rows to be selected.
- Provide a select-all-visible-rows control.
- Show the selected-row count.
- Support a bulk status update for selected rows.
- Clear selection after a successful bulk update.

### 10. Undo and redo

- Undo and redo committed cell edits and bulk updates.
- Maintain a consistent history when new edits are made after undo.
- Disable undo or redo when no corresponding history exists.

### 11. Edit conflict resolution

- Provide a deterministic way to simulate an external update to a cell
  currently being edited.
- Detect when the external value differs from the edit's original value.
- Show a conflict-resolution interface with:
  - Use latest value
  - Keep my edit
- Do not silently overwrite either value.
- Close the conflict interface after a resolution.

## Required test IDs

Use these exact `data-testid` values:

- `data-grid`
- `grid-viewport`
- `grid-search`
- `status-filter`
- `group-by`
- `column-visibility`
- `column-toggle`
- `pin-column`
- `resize-column`
- `grid-header`
- `grid-row`
- `grid-cell`
- `active-cell`
- `cell-editor`
- `cell-error`
- `grid-selection`
- `select-all`
- `selected-count`
- `bulk-status`
- `apply-bulk-status`
- `copy-selection`
- `paste-status`
- `undo`
- `redo`
- `conflict-simulation`
- `conflict-resolution`
- `use-latest`
- `keep-mine`

## Implementation constraints

- Implement the application in `src/App.jsx`.
- Use the existing React starter and its installed dependencies.
- Do not require a backend or external API.
- Use deterministic local data.
- Keep the implementation self-contained in the main component.
- Ensure controls have accessible labels and keyboard support.
