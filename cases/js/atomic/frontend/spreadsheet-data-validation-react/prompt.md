# Spreadsheet Data Validation Rules

Build an interactive spreadsheet interface that supports configurable, cell-level data validation. Users must be able to select individual cells, configure validation rules, and prevent invalid values from being saved.

## Requirements

1. Support three validation types:
   - Dropdown: restrict a cell to a configured list of allowed values.
   - Number: enforce optional minimum and maximum numeric values.
   - Date: enforce optional minimum and maximum dates.
2. Allow users to configure a different validation rule for each cell.
3. Allow a custom validation error message for each rule.
4. Validate edited values before saving them.
5. Do not update a cell when its value violates the configured rule.
6. Allow users to remove an existing validation rule.
7. Preserve cell values and validation rules when selecting other cells.

## Behavior

- Render a spreadsheet with columns for ID, Category, Quantity, and Due Date.
- Provide at least four editable data rows.
- Selecting a cell displays its current value and validation configuration.
- Applying a dropdown rule must make the cell value editor a dropdown containing the configured options.
- Applying a numeric rule must reject non-numeric values and values outside the configured range.
- Applying a date rule must reject invalid dates and dates outside the configured range.
- Display the configured custom error message when validation fails.
- Keep the previous cell value unchanged after a failed update.
- Display a success status after a valid update.
- Removing a rule must allow unrestricted text editing for that cell.
- Validation rules must be independent between cells.

## Interface

Provide accessible controls with these labels:

- `Validation type`
- `Allowed options`
- `Minimum value`
- `Maximum value`
- `Minimum date`
- `Maximum date`
- `Error message`
- `Cell value`

Provide buttons named:

- `Apply validation`
- `Update cell`
- `Clear validation`

The spreadsheet must use accessible table semantics. Each selectable cell must expose its spreadsheet coordinate, column name, and current value through its accessible name.

Display validation failures using an element with `role="alert"` and operation feedback using an element with `role="status"`.

Implement the interface in `src/App.jsx`. Keep necessary styling in the component; do not create a separate CSS file.
