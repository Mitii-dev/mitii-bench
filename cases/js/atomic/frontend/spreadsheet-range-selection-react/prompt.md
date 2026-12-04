# Spreadsheet Range Selection Engine

Build an interactive spreadsheet range selection engine using React.
The application must support keyboard navigation, pointer-based range
selection, multiple independent selections, clipboard operations, and
frozen spreadsheet regions.

## Requirements

### 1. Spreadsheet Grid

- Render an editable spreadsheet with 10 rows and 8 columns.
- Display column headers A through H.
- Display row numbers 1 through 10.
- Initialize cells with deterministic sample values.
- Each cell must be individually editable.
- Use accessible grid semantics.

### 2. Keyboard Navigation

- Arrow keys move the active cell.
- Shift + Arrow keys extend the current selection.
- Home moves to the first column of the current row.
- End moves to the last column of the current row.
- Ctrl/Cmd + A selects the entire spreadsheet.
- Prevent navigation beyond grid boundaries.
- Keep the active cell visibly identifiable.

### 3. Pointer Selection

- Clicking a cell selects that cell.
- Dragging across cells selects a rectangular range.
- Shift-click extends the current range from its anchor.
- Ctrl/Cmd-click adds a separate selection range.
- Ctrl/Cmd-clicking an already selected standalone cell
  removes that selection.

### 4. Multi-Range Selection

- Support multiple independent rectangular ranges.
- Preserve previously selected ranges when adding another range.
- Render all selected ranges distinctly.
- Maintain a primary active cell for keyboard navigation.
- Extending a range must not accidentally modify unrelated ranges.

### 5. Copy and Paste

- Ctrl/Cmd + C copies the selected cell or range.
- Copy rectangular ranges as tab-separated values.
- Multiple ranges must be represented as separate clipboard blocks.
- Ctrl/Cmd + V pastes tab-separated data starting at the active cell.
- Preserve empty cells in pasted tabular data.
- Do not modify cells outside the valid spreadsheet boundaries.
- Copy and paste must work without requiring an external clipboard API.

### 6. Frozen Regions

- Freeze the first row and first column.
- Keep both visible while scrolling horizontally and vertically.
- Prevent frozen cells from obscuring the active selection.
- Preserve normal selection and editing behavior in frozen cells.

### 7. Interface

The main component must expose:

- `data-testid="spreadsheet-grid"`
- `data-testid="spreadsheet-cell"` on every spreadsheet cell.
- `data-testid="active-cell"` on the active cell.
- `data-testid="selection-count"` displaying the number of ranges.
- `data-testid="spreadsheet-status"` displaying the active cell position.

## Behavior and Constraints

- Initial active cell must be A1.
- Initial selection must contain only A1.
- Selection coordinates must remain within the 10 × 8 grid.
- Mouse dragging must update selection continuously.
- Keyboard selection must use the current active cell.
- Copying an empty selection must not crash.
- Pasting data must not overwrite cells outside the grid.
- Selection state and cell values must remain synchronized.
- All keyboard and pointer listeners must be cleaned up appropriately.

## Implementation

Implement the application in `src/App.jsx` using React and
the dependencies already available in the starter.

Do not create separate CSS files.
Keep the interface and necessary styles inside the main component.
